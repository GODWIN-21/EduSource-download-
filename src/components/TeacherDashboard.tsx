import React, { useState } from "react";
import {
  AcademicTerm,
  AdminClassItem,
  FrontPageAccent,
  GradeLevel,
  ResourceCategory,
  ResourceItem,
} from "../types";
import { CATEGORIES } from "../data/categories";
import { SUBJECTS } from "../data/subjects";
import { useAuth } from "../context/AuthContext";
import { FrontPageEditor, ResourceFrontPage, resourceToFrontPageProps } from "./ResourceFrontPage";
import { ResourcePreviewModal } from "./ResourcePreviewModal";
import {
  LessonWeekChecklistPanel,
  SchoolHeaderTemplatesPanel,
  TermCalendarPanel,
  useTeacherWorkspace,
} from "./TeacherWorkspaceTools";
import {
  detectFileType,
  getInitialAvatarDataUrl,
  getResourceCoverDataUrl,
  isAdminPublishedResource,
  triggerResourceDownload,
  uploadFileToSupabaseBucket,
} from "../utils/resourceFile";
import {
  BookOpen,
  UploadCloud,
  Download,
  Eye,
  Search,
  Bookmark,
  User,
  X,
  Clock,
  FileUp,
  CheckCircle2,
  FolderCheck,
  History,
  CheckSquare,
  Calendar,
  FileBadge,
} from "lucide-react";

interface TeacherPageProps {
  resources: ResourceItem[];
  classes?: AdminClassItem[];
  isLoading?: boolean;
  onUploadResource: (newResource: ResourceItem) => Promise<{ ok: boolean; error?: string }> | void;
  onDownloadResource: (res: ResourceItem) => void;
  onResourceUpdated?: (updated: ResourceItem) => void;
}

export const TeacherDashboard: React.FC<TeacherPageProps> = ({
  resources,
  classes = [],
  isLoading = false,
  onUploadResource,
  onDownloadResource,
  onResourceUpdated,
}) => {
  const { user, authToken, favorites, toggleFavorite, downloadHistory, addDownload } = useAuth();
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>("All Classes");
  const [selectedTermFilter, setSelectedTermFilter] = useState<AcademicTerm | "All Terms">("All Terms");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<
    "library" | "checklist" | "calendar" | "headers" | "downloads" | "saved" | "upload"
  >("library");
  const { workspace, updateWorkspace, syncState } = useTeacherWorkspace(
    user?.id,
    user?.name || "Class Teacher",
    user?.school || "Partner School",
    authToken
  );
  const [previewResource, setPreviewResource] = useState<ResourceItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Submission form fields (submitted to Admin Review Queue)
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ResourceCategory>("Scheme of Work");
  const [subject, setSubject] = useState(SUBJECTS[0].name);
  const [grade, setGrade] = useState<GradeLevel>("Grade 7-9 (Junior High)");
  const [description, setDescription] = useState("");
  const [teacherName, setTeacherName] = useState(user?.name || "Teacher");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [frontPageSchool, setFrontPageSchool] = useState("");
  const [frontPageSubtitle, setFrontPageSubtitle] = useState("");
  const [frontPageAccent, setFrontPageAccent] = useState<FrontPageAccent>("blue");
  const [frontPageImageUrl, setFrontPageImageUrl] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  // Strict Rule: Teachers ONLY see resources uploaded/published by Admin
  const adminResources = resources.filter(isAdminPublishedResource);

  // Teacher's own pending/rejected submissions (separate from library)
  const mySubmissions = resources.filter(
    (r) =>
      r.uploadedByRole === "teacher" &&
      (r.status === "pending" || r.status === "rejected")
  );

  const classOptions = Array.from(
    new Set([
      ...classes.map((c) => c.name),
      ...adminResources.map((r) => r.className).filter((v): v is string => Boolean(v)),
    ])
  );

  const filteredResources = adminResources.filter((res) => {
    const matchesCat = activeCategory === "All" || res.category === activeCategory;
    const matchesClass =
      selectedClassFilter === "All Classes" || res.className === selectedClassFilter;
    const matchesTerm =
      selectedTermFilter === "All Terms" || res.term === selectedTermFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      q === "" ||
      res.title.toLowerCase().includes(q) ||
      res.subject.toLowerCase().includes(q) ||
      (res.className || "").toLowerCase().includes(q) ||
      res.description.toLowerCase().includes(q);
    return matchesCat && matchesClass && matchesTerm && matchesSearch;
  });

  const savedResources = adminResources.filter((r) => favorites.includes(r.id));

  // Preserve most-recent download order from downloadHistory
  const downloadedResources = downloadHistory
    .slice()
    .reverse()
    .map((id) => adminResources.find((r) => r.id === id))
    .filter((r): r is ResourceItem => Boolean(r));

  const handleDownload = (res: ResourceItem) => {
    void triggerResourceDownload(res, authToken);
    addDownload(res.id);
    onDownloadResource(res);
    showToast(`Downloaded "${res.title}".`);
  };

  const handleFileSelect = (file: File | null) => {
    setUploadError(null);
    setSelectedFile(file);
    if (file && !title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, ""));
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isUploading) return;

    setUploadError(null);
    setIsUploading(true);
    const detectedType = detectFileType(selectedFile, category);

    let fileDataUrl: string | undefined;
    let storagePath: string | undefined;
    let fileName = selectedFile?.name;
    let fileSize = selectedFile
      ? `${Math.max(0.1, selectedFile.size / (1024 * 1024)).toFixed(1)} MB`
      : "1.4 MB";

    if (selectedFile) {
      try {
        const uploaded = await uploadFileToSupabaseBucket(selectedFile, "resources", authToken);
        fileDataUrl = uploaded.url;
        storagePath = uploaded.path;
        fileName = uploaded.fileName;
        fileSize = uploaded.fileSize;
      } catch (err: any) {
        setUploadError(err?.message || "Failed to upload file to Supabase Storage bucket.");
        setIsUploading(false);
        return;
      }
    }

    const resolvedAuthor = teacherName.trim() || user?.name || "Verified Teacher";

    const newResource: ResourceItem = {
      id: `teacher-sub-${Date.now()}`,
      title: title.trim(),
      description:
        description.trim() ||
        `Teacher submitted ${category} for ${subject} (${grade}). Pending Admin approval.`,
      subject,
      grade,
      category,
      fileType: detectedType,
      fileSize,
      fileName,
      fileDataUrl,
      storagePath,
      frontPageImageUrl: frontPageImageUrl || undefined,
      frontPageSubtitle: frontPageSubtitle.trim() || undefined,
      frontPageSchool: frontPageSchool.trim() || undefined,
      frontPageAccent,
      pageCount: 10,
      rating: 5.0,
      ratingCount: 1,
      downloadCount: 0,
      status: "pending",
      uploadedByRole: "teacher",
      author: {
        name: resolvedAuthor,
        role: "Teacher",
        avatar: getInitialAvatarDataUrl(resolvedAuthor, "#000080"),
        verified: false,
      },
      thumbnail:
        frontPageImageUrl ||
        getResourceCoverDataUrl(category, subject, title.trim(), "", "", frontPageAccent),
      tags: [category, subject, grade, "Teacher Submission"],
      createdAt: new Date().toISOString().split("T")[0],
    };

    const result = await onUploadResource(newResource);
    if (result && !result.ok) {
      setUploadError(result.error || "Could not submit resource.");
      setIsUploading(false);
      return;
    }

    setIsUploading(false);
    setUploadSuccess(true);
    setTitle("");
    setDescription("");
    setSelectedFile(null);
    setFrontPageSchool("");
    setFrontPageSubtitle("");
    setFrontPageAccent("blue");
    setFrontPageImageUrl("");

    setTimeout(() => {
      setUploadSuccess(false);
    }, 3000);
  };

  return (
    <div className="py-10 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xl text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Teacher Header */}
        <div className="bg-[#000080] border border-[#000099] rounded-2xl p-6 sm:p-8 text-white flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-200">
              <BookOpen className="w-4 h-4" />
              <span>Teacher Resource Portal</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Verified Teacher Library
            </h1>
            <p className="text-slate-200 text-xs sm:text-sm leading-relaxed">
              Exclusively displaying curriculum resources uploaded and approved by Admin across all {CATEGORIES.length} service models.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab("upload")}
            id="teacher-upload-btn-header"
            className="px-5 py-3 bg-[#F5820D] hover:bg-[#D97208] text-white font-semibold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 shrink-0 whitespace-nowrap transition-colors"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Submit to Admin</span>
          </button>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs font-semibold">Admin Library Items</span>
              <FolderCheck className="w-4 h-4 text-[#000080] dark:text-sky-400" />
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {adminResources.length}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Approved for classroom use</p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs font-semibold">Saved Favorites</span>
              <Bookmark className="w-4 h-4 text-[#F5820D]" />
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {savedResources.length}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Bookmarked resources</p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs font-semibold">Downloaded</span>
              <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {downloadedResources.length}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Recent classroom files</p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs font-semibold">Pending Review</span>
              <Clock className="w-4 h-4 text-slate-500" />
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {mySubmissions.filter((s) => s.status === "pending").length}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Submitted to Admin queue</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab("library")}
            id="teacher-tab-library"
            className={`px-4 py-2 rounded-xl font-semibold text-xs whitespace-nowrap shrink-0 transition-colors flex items-center gap-2 ${
              activeTab === "library"
                ? "bg-[#000080] text-white"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" /> Admin Uploaded Library ({adminResources.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("downloads")}
            id="teacher-tab-downloads"
            className={`px-4 py-2 rounded-xl font-semibold text-xs whitespace-nowrap shrink-0 transition-colors flex items-center gap-2 ${
              activeTab === "downloads"
                ? "bg-[#000080] text-white"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <History className="w-3.5 h-3.5" /> Recent Downloads ({downloadedResources.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("saved")}
            id="teacher-tab-saved"
            className={`px-4 py-2 rounded-xl font-semibold text-xs whitespace-nowrap shrink-0 transition-colors flex items-center gap-2 ${
              activeTab === "saved"
                ? "bg-[#000080] text-white"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" /> Saved Favorites ({savedResources.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("checklist")}
            id="teacher-tab-checklist"
            className={`px-4 py-2 rounded-xl font-semibold text-xs whitespace-nowrap shrink-0 transition-colors flex items-center gap-2 ${
              activeTab === "checklist"
                ? "bg-[#000080] text-white"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" /> Weekly Checklist
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("calendar")}
            id="teacher-tab-calendar"
            className={`px-4 py-2 rounded-xl font-semibold text-xs whitespace-nowrap shrink-0 transition-colors flex items-center gap-2 ${
              activeTab === "calendar"
                ? "bg-[#000080] text-white"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Calendar className="w-3.5 h-3.5" /> Term Calendar
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("headers")}
            id="teacher-tab-headers"
            className={`px-4 py-2 rounded-xl font-semibold text-xs whitespace-nowrap shrink-0 transition-colors flex items-center gap-2 ${
              activeTab === "headers"
                ? "bg-[#000080] text-white"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <FileBadge className="w-3.5 h-3.5" /> Header Templates
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("upload")}
            id="teacher-tab-upload"
            className={`px-4 py-2 rounded-xl font-semibold text-xs whitespace-nowrap shrink-0 transition-colors flex items-center gap-2 ${
              activeTab === "upload"
                ? "bg-[#000080] text-white"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <UploadCloud className="w-3.5 h-3.5" /> Submit Resource to Admin
          </button>
        </div>

        {/* TEACHER WORKSPACE UPGRADE TABS */}
        {activeTab === "checklist" && (
          <LessonWeekChecklistPanel
            workspace={workspace}
            updateWorkspace={updateWorkspace}
            syncState={syncState}
            resources={adminResources}
            onPreviewResource={(res) => setPreviewResource(res)}
            showToast={showToast}
          />
        )}

        {activeTab === "calendar" && (
          <TermCalendarPanel
            workspace={workspace}
            updateWorkspace={updateWorkspace}
            syncState={syncState}
            showToast={showToast}
          />
        )}

        {activeTab === "headers" && (
          <SchoolHeaderTemplatesPanel
            workspace={workspace}
            updateWorkspace={updateWorkspace}
            syncState={syncState}
            showToast={showToast}
          />
        )}

        {/* TAB 1: ADMIN LIBRARY */}
        {activeTab === "library" && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
                  <button
                    type="button"
                    onClick={() => setActiveCategory("All")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                      activeCategory === "All"
                        ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    All Models ({adminResources.length})
                  </button>
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveCategory(cat.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                        activeCategory === cat.id
                          ? "bg-[#000080] text-white"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                      }`}
                    >
                      {cat.title} ({adminResources.filter((r) => r.category === cat.id).length})
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                  <select
                    value={selectedClassFilter}
                    onChange={(e) => setSelectedClassFilter(e.target.value)}
                    aria-label="Filter by class"
                    className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#000080]"
                  >
                    <option value="All Classes">All Classes</option>
                    {classOptions.map((cName) => (
                      <option key={cName} value={cName}>
                        {cName}
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedTermFilter}
                    onChange={(e) =>
                      setSelectedTermFilter(e.target.value as AcademicTerm | "All Terms")
                    }
                    aria-label="Filter by academic term"
                    className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#000080]"
                  >
                    <option value="All Terms">All Terms</option>
                    <option value="Term 1">Term 1</option>
                    <option value="Term 2">Term 2</option>
                    <option value="Term 3">Term 3</option>
                  </select>

                  <div className="relative flex-1 sm:w-56">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search admin resources..."
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#000080]"
                    />
                  </div>
                </div>
              </div>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 animate-pulse"
                  >
                    <div className="h-36 rounded-xl bg-slate-200 dark:bg-slate-800" />
                    <div className="space-y-2">
                      <div className="h-3 w-28 rounded bg-slate-200 dark:bg-slate-800" />
                      <div className="h-5 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredResources.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredResources.map((res) => {
                  const isSaved = favorites.includes(res.id);
                  return (
                    <div
                      key={res.id}
                      className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <ResourceFrontPage {...resourceToFrontPageProps(res)} compact />

                        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="font-semibold text-[#000080] dark:text-sky-400">
                            {res.category}
                          </span>
                          <span className="font-mono">
                            {res.fileType} · {res.fileSize}
                          </span>
                        </div>

                        <div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {res.className ? `${res.className} (${res.term || "Term 1"}) · ` : ""}
                            {res.subject} · {res.grade}
                          </div>
                          <h3 className="text-base font-bold text-slate-900 dark:text-white line-clamp-2 mt-0.5">
                            {res.title}
                          </h3>
                        </div>

                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                          {res.description}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                          <User className="w-3.5 h-3.5" />
                          <span className="text-[11px] truncate max-w-[100px]">{res.author.name}</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleFavorite(res.id)}
                            className={`p-1.5 rounded-lg transition-colors ${
                              isSaved
                                ? "bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800"
                            }`}
                            title={isSaved ? "Remove from favorites" : "Save to favorites"}
                          >
                            <Bookmark className={`w-3.5 h-3.5 ${isSaved ? "fill-current" : ""}`} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPreviewResource(res)}
                            className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" /> Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownload(res)}
                            title="Download resource"
                            className="px-2.5 py-1.5 bg-[#000080] hover:bg-[#000066] text-white text-xs font-semibold rounded-lg flex items-center gap-1"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center max-w-2xl mx-auto space-y-4">
                <Clock className="w-9 h-9 text-slate-400 mx-auto" />
                <div className="space-y-1.5">
                  <div className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                    0 Matching Admin-Uploaded Items
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {adminResources.length === 0
                      ? "Waiting for Admin Resource Uploads"
                      : "No Resources Match Active Filters"}
                  </h3>
                  <p className="text-slate-500 dark:text-slate-400 text-xs max-w-md mx-auto leading-relaxed">
                    Teachers only see verified resources uploaded or approved by Admin. Adjust your class, term, or search filter, or wait for Admin uploads.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: RECENT DOWNLOADS */}
        {activeTab === "downloads" && (
          <div>
            {downloadedResources.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {downloadedResources.map((res) => (
                  <div
                    key={res.id}
                    className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <ResourceFrontPage {...resourceToFrontPageProps(res)} compact />
                      <div className="text-[11px] font-semibold text-[#000080] dark:text-sky-400">
                        {res.className ? `${res.className} (${res.term || "Term 1"}) · ` : ""}
                        {res.category} · {res.subject}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {res.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                        {res.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-3 border-t border-slate-100 dark:border-slate-800">
                      <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {res.fileType} · {res.fileSize}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewResource(res)}
                          className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 font-semibold rounded-lg"
                        >
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownload(res)}
                          className="px-3 py-1.5 bg-[#000080] hover:bg-[#000066] text-white font-semibold rounded-lg"
                        >
                          Download Again
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                <History className="w-8 h-8 text-slate-400 mx-auto" />
                <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200">
                  No Download History Yet
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Files you download from the library appear here for fast repeat classroom access.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: SAVED FAVORITES */}
        {activeTab === "saved" && (
          <div>
            {savedResources.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {savedResources.map((res) => (
                  <div
                    key={res.id}
                    className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <ResourceFrontPage {...resourceToFrontPageProps(res)} compact />
                      <div className="text-[11px] font-semibold text-[#000080] dark:text-sky-400">
                        {res.className ? `${res.className} (${res.term || "Term 1"}) · ` : ""}
                        {res.category} · {res.subject}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {res.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                        {res.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-3 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => toggleFavorite(res.id)}
                        className="text-rose-600 dark:text-rose-400 font-semibold"
                      >
                        Remove
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewResource(res)}
                          className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 font-semibold rounded-lg"
                        >
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownload(res)}
                          className="px-3 py-1.5 bg-[#000080] hover:bg-[#000066] text-white font-semibold rounded-lg"
                        >
                          Download
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                <Bookmark className="w-8 h-8 text-slate-400 mx-auto" />
                <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200">
                  No Saved Resources Yet
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Bookmark any Admin-published resource to access it quickly here.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SUBMIT RESOURCE TO ADMIN */}
        {activeTab === "upload" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-[#000080] dark:text-sky-400">
                  Teacher Submission
                </span>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  Submit Resource for Admin Review
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Submitted materials enter the Admin Moderation Queue and appear in the Teacher Library once approved by Admin.
                </p>
              </div>

              {uploadSuccess && (
                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 rounded-xl flex items-center gap-2.5 text-xs font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Submitted to Admin for review! It will appear in the library after Admin approval.</span>
                </div>
              )}

              <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files?.[0] || null;
                    if (file) handleFileSelect(file);
                  }}
                  className="border border-dashed border-slate-300 dark:border-slate-700 hover:border-[#000080] rounded-xl p-5 text-center cursor-pointer bg-slate-50 dark:bg-slate-800/40 relative"
                >
                  <input
                    type="file"
                    onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <FileUp className="w-6 h-6 text-[#000080] dark:text-sky-400 mx-auto mb-1.5" />
                  <p className="font-semibold text-slate-700 dark:text-slate-200">
                    Click to select a file or drag and drop
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">PDF, DOCX, PPTX, ZIP, MP4</p>
                </div>

                {selectedFile && (
                  <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#F2F2FF] dark:bg-slate-800 border border-[#000080]/20 dark:border-slate-700">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-white truncate">
                        {selectedFile.name}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {Math.max(0.1, selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedFile(null)}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400 font-semibold text-[11px] border border-slate-200 dark:border-slate-600 hover:bg-rose-50 shrink-0 flex items-center gap-1"
                    >
                      <X className="w-3 h-3" /> Clear
                    </button>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">
                    Service Model
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ResourceCategory)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium text-slate-800 dark:text-slate-100"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">
                    Resource Title
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Grade 8 Mathematics Assessment Paper"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">Subject</label>
                    <select
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100"
                    >
                      {SUBJECTS.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">Grade Level</label>
                    <select
                      value={grade}
                      onChange={(e) => setGrade(e.target.value as GradeLevel)}
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100"
                    >
                      <option value="Kindergarten">Kindergarten</option>
                      <option value="Grade 1-3 (Primary)">Grade 1-3 (Primary)</option>
                      <option value="Grade 4-6 (Upper Primary)">Grade 4-6 (Upper Primary)</option>
                      <option value="Grade 7-9 (Junior High)">Grade 7-9 (Junior High)</option>
                      <option value="Grade 10-12 (Senior High)">Grade 10-12 (Senior High)</option>
                      <option value="All Grades">All Grades</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Teacher Name</label>
                  <input
                    type="text"
                    value={teacherName}
                    onChange={(e) => setTeacherName(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Description</label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Provide overview or key topic highlights..."
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100"
                  />
                </div>

                <FrontPageEditor
                  title={title}
                  category={category}
                  subject={subject}
                  grade={grade}
                  authorName={teacherName}
                  frontPageSubtitle={frontPageSubtitle}
                  setFrontPageSubtitle={setFrontPageSubtitle}
                  frontPageSchool={frontPageSchool}
                  setFrontPageSchool={setFrontPageSchool}
                  frontPageAccent={frontPageAccent}
                  setFrontPageAccent={setFrontPageAccent}
                  frontPageImageUrl={frontPageImageUrl}
                  setFrontPageImageUrl={setFrontPageImageUrl}
                />

                {uploadError && (
                  <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-xl text-rose-700 dark:text-rose-300 text-xs font-medium">
                    {uploadError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isUploading}
                  className="w-full py-3 bg-[#000080] hover:bg-[#000066] disabled:opacity-60 text-white font-semibold text-xs rounded-xl transition-colors"
                >
                  {isUploading ? "Uploading & Submitting..." : "Submit for Admin Approval"}
                </button>
              </form>
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                My Submission Queue ({mySubmissions.length})
              </h4>
              {mySubmissions.length > 0 ? (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {mySubmissions.map((sub) => (
                    <div key={sub.id} className="py-3 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-900 dark:text-white truncate max-w-[200px]">
                          {sub.title}
                        </span>
                        <span
                          className={`font-semibold ${
                            sub.status === "rejected"
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-amber-600 dark:text-amber-400"
                          }`}
                        >
                          {sub.status === "rejected" ? "Rejected" : "Pending Admin"}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {sub.category} · {sub.subject} · {sub.createdAt}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No pending submissions. Resources you submit will wait here until Admin approves them into the Teacher Library.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      <ResourcePreviewModal
        resource={previewResource}
        onClose={() => setPreviewResource(null)}
        onDownload={(res) => handleDownload(res)}
        onResourceUpdated={(updated) => {
          setPreviewResource(updated);
          onResourceUpdated?.(updated);
        }}
      />
    </div>
  );
};
