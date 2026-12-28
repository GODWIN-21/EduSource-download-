import React, { useState, useEffect } from "react";
import { ThemeProvider } from "./context/ThemeContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import {
  AcademicTerm,
  AdminClassItem,
  JournalPost,
  PageView,
  FilterState,
  ResourceCategory,
  ResourceItem,
  UserRole,
} from "./types";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { HeroSection } from "./components/HeroSection";
import { HomeShowcaseSection } from "./components/HomeShowcaseSection";
import { SearchSection } from "./components/SearchSection";
import { FeaturedResources } from "./components/FeaturedResources";
import { SubjectsSection } from "./components/SubjectsSection";
import { ServicesPage } from "./components/ServicesPage";
import { TeacherDashboard } from "./components/TeacherDashboard";
import { AdminPage } from "./components/AdminPage";
import { PricingSection } from "./components/PricingSection";
import { AboutSection } from "./components/AboutSection";
import { BlogSection } from "./components/BlogSection";
import { ContactSection } from "./components/ContactSection";
import { AuthModal } from "./components/AuthModal";
import { QuickSearchModal } from "./components/QuickSearchModal";
import { ResourcePreviewModal } from "./components/ResourcePreviewModal";
import { JournalArticleModal } from "./components/JournalArticleModal";
import { OfflineIndicator } from "./components/OfflineIndicator";
import type { JournalDraftInput } from "./components/AdminJournalPanel";
import { isAdminPublishedResource, triggerResourceDownload } from "./utils/resourceFile";
import { SUBJECTS } from "./data/subjects";
import { Lock, ShieldAlert, User } from "lucide-react";

const OFFLINE_CATALOG_KEY = "edusource_offline_catalog_v1";

function readOfflineCatalog(): {
  resources: ResourceItem[];
  classes: AdminClassItem[];
  journalPosts: JournalPost[];
} {
  try {
    const raw = localStorage.getItem(OFFLINE_CATALOG_KEY);
    if (!raw) return { resources: [], classes: [], journalPosts: [] };
    const parsed = JSON.parse(raw);
    return {
      resources: Array.isArray(parsed?.resources) ? parsed.resources : [],
      classes: Array.isArray(parsed?.classes) ? parsed.classes : [],
      journalPosts: Array.isArray(parsed?.journalPosts) ? parsed.journalPosts : [],
    };
  } catch {
    return { resources: [], classes: [], journalPosts: [] };
  }
}

function writeOfflineCatalog(data: {
  resources?: ResourceItem[];
  classes?: AdminClassItem[];
  journalPosts?: JournalPost[];
}) {
  try {
    const current = readOfflineCatalog();
    // Strip large inline base64 payloads so localStorage stays lightweight & fast
    const lightResources = (data.resources ?? current.resources).map((r) => ({
      ...r,
      fileDataUrl: r.fileDataUrl && r.fileDataUrl.startsWith("data:") ? undefined : r.fileDataUrl,
    }));
    localStorage.setItem(
      OFFLINE_CATALOG_KEY,
      JSON.stringify({
        resources: lightResources,
        classes: data.classes ?? current.classes,
        journalPosts: data.journalPosts ?? current.journalPosts,
      })
    );
  } catch {
    // ignore quota errors
  }
}

function MainAppContent() {
  const { user, authToken, isAdminVerified, isAuthModalOpen, openAuthModal, closeAuthModal, addDownload } =
    useAuth();
  const [currentPage, setCurrentPage] = useState<PageView>(() => {
    if (user?.role === "teacher") return "teacher-dashboard";
    return "home";
  });
  const [authModalMode, setAuthModalMode] = useState<"login" | "register">("login");
  const [selectedServiceCategory, setSelectedServiceCategory] = useState<ResourceCategory | "All">("All");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [currentPage]);

  // Resources, Classes & Journal Articles hydrated from Supabase/PostgreSQL backend (with offline cache fallback)
  const [resources, setResources] = useState<ResourceItem[]>(() => readOfflineCatalog().resources);
  const [classes, setClasses] = useState<AdminClassItem[]>(() => readOfflineCatalog().classes);
  const [journalPosts, setJournalPosts] = useState<JournalPost[]>(
    () => readOfflineCatalog().journalPosts
  );
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Quick Search & Global Preview Modals
  const [isQuickSearchOpen, setIsQuickSearchOpen] = useState(false);
  const [quickPreviewResource, setQuickPreviewResource] = useState<ResourceItem | null>(null);
  const [selectedJournalPost, setSelectedJournalPost] = useState<JournalPost | null>(null);

  const authHeaders = (includeJson = false): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (includeJson) headers["Content-Type"] = "application/json";
    if (authToken) headers["Authorization"] = `Bearer ${authToken}`;
    return headers;
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsQuickSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    let active = true;
    const loadBackendData = async () => {
      setIsLoadingData(true);
      try {
        const headers: Record<string, string> = {};
        if (authToken) headers["Authorization"] = `Bearer ${authToken}`;

        const [resResp, clsResp, journalResp] = await Promise.all([
          fetch("/api/resources", { headers }),
          fetch("/api/classes", { headers }),
          fetch("/api/journal", { headers }),
        ]);

        if (!active) return;

        let nextResources: ResourceItem[] | undefined;
        let nextClasses: AdminClassItem[] | undefined;
        let nextJournal: JournalPost[] | undefined;

        if (resResp.ok) {
          const resJson = await resResp.json();
          if (Array.isArray(resJson.resources)) {
            nextResources = resJson.resources;
            setResources(resJson.resources);
          }
        }
        if (clsResp.ok) {
          const clsJson = await clsResp.json();
          if (Array.isArray(clsJson.classes)) {
            nextClasses = clsJson.classes;
            setClasses(clsJson.classes);
          }
        }
        if (journalResp.ok) {
          const journalJson = await journalResp.json();
          if (Array.isArray(journalJson.posts)) {
            nextJournal = journalJson.posts;
            setJournalPosts(journalJson.posts);
          }
        }
        if (nextResources || nextClasses || nextJournal) {
          writeOfflineCatalog({
            resources: nextResources,
            classes: nextClasses,
            journalPosts: nextJournal,
          });
        }
        setSyncError(null);
      } catch {
        if (active) {
          const cached = readOfflineCatalog();
          if (cached.resources.length === 0 && cached.classes.length === 0) {
            setSyncError("Unable to load curriculum records right now. Please refresh to try again.");
          }
        }
      } finally {
        if (active) setIsLoadingData(false);
      }
    };
    void loadBackendData();
    return () => {
      active = false;
    };
  }, [authToken]);

  const handleAddClass = (
    name: string,
    term: AcademicTerm,
    initialSubjects: string[] = []
  ): AdminClassItem => {
    const cleanedSubjects = Array.from(
      new Set(initialSubjects.map((s) => s.trim()).filter(Boolean))
    );
    const tempId = `class-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const optimistic: AdminClassItem = {
      id: tempId,
      name: name.trim(),
      term,
      subjects: cleanedSubjects,
      createdAt: new Date().toISOString().split("T")[0],
    };

    setClasses((prev) => [...prev, optimistic]);

    fetch("/api/classes", {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify({ name: optimistic.name, term, subjects: cleanedSubjects }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(data?.error || "Could not save class to server.");
        return data;
      })
      .then((data) => {
        if (data?.classItem) {
          setClasses((prev) => prev.map((c) => (c.id === tempId ? data.classItem : c)));
        }
      })
      .catch((err: any) => {
        setClasses((prev) => prev.filter((c) => c.id !== tempId));
        setSyncError(err?.message || "Could not save class to server.");
      });

    return optimistic;
  };

  const handleUpdateClassTerm = (classId: string, term: AcademicTerm) => {
    setClasses((prev) => prev.map((cls) => (cls.id === classId ? { ...cls, term } : cls)));
    fetch(`/api/classes/${encodeURIComponent(classId)}/term`, {
      method: "PATCH",
      headers: authHeaders(true),
      body: JSON.stringify({ term }),
    }).catch(() => setSyncError("Could not update class term."));
  };

  const handleAddSubjectToClass = (classId: string, subjectName: string) => {
    const trimmed = subjectName.trim();
    if (!trimmed) return;
    setClasses((prev) =>
      prev.map((cls) =>
        cls.id === classId && !cls.subjects.some((s) => s.toLowerCase() === trimmed.toLowerCase())
          ? { ...cls, subjects: [...cls.subjects, trimmed] }
          : cls
      )
    );
    fetch(`/api/classes/${encodeURIComponent(classId)}/subjects`, {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify({ subjectName: trimmed }),
    }).catch(() => setSyncError("Could not add subject to class."));
  };

  const handleRemoveSubjectFromClass = (classId: string, subjectName: string) => {
    setClasses((prev) =>
      prev.map((cls) =>
        cls.id === classId
          ? { ...cls, subjects: cls.subjects.filter((s) => s !== subjectName) }
          : cls
      )
    );
    fetch(
      `/api/classes/${encodeURIComponent(classId)}/subjects/${encodeURIComponent(subjectName)}`,
      {
        method: "DELETE",
        headers: authHeaders(),
      }
    ).catch(() => setSyncError("Could not remove subject from class."));
  };

  const handleDeleteClass = (classId: string) => {
    setClasses((prev) => prev.filter((cls) => cls.id !== classId));
    fetch(`/api/classes/${encodeURIComponent(classId)}`, {
      method: "DELETE",
      headers: authHeaders(),
    }).catch(() => setSyncError("Could not delete class."));
  };

  // Only Admin-published resources count toward public & teacher library totals
  const publishedResources = resources.filter(isAdminPublishedResource);
  const totalDownloads = publishedResources.reduce((sum, r) => sum + (r.downloadCount || 0), 0);
  const totalSubjectsCount = new Set([
    ...SUBJECTS.map((s) => s.name.toLowerCase()),
    ...classes.flatMap((c) => c.subjects.map((s) => s.trim().toLowerCase())).filter(Boolean),
    ...publishedResources.map((r) => r.subject?.trim().toLowerCase()).filter(Boolean),
  ]).size;

  const handleUploadResource = async (
    newResource: ResourceItem
  ): Promise<{ ok: boolean; error?: string }> => {
    setResources((prev) => [newResource, ...prev]);
    try {
      const resp = await fetch("/api/resources", {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify(newResource),
      });
      const data = await resp.json().catch(() => null);
      if (!resp.ok) {
        const message =
          data?.error || "Could not save resource to server. Please ensure you are signed in.";
        setResources((prev) => prev.filter((r) => r.id !== newResource.id));
        setSyncError(message);
        return { ok: false, error: message };
      }
      if (data?.resource) {
        setResources((prev) => prev.map((r) => (r.id === newResource.id ? data.resource : r)));
      }
      return { ok: true };
    } catch (err: any) {
      const message = err?.message || "Could not save resource to server.";
      setResources((prev) => prev.filter((r) => r.id !== newResource.id));
      setSyncError(message);
      return { ok: false, error: message };
    }
  };

  const handleDeleteResource = (id: string) => {
    setResources((prev) => prev.filter((r) => r.id !== id));
    fetch(`/api/resources/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: authHeaders(),
    }).catch(() => setSyncError("Could not delete resource."));
  };

  const handleApproveResource = (id: string) => {
    setResources((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              status: "published",
              author: { ...r.author, verified: true },
              tags: Array.from(
                new Set([...(r.tags || []).filter((t) => t !== "Pending Admin Review"), "Official Admin"])
              ),
            }
          : r
      )
    );
    fetch(`/api/resources/${encodeURIComponent(id)}/approve`, {
      method: "PATCH",
      headers: authHeaders(),
    }).catch(() => setSyncError("Could not approve resource."));
  };

  const handleRejectResource = (id: string) => {
    setResources((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: "rejected" } : r))
    );
    fetch(`/api/resources/${encodeURIComponent(id)}/reject`, {
      method: "PATCH",
      headers: authHeaders(),
    }).catch(() => setSyncError("Could not reject resource."));
  };

  const handleDownloadResource = (res: ResourceItem) => {
    setResources((prev) =>
      prev.map((item) =>
        item.id === res.id
          ? { ...item, downloadCount: item.downloadCount + 1 }
          : item
      )
    );
    fetch(`/api/resources/${encodeURIComponent(res.id)}/download`, {
      method: "POST",
      headers: authHeaders(),
    }).catch(() => {});
  };

  const handleResourceUpdated = (updated: ResourceItem) => {
    setResources((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    setQuickPreviewResource((prev) => (prev && prev.id === updated.id ? updated : prev));
  };

  const handleOpenJournalPost = (post: JournalPost) => {
    setSelectedJournalPost(post);
    if (!post.id.startsWith("starter-")) {
      fetch(`/api/journal/${encodeURIComponent(post.id)}/view`, {
        method: "POST",
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.post) {
            setJournalPosts((prev) =>
              prev.map((p) => (p.id === data.post.id ? data.post : p))
            );
            setSelectedJournalPost((curr) =>
              curr && curr.id === data.post.id ? data.post : curr
            );
          }
        })
        .catch(() => {});
    }
  };

  const handleCreateJournalPost = async (
    input: JournalDraftInput
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const resp = await fetch("/api/journal", {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify(input),
      });
      const data = await resp.json().catch(() => null);
      if (!resp.ok || !data?.post) {
        return { ok: false, error: data?.error || "Could not create journal article." };
      }
      setJournalPosts((prev) => [data.post, ...prev]);
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message || "Network error while creating article." };
    }
  };

  const handleUpdateJournalPost = async (
    id: string,
    updates: Partial<JournalPost>
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const resp = await fetch(`/api/journal/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: authHeaders(true),
        body: JSON.stringify(updates),
      });
      const data = await resp.json().catch(() => null);
      if (!resp.ok || !data?.post) {
        return { ok: false, error: data?.error || "Could not update journal article." };
      }
      setJournalPosts((prev) => prev.map((p) => (p.id === id ? data.post : p)));
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message || "Network error while updating article." };
    }
  };

  const handleDeleteJournalPost = (id: string) => {
    setJournalPosts((prev) => prev.filter((p) => p.id !== id));
    fetch(`/api/journal/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: authHeaders(),
    }).catch(() => setSyncError("Could not delete journal article."));
  };

  // Global Resource Filter State
  const [filters, setFilters] = useState<FilterState>({
    searchQuery: "",
    subject: "All Subjects",
    grade: "All Grades",
    className: "All Classes",
    term: "All Terms",
    category: "All Categories",
    fileType: "All Formats",
    sortBy: "popular",
    isFreeOnly: false,
  });

  const handleCategorySelect = (category: ResourceCategory) => {
    setSelectedServiceCategory(category);
    setFilters((prev) => ({ ...prev, category }));
    setCurrentPage("services");
  };

  const handleSubjectSelect = (subjectName: string) => {
    setFilters((prev) => ({ ...prev, subject: subjectName }));
    setCurrentPage("resources");
  };

  const handleClassSelect = (classItem: AdminClassItem) => {
    setFilters((prev) => ({
      ...prev,
      className: classItem.name,
      term: classItem.term,
    }));
    setCurrentPage("resources");
  };

  const handleSuccessLogin = (role: UserRole) => {
    if (role === "admin") setCurrentPage("admin-dashboard");
    else if (role === "teacher") setCurrentPage("teacher-dashboard");
  };

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans transition-colors duration-200 flex flex-col justify-between">
      {/* Global Header */}
      <Header
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        onOpenAuth={(mode) => {
          setAuthModalMode(mode);
          openAuthModal();
        }}
        onOpenSearch={() => setIsQuickSearchOpen(true)}
      />

      {/* Main Page Router */}
      <main className="flex-1">
        {syncError && (
          <div className="fixed bottom-5 left-5 z-50 max-w-sm bg-rose-600 text-white px-4 py-3 rounded-xl shadow-lg text-xs font-semibold flex items-center justify-between gap-3">
            <span>{syncError}</span>
            <button
              type="button"
              onClick={() => setSyncError(null)}
              className="text-white/80 hover:text-white font-bold"
            >
              Dismiss
            </button>
          </div>
        )}

        {currentPage === "home" && (
          <>
            <HeroSection
              setCurrentPage={setCurrentPage}
              resourceCount={publishedResources.length}
            />
            <HomeShowcaseSection
              setCurrentPage={setCurrentPage}
              resources={publishedResources}
              journalPosts={journalPosts}
              classesCount={classes.length}
              onSelectCategory={handleCategorySelect}
              onSelectSubject={handleSubjectSelect}
              onSelectJournalPost={handleOpenJournalPost}
            />
          </>
        )}

        {currentPage === "services" && (
          <div className="pt-[68px]">
            <ServicesPage
              resources={resources}
              classes={classes}
              initialCategory={selectedServiceCategory}
              isLoading={isLoadingData}
              onUploadResource={handleUploadResource}
              onDeleteResource={handleDeleteResource}
              onDownloadResource={handleDownloadResource}
              onResourceUpdated={handleResourceUpdated}
            />
          </div>
        )}

        {currentPage === "resources" && (
          <div className="pt-[68px]">
            <SearchSection
              filters={filters}
              setFilters={setFilters}
              totalResultsCount={publishedResources.length}
              classes={classes}
              resources={publishedResources}
            />
            <FeaturedResources
              resources={publishedResources}
              filters={filters}
              setFilters={setFilters}
              classes={classes}
              isLoading={isLoadingData}
              onDownloadResource={handleDownloadResource}
              onResourceUpdated={handleResourceUpdated}
            />
          </div>
        )}

        {currentPage === "subjects" && (
          <div className="pt-[68px]">
            <SubjectsSection
              onSelectSubject={handleSubjectSelect}
              resources={publishedResources}
              classes={classes}
            />
          </div>
        )}

        {currentPage === "pricing" && <PricingSection />}
        {currentPage === "about" && (
          <div className="pt-[68px]">
            <AboutSection
              setCurrentPage={setCurrentPage}
              publishedResourcesCount={publishedResources.length}
              classesCount={classes.length}
              subjectsCount={totalSubjectsCount}
              totalDownloads={totalDownloads}
            />
          </div>
        )}
        {currentPage === "blog" && (
          <div className="pt-[68px]">
            <BlogSection
              posts={journalPosts}
              isLoading={isLoadingData}
              onSelectPost={handleOpenJournalPost}
            />
          </div>
        )}
        {currentPage === "contact" && (
          <div className="pt-[68px]">
            <ContactSection setCurrentPage={setCurrentPage} />
          </div>
        )}

        {/* Teacher Platform — Strictly Teacher Role Only */}
        {currentPage === "teacher-dashboard" && (
          <div className="pt-[68px]">
            {user && user.role === "teacher" ? (
              <TeacherDashboard
                resources={resources}
                classes={classes}
                isLoading={isLoadingData}
                onUploadResource={handleUploadResource}
                onDownloadResource={handleDownloadResource}
                onResourceUpdated={handleResourceUpdated}
              />
            ) : (
              <div className="min-h-[70vh] flex items-center justify-center py-16 px-4 bg-slate-50 dark:bg-slate-950">
                <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-5 shadow-lg">
                  <div className="w-14 h-14 bg-[#ECECFF] dark:bg-blue-950/60 rounded-2xl flex items-center justify-center mx-auto text-[#000080] dark:text-sky-400">
                    <Lock className="w-7 h-7" />
                  </div>
                  <div className="space-y-2">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                      Teacher Access Required
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      The Teacher Page appears and opens exclusively when signed in as a Teacher. Teachers only view resources uploaded by Admin.
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 pt-1">
                    <button
                      onClick={() => {
                        setAuthModalMode("login");
                        openAuthModal();
                      }}
                      className="w-full py-3 bg-[#000080] hover:bg-[#000066] text-white font-semibold text-xs rounded-xl transition-colors flex items-center justify-center gap-2"
                    >
                      <User className="w-4 h-4" /> Sign In as Teacher
                    </button>
                    <button
                      onClick={() => setCurrentPage("home")}
                      className="w-full py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700"
                    >
                      Return to Home
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Admin Platform — Strictly Verified Admin Login Only */}
        {currentPage === "admin-dashboard" && (
          <div className="pt-[68px]">
            {isAdminVerified ? (
              <AdminPage
                resources={resources}
                classes={classes}
                journalPosts={journalPosts}
                isLoading={isLoadingData}
                onAddClass={handleAddClass}
                onUpdateClassTerm={handleUpdateClassTerm}
                onAddSubjectToClass={handleAddSubjectToClass}
                onRemoveSubjectFromClass={handleRemoveSubjectFromClass}
                onDeleteClass={handleDeleteClass}
                onUploadResource={handleUploadResource}
                onDeleteResource={handleDeleteResource}
                onApproveResource={handleApproveResource}
                onRejectResource={handleRejectResource}
                onDownloadResource={handleDownloadResource}
                onResourceUpdated={handleResourceUpdated}
                onCreateJournalPost={handleCreateJournalPost}
                onUpdateJournalPost={handleUpdateJournalPost}
                onDeleteJournalPost={handleDeleteJournalPost}
              />
            ) : (
              <div className="min-h-[70vh] flex items-center justify-center py-16 px-4 bg-slate-50 dark:bg-slate-950">
                <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-5 shadow-lg">
                  <div className="w-14 h-14 bg-purple-50 dark:bg-purple-950/60 rounded-2xl flex items-center justify-center mx-auto text-purple-600 dark:text-purple-400">
                    <ShieldAlert className="w-7 h-7" />
                  </div>
                  <div className="space-y-2">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                      Admin Access Required
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      The Admin Page appears only after signing in with the required Administrator credentials.
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 pt-1">
                    <button
                      onClick={() => {
                        setAuthModalMode("login");
                        openAuthModal();
                      }}
                      className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs rounded-xl transition-colors flex items-center justify-center gap-2"
                    >
                      <ShieldAlert className="w-4 h-4" /> Sign In as Admin
                    </button>
                    <button
                      onClick={() => setCurrentPage("home")}
                      className="w-full py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700"
                    >
                      Return to Home
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Global Footer */}
      <Footer
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        onOpenAuth={(mode) => {
          setAuthModalMode(mode);
          openAuthModal();
        }}
      />

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={closeAuthModal}
        initialMode={authModalMode}
        onSuccessLogin={handleSuccessLogin}
      />

      {/* Global Ctrl+K Quick Search Modal */}
      <QuickSearchModal
        isOpen={isQuickSearchOpen}
        onClose={() => setIsQuickSearchOpen(false)}
        resources={publishedResources}
        classes={classes}
        journalPosts={journalPosts}
        onSelectResource={(res) => setQuickPreviewResource(res)}
        onSelectClass={handleClassSelect}
        onSelectSubject={handleSubjectSelect}
        onSelectJournalPost={handleOpenJournalPost}
      />

      {/* Global Preview Modal for Quick Search Results */}
      <ResourcePreviewModal
        resource={quickPreviewResource}
        onClose={() => setQuickPreviewResource(null)}
        onDownload={(res) => {
          void triggerResourceDownload(res, authToken);
          addDownload(res.id);
          handleDownloadResource(res);
        }}
        onResourceUpdated={handleResourceUpdated}
      />

      {/* Global Journal Article Reader Modal */}
      <JournalArticleModal
        post={selectedJournalPost}
        onClose={() => setSelectedJournalPost(null)}
      />

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <MainAppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}
