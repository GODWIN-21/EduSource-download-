import React, { useState, useEffect } from "react";
import { ThemeProvider } from "./context/ThemeContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import {
  AcademicTerm,
  AdminClassItem,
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
import { isAdminPublishedResource } from "./utils/resourceFile";
import { Lock, ShieldAlert, User, GraduationCap } from "lucide-react";

function MainAppContent() {
  const { user, authToken, isAdminVerified, isAuthModalOpen, openAuthModal, closeAuthModal } = useAuth();
  const [currentPage, setCurrentPage] = useState<PageView>(() => {
    if (user?.role === "teacher") return "teacher-dashboard";
    return "home";
  });
  const [authModalMode, setAuthModalMode] = useState<"login" | "register">("login");

  // Resources & Classes hydrated from PostgreSQL backend (start empty at 0 until Admin uploads)
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [classes, setClasses] = useState<AdminClassItem[]>([]);
  const [syncError, setSyncError] = useState<string | null>(null);

  const authHeaders = (includeJson = false): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (includeJson) headers["Content-Type"] = "application/json";
    if (authToken) headers["Authorization"] = `Bearer ${authToken}`;
    return headers;
  };

  useEffect(() => {
    let active = true;
    const loadBackendData = async () => {
      try {
        const headers: Record<string, string> = {};
        if (authToken) headers["Authorization"] = `Bearer ${authToken}`;

        const [resResp, clsResp] = await Promise.all([
          fetch("/api/resources", { headers }),
          fetch("/api/classes", { headers }),
        ]);

        if (!active) return;

        if (resResp.ok) {
          const resJson = await resResp.json();
          if (Array.isArray(resJson.resources)) setResources(resJson.resources);
        }
        if (clsResp.ok) {
          const clsJson = await clsResp.json();
          if (Array.isArray(clsJson.classes)) setClasses(clsJson.classes);
        }
        setSyncError(null);
      } catch {
        if (active) {
          setSyncError("Unable to load curriculum records right now. Please refresh to try again.");
        }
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

  // Global Resource Filter State
  const [filters, setFilters] = useState<FilterState>({
    searchQuery: "",
    subject: "All Subjects",
    grade: "All Grades",
    curriculum: "All Curriculums",
    category: "All Categories",
    fileType: "All Formats",
    sortBy: "popular",
    isFreeOnly: false,
  });

  const handleCategorySelect = (category: ResourceCategory) => {
    setFilters((prev) => ({ ...prev, category }));
    setCurrentPage("services");
  };

  const handleSubjectSelect = (subjectName: string) => {
    setFilters((prev) => ({ ...prev, subject: subjectName }));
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
              classesCount={classes.length}
              onSelectCategory={handleCategorySelect}
              onSelectSubject={handleSubjectSelect}
            />
          </>
        )}

        {currentPage === "services" && (
          <div className="pt-[68px] md:pt-[96px]">
            <ServicesPage
              resources={resources}
              onUploadResource={handleUploadResource}
              onDeleteResource={handleDeleteResource}
              onDownloadResource={handleDownloadResource}
            />
          </div>
        )}

        {currentPage === "resources" && (
          <div className="pt-[68px] md:pt-[96px]">
            <SearchSection
              filters={filters}
              setFilters={setFilters}
              totalResultsCount={publishedResources.length}
            />
            <FeaturedResources
              resources={publishedResources}
              filters={filters}
              setFilters={setFilters}
              onDownloadResource={handleDownloadResource}
            />
          </div>
        )}

        {currentPage === "subjects" && (
          <div className="pt-[68px] md:pt-[96px]">
            <SubjectsSection onSelectSubject={handleSubjectSelect} resources={publishedResources} />
          </div>
        )}

        {currentPage === "pricing" && <PricingSection />}
        {currentPage === "about" && <div className="pt-[68px] md:pt-[96px]"><AboutSection /></div>}
        {currentPage === "blog" && <div className="pt-[68px] md:pt-[96px]"><BlogSection /></div>}
        {currentPage === "contact" && <div className="pt-[68px] md:pt-[96px]"><ContactSection /></div>}

        {/* Teacher Platform — Strictly Teacher Role Only */}
        {currentPage === "teacher-dashboard" && (
          <div className="pt-[68px] md:pt-[96px]">
            {user && user.role === "teacher" ? (
              <TeacherDashboard
                resources={resources}
                onUploadResource={handleUploadResource}
                onDownloadResource={handleDownloadResource}
              />
            ) : (
              <div className="min-h-[70vh] flex items-center justify-center py-16 px-4 bg-slate-50 dark:bg-slate-950">
                <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-5 shadow-lg">
                  <div className="w-14 h-14 bg-blue-50 dark:bg-blue-950/60 rounded-2xl flex items-center justify-center mx-auto text-blue-600 dark:text-sky-400">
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
          <div className="pt-[68px] md:pt-[96px]">
            {isAdminVerified ? (
              <AdminPage
                resources={resources}
                classes={classes}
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
      <Footer setCurrentPage={setCurrentPage} />

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={closeAuthModal}
        initialMode={authModalMode}
        onSuccessLogin={handleSuccessLogin}
      />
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
