import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  AcademicTerm,
  AdminClassItem,
  FrontPageAccent,
  GradeLevel,
  JournalPost,
  ResourceCategory,
  ResourceItem,
} from "../types";
import { CATEGORIES } from "../data/categories";
import { SUBJECTS } from "../data/subjects";
import {
  detectFileType,
  getInitialAvatarDataUrl,
  getResourceCoverDataUrl,
  isAdminPublishedResource,
  triggerResourceDownload,
  uploadFileToSupabaseBucket,
} from "../utils/resourceFile";
import { useAuth } from "../context/AuthContext";
import { FrontPageEditor, ResourceFrontPage, resourceToFrontPageProps } from "./ResourceFrontPage";
import { ResourcePreviewModal } from "./ResourcePreviewModal";
import { AdminJournalPanel, JournalDraftInput } from "./AdminJournalPanel";
import { AdminOverviewPanel } from "./AdminOverviewPanel";
import { AdminLessonNoteStudio } from "./AdminLessonNoteStudio";
import { JournalArticleModal } from "./JournalArticleModal";
import {
  ShieldAlert,
  Trash2,
  Eye,
  Search,
  CheckCircle2,
  FileText,
  Layers,
  Plus,
  X,
  Download,
  User,
  Check,
  XCircle,
  Clock,
  FileUp,
  GraduationCap,
  BookOpen,
  Calendar,
  Newspaper,
  BarChart3,
  Sparkles,
} from "lucide-react";

interface AdminPageProps {
  resources: ResourceItem[];
  classes: AdminClassItem[];
  journalPosts: JournalPost[];
  isLoading?: boolean;
  onAddClass: (name: string, term: AcademicTerm, initialSubjects?: string[]) => AdminClassItem;
  onUpdateClassTerm: (classId: string, term: AcademicTerm) => void;
  onAddSubjectToClass: (classId: string, subjectName: string) => void;
  onRemoveSubjectFromClass: (classId: string, subjectName: string) => void;
  onDeleteClass: (classId: string) => void;
  onUploadResource: (newResource: ResourceItem) => Promise<{ ok: boolean; error?: string }> | void;
  onDeleteResource: (id: string) => void;
  onApproveResource: (id: string) => void;
  onRejectResource: (id: string) => void;
  onDownloadResource: (res: ResourceItem) => void;
  onResourceUpdated?: (updated: ResourceItem) => void;
  onCreateJournalPost: (input: JournalDraftInput) => Promise<{ ok: boolean; error?: string }>;
  onUpdateJournalPost: (
    id: string,
    updates: Partial<JournalPost>
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteJournalPost: (id: string) => void;
}

const TERMS: AcademicTerm[] = ["Term 1", "Term 2", "Term 3"];

export const AdminPage: React.FC<AdminPageProps> = ({
  resources,
  classes,
  journalPosts,
  isLoading = false,
  onAddClass,
  onUpdateClassTerm,
  onAddSubjectToClass,
  onRemoveSubjectFromClass,
  onDeleteClass,
  onUploadResource,
  onDeleteResource,
  onApproveResource,
  onRejectResource,
  onDownloadResource,
  onResourceUpdated,
  onCreateJournalPost,
  onUpdateJournalPost,
  onDeleteJournalPost,
}) => {
  const { authToken } = useAuth();
  const [activeTab, setActiveTab] = useState<
    "overview" | "classes" | "directory" | "queue" | "models" | "journal" | "lesson-studio"
  >("overview");
  const [unreadInquiriesCount, setUnreadInquiriesCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [previewResource, setPreviewResource] = useState<ResourceItem | null>(null);
  const [previewJournalPost, setPreviewJournalPost] = useState<JournalPost | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    type: "class" | "resource" | "journal";
    id: string;
    label: string;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Class Management State
  const [newClassName, setNewClassName] = useState("");
  const [newClassTerm, setNewClassTerm] = useState<AcademicTerm>("Term 1");
  const [selectedClassId, setSelectedClassId] = useState<string>(classes[0]?.id || "");
  const [subjectToAdd, setSubjectToAdd] = useState("");
  const [customSubjectInput, setCustomSubjectInput] = useState("");

  useEffect(() => {
    if (classes.length === 0) {
      setSelectedClassId("");
    } else if (!classes.some((c) => c.id === selectedClassId)) {
      setSelectedClassId(classes[0].id);
    }
  }, [classes, selectedClassId]);

  const activeClass = classes.find((c) => c.id === selectedClassId) || null;

  // Upload Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ResourceCategory>("Scheme of Work");
  const [targetClassId, setTargetClassId] = useState<string>("");
  const [targetTerm, setTargetTerm] = useState<AcademicTerm>("Term 1");
  const [subject, setSubject] = useState(SUBJECTS[0].name);
  const [isCreatingNewSubject, setIsCreatingNewSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [grade, setGrade] = useState<GradeLevel>("Grade 7-9 (Junior High)");
  const [description, setDescription] = useState("");
  const [authorName, setAuthorName] = useState("System Admin");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Front Page State
  const [frontPageSchool, setFrontPageSchool] = useState("");
  const [frontPageSubtitle, setFrontPageSubtitle] = useState("");
  const [frontPageAccent, setFrontPageAccent] = useState<FrontPageAccent>("purple");
  const [frontPageImageUrl, setFrontPageImageUrl] = useState("");

  const publishedResources = resources.filter(isAdminPublishedResource);
  const pendingResources = resources.filter((r) => r.status === "pending");
  const totalDownloads = publishedResources.reduce((acc, curr) => acc + curr.downloadCount, 0);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const filteredPublished = publishedResources.filter((res) => {
    const matchesCat = selectedCategory === "All" || res.category === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      q === "" ||
      res.title.toLowerCase().includes(q) ||
      res.subject.toLowerCase().includes(q) ||
      (res.className && res.className.toLowerCase().includes(q)) ||
      res.author.name.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const resetUploadModal = (opts?: {
    category?: ResourceCategory;
    classItem?: AdminClassItem | null;
    subjectName?: string;
  }) => {
    setCategory(opts?.category || "Scheme of Work");
    setTargetClassId(opts?.classItem?.id || "");
    setTargetTerm(opts?.classItem?.term || "Term 1");
    setSubject(opts?.subjectName || opts?.classItem?.subjects[0] || SUBJECTS[0].name);
    setIsCreatingNewSubject(false);
    setNewSubjectName("");
    setTitle("");
    setDescription("");
    setSelectedFile(null);
    setFrontPageSchool("");
    setFrontPageSubtitle("");
    setFrontPageAccent("purple");
    setFrontPageImageUrl("");
    setUploadError(null);
    setIsAddModalOpen(true);
  };

  const handleSelectedFile = (file: File | null) => {
    setUploadError(null);
    setSelectedFile(file);
    if (file && !title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, ""));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleSelectedFile(e.target.files?.[0] || null);
  };

  const handleCreateClass = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newClassName.trim();
    if (!trimmed) return;
    if (classes.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      showToast(`Class "${trimmed}" already exists.`);
      return;
    }
    const created = onAddClass(trimmed, newClassTerm);
    setSelectedClassId(created.id);
    setNewClassName("");
    showToast(`Added class "${created.name}" (${created.term}).`);
  };

  const handleAddSubjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClass) return;
    const finalSubject = (customSubjectInput.trim() || subjectToAdd).trim();
    if (!finalSubject) return;
    if (activeClass.subjects.some((s) => s.toLowerCase() === finalSubject.toLowerCase())) {
      showToast(`"${finalSubject}" is already added to ${activeClass.name}.`);
      return;
    }
    onAddSubjectToClass(activeClass.id, finalSubject);
    setSubjectToAdd("");
    setCustomSubjectInput("");
    showToast(`Added "${finalSubject}" to ${activeClass.name}.`);
  };

  const handleClassSelectionInModal = (nextClassId: string) => {
    setTargetClassId(nextClassId);
    const found = classes.find((c) => c.id === nextClassId);
    if (found) {
      setTargetTerm(found.term);
      if (found.subjects.length > 0 && !found.subjects.includes(subject)) {
        setSubject(found.subjects[0]);
      }
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isSubmitting) return;

    const resolvedSubject = (isCreatingNewSubject ? newSubjectName : subject).trim();
    if (!resolvedSubject) {
      setUploadError("Please select or enter a subject name.");
      return;
    }

    setUploadError(null);
    setIsSubmitting(true);
    const detectedType = detectFileType(selectedFile, category);

    let fileDataUrl: string | undefined;
    let storagePath: string | undefined;
    let fileName = selectedFile?.name;
    let fileSize = selectedFile
      ? `${Math.max(0.1, selectedFile.size / (1024 * 1024)).toFixed(1)} MB`
      : "1.2 MB";

    if (selectedFile) {
      try {
        const uploaded = await uploadFileToSupabaseBucket(selectedFile, "resources", authToken);
        fileDataUrl = uploaded.url;
        storagePath = uploaded.path;
        fileName = uploaded.fileName;
        fileSize = uploaded.fileSize;
      } catch (err: any) {
        setUploadError(err?.message || "Failed to upload file to Supabase Storage bucket.");
        setIsSubmitting(false);
        return;
      }
    }

    const resolvedAuthor = authorName.trim() || "System Admin";
    const chosenClass = classes.find((c) => c.id === targetClassId);

    const newResource: ResourceItem = {
      id: `admin-res-${Date.now()}`,
      title: title.trim(),
      description:
        description.trim() ||
        `Admin verified ${category} resource for ${resolvedSubject}${chosenClass ? ` · ${chosenClass.name} (${targetTerm})` : ` (${grade})`}.`,
      subject: resolvedSubject,
      grade,
      category,
      classId: chosenClass?.id,
      className: chosenClass?.name,
      term: chosenClass ? targetTerm : undefined,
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
      status: "published",
      uploadedByRole: "admin",
      author: {
        name: resolvedAuthor,
        role: "System Admin",
        avatar: getInitialAvatarDataUrl(resolvedAuthor, "#7C3AED"),
        verified: true,
      },
      thumbnail:
        frontPageImageUrl ||
        getResourceCoverDataUrl(
          category,
          resolvedSubject,
          title.trim(),
          chosenClass?.name || "",
          chosenClass ? targetTerm : "",
          frontPageAccent
        ),
      tags: [
        category,
        resolvedSubject,
        ...(chosenClass ? [chosenClass.name, targetTerm] : [grade]),
        "Official Admin",
      ],
      createdAt: new Date().toISOString().split("T")[0],
    };

    const result = await onUploadResource(newResource);
    if (result && !result.ok) {
      setUploadError(result.error || "Could not publish resource.");
      setIsSubmitting(false);
      return;
    }

    if (
      chosenClass &&
      !chosenClass.subjects.some((s) => s.toLowerCase() === resolvedSubject.toLowerCase())
    ) {
      onAddSubjectToClass(chosenClass.id, resolvedSubject);
    }

    setIsSubmitting(false);
    setIsAddModalOpen(false);
    setTitle("");
    setDescription("");
    setSelectedFile(null);
    setIsCreatingNewSubject(false);
    setNewSubjectName("");
    showToast(
      chosenClass
        ? `Published "${newResource.title}" under ${resolvedSubject} (${chosenClass.name} · ${targetTerm}).`
        : `Published "${newResource.title}" under ${resolvedSubject}.`
    );
  };

  const handleDownload = (res: ResourceItem) => {
    void triggerResourceDownload(res, authToken);
    onDownloadResource(res);
    showToast(`Downloaded "${res.title}".`);
  };

  // Resources belonging to currently selected class & its active term
  const activeClassResources = activeClass
    ? publishedResources.filter(
        (r) =>
          (r.classId === activeClass.id || r.className === activeClass.name) &&
          (!r.term || r.term === activeClass.term)
      )
    : [];

  // Available subjects inside upload modal (selected class subjects + existing resource subjects + standard subjects)
  const modalClass = classes.find((c) => c.id === targetClassId) || null;
  const modalSubjectOptions = Array.from(
    new Set([
      ...(modalClass?.subjects || []),
      ...classes.flatMap((c) => c.subjects),
      ...resources.map((r) => r.subject).filter(Boolean),
      ...SUBJECTS.map((s) => s.name),
      ...(subject ? [subject] : []),
    ])
  );
  const activeModalSubject = (isCreatingNewSubject ? newSubjectName.trim() : subject) || subject;

  return (
    <div className="py-10 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xl text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Admin Header */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 text-white flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-purple-300">
              <ShieldAlert className="w-4 h-4" />
              <span>Admin Control Center</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Class, Term & Resource Administration
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
              Add classes, choose academic terms, configure subjects per class, and upload resources with custom front pages across all {CATEGORIES.length} service models.
            </p>
          </div>

          <button
            onClick={() =>
              resetUploadModal({
                classItem: activeTab === "classes" ? activeClass : null,
              })
            }
            id="admin-add-resource-btn"
            className="px-5 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 shrink-0 whitespace-nowrap transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Upload Verified Resource</span>
          </button>
        </div>

        {/* KPI Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            onClick={() => setActiveTab("classes")}
            className="text-left bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-purple-400 dark:hover:border-purple-600 transition-colors space-y-1"
          >
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs font-semibold">Managed Classes</span>
              <GraduationCap className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {classes.length}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Classes with terms & subjects</p>
          </button>

          <button
            onClick={() => setActiveTab("directory")}
            className="text-left bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-purple-400 dark:hover:border-purple-600 transition-colors space-y-1"
          >
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs font-semibold">Published Resources</span>
              <FileText className="w-4 h-4 text-blue-600 dark:text-sky-400" />
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {publishedResources.length}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Visible on Services & Teacher Portal</p>
          </button>

          <button
            onClick={() => setActiveTab("queue")}
            className="text-left bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-purple-400 dark:hover:border-purple-600 transition-colors space-y-1"
          >
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs font-semibold">Pending Review</span>
              <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {pendingResources.length}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Awaiting admin approval</p>
          </button>

          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs font-semibold">Total Downloads</span>
              <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {totalDownloads}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Recorded across published files</p>
          </div>
        </div>

        {/* Workspace Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <button
            onClick={() => setActiveTab("overview")}
            id="admin-tab-overview"
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-2 ${
              activeTab === "overview"
                ? "bg-purple-600 text-white"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Overview &amp; Subscribers
            {unreadInquiriesCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-bold leading-none">
                {unreadInquiriesCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("classes")}
            id="admin-tab-classes"
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-2 ${
              activeTab === "classes"
                ? "bg-purple-600 text-white"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            Classes & Subjects ({classes.length})
          </button>

          <button
            onClick={() => setActiveTab("directory")}
            id="admin-tab-directory"
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-2 ${
              activeTab === "directory"
                ? "bg-purple-600 text-white"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Published Directory ({publishedResources.length})
          </button>

          <button
            onClick={() => setActiveTab("queue")}
            id="admin-tab-queue"
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-2 ${
              activeTab === "queue"
                ? "bg-purple-600 text-white"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Moderation Queue ({pendingResources.length})
          </button>

          <button
            onClick={() => setActiveTab("models")}
            id="admin-tab-models"
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-2 ${
              activeTab === "models"
                ? "bg-purple-600 text-white"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Service Models ({CATEGORIES.length})
          </button>

          <button
            onClick={() => setActiveTab("journal")}
            id="admin-tab-journal"
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-2 ${
              activeTab === "journal"
                ? "bg-purple-600 text-white"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Newspaper className="w-3.5 h-3.5" />
            Journal Articles ({journalPosts.length})
          </button>

          <button
            onClick={() => setActiveTab("lesson-studio")}
            id="admin-tab-lesson-studio"
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-2 ${
              activeTab === "lesson-studio"
                ? "bg-purple-600 text-white"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            AI Lesson Note Studio
          </button>
        </div>

        {/* TAB 1: MANAGE CLASSES, TERMS, SUBJECTS & CLASS UPLOADS */}
        {activeTab === "classes" && (
          <div className="space-y-6">
            {/* Add Class Form */}
            <form
              onSubmit={handleCreateClass}
              className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-end gap-3"
            >
              <div className="flex-1 space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Add New Class
                </label>
                <input
                  type="text"
                  required
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder="e.g. Primary 4, JHS 1, Grade 8A"
                  id="admin-new-class-input"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="w-full md:w-44 space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Starting Term
                </label>
                <select
                  value={newClassTerm}
                  onChange={(e) => setNewClassTerm(e.target.value as AcademicTerm)}
                  id="admin-new-class-term"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-white"
                >
                  {TERMS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                id="admin-add-class-btn"
                className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Class</span>
              </button>
            </form>

            {classes.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Class List Sidebar */}
                <div className="lg:col-span-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between px-1 pb-1">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Classes ({classes.length})
                    </h2>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Select a class
                    </span>
                  </div>

                  <div className="space-y-2">
                    {classes.map((cls) => {
                      const isSelected = cls.id === activeClass?.id;
                      const resCount = publishedResources.filter(
                        (r) => r.classId === cls.id || r.className === cls.name
                      ).length;

                      return (
                        <div
                          key={cls.id}
                          className={`rounded-xl border transition-colors p-3.5 flex items-center justify-between gap-2 ${
                            isSelected
                              ? "bg-purple-50 dark:bg-purple-950/40 border-purple-500"
                              : "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 hover:border-purple-300"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedClassId(cls.id)}
                            className="flex-1 text-left min-w-0 space-y-1"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                {cls.name}
                              </span>
                              <span className="text-[11px] font-mono font-semibold text-purple-600 dark:text-purple-400 shrink-0">
                                {cls.term}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                              {cls.subjects.length} {cls.subjects.length === 1 ? "Subject" : "Subjects"} · {resCount} {resCount === 1 ? "Resource" : "Resources"}
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirm({
                                type: "class",
                                id: cls.id,
                                label: cls.name,
                              })
                            }
                            title="Delete class"
                            className="p-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/50 rounded-lg shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Class Detail Workspace */}
                {activeClass && (
                  <div className="lg:col-span-8 space-y-6">
                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-6">
                      {/* Class Title, Term Switcher & Direct Upload */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-xs font-semibold text-purple-600 dark:text-purple-400">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>Active Term Configuration</span>
                          </div>
                          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                            {activeClass.name}
                          </h2>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                            {TERMS.map((termOption) => (
                              <button
                                key={termOption}
                                type="button"
                                onClick={() => {
                                  onUpdateClassTerm(activeClass.id, termOption);
                                  showToast(`${activeClass.name} switched to ${termOption}.`);
                                }}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                  activeClass.term === termOption
                                    ? "bg-purple-600 text-white"
                                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                                }`}
                              >
                                {termOption}
                              </button>
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              resetUploadModal({
                                classItem: activeClass,
                                subjectName: activeClass.subjects[0] || SUBJECTS[0].name,
                              })
                            }
                            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Upload for {activeClass.name}</span>
                          </button>
                        </div>
                      </div>

                      {/* Add Subject to Selected Class */}
                      <form onSubmit={handleAddSubjectSubmit} className="space-y-3">
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                          Add Subject to {activeClass.name} ({activeClass.term})
                        </label>
                        <div className="flex flex-col sm:flex-row gap-2.5">
                          <select
                            value={subjectToAdd}
                            onChange={(e) => {
                              setSubjectToAdd(e.target.value);
                              if (e.target.value) setCustomSubjectInput("");
                            }}
                            className="sm:w-56 p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white"
                          >
                            <option value="">Choose curriculum subject...</option>
                            {SUBJECTS.map((s) => (
                              <option key={s.id} value={s.name}>
                                {s.name}
                              </option>
                            ))}
                          </select>

                          <input
                            type="text"
                            value={customSubjectInput}
                            onChange={(e) => {
                              setCustomSubjectInput(e.target.value);
                              if (e.target.value) setSubjectToAdd("");
                            }}
                            placeholder="Or type custom subject name..."
                            id="admin-custom-subject-input"
                            className="flex-1 p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                          />

                          <button
                            type="submit"
                            id="admin-add-subject-btn"
                            className="px-4 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-200 font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add Subject</span>
                          </button>
                        </div>
                      </form>

                      {/* Subjects List in Class */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Subjects in {activeClass.name} ({activeClass.subjects.length})
                          </h3>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            Showing counts for {activeClass.term}
                          </span>
                        </div>

                        {activeClass.subjects.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {activeClass.subjects.map((subj) => {
                              const subjCount = activeClassResources.filter(
                                (r) => r.subject.toLowerCase() === subj.toLowerCase()
                              ).length;

                              return (
                                <div
                                  key={subj}
                                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                                >
                                  <div className="min-w-0 space-y-0.5">
                                    <div className="flex items-center gap-1.5">
                                      <BookOpen className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
                                      <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                        {subj}
                                      </span>
                                    </div>
                                    <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                                      {subjCount} {subjCount === 1 ? "Resource" : "Resources"} in {activeClass.term}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        resetUploadModal({
                                          classItem: activeClass,
                                          subjectName: subj,
                                        })
                                      }
                                      className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-semibold rounded-lg flex items-center gap-1"
                                    >
                                      <Plus className="w-3 h-3" /> Upload
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onRemoveSubjectFromClass(activeClass.id, subj);
                                        showToast(`Removed "${subj}" from ${activeClass.name}.`);
                                      }}
                                      title="Remove subject"
                                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="p-6 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                            0 subjects added to {activeClass.name} yet. Select or type a subject above to organize resources by subject.
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Class Resources with Front Pages */}
                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-base font-bold text-slate-900 dark:text-white">
                            {activeClass.name} · {activeClass.term} Resources ({activeClassResources.length})
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Uploaded resources display their front page cover and are visible to teachers.
                          </p>
                        </div>
                      </div>

                      {activeClassResources.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {activeClassResources.map((res) => (
                            <div
                              key={res.id}
                              className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 flex flex-col justify-between gap-3"
                            >
                              <div className="space-y-3">
                                <ResourceFrontPage {...resourceToFrontPageProps(res)} compact />
                                <div>
                                  <div className="text-[11px] font-semibold text-purple-600 dark:text-purple-400">
                                    {res.subject} · {res.category}
                                  </div>
                                  <h4 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1 mt-0.5">
                                    {res.title}
                                  </h4>
                                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
                                    {res.description}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 dark:border-slate-700/80">
                                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                                  {res.fileType} · {res.fileSize}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    onClick={() => setPreviewResource(res)}
                                    className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-[11px] font-semibold flex items-center gap-1"
                                  >
                                    <Eye className="w-3 h-3" /> Preview
                                  </button>
                                  <button
                                    onClick={() => handleDownload(res)}
                                    className="p-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg"
                                    title="Download"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDeleteConfirm({
                                        type: "resource",
                                        id: res.id,
                                        label: res.title,
                                      })
                                    }
                                    className="p-1.5 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 rounded-lg"
                                    title="Delete"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
                          <FileText className="w-8 h-8 text-slate-400 mx-auto" />
                          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            0 resources uploaded for {activeClass.name} ({activeClass.term})
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              resetUploadModal({
                                classItem: activeClass,
                                subjectName: activeClass.subjects[0] || SUBJECTS[0].name,
                              })
                            }
                            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5"
                          >
                            <Plus className="w-3.5 h-3.5" /> Upload Class Resource
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : isLoading ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
                <div className="lg:col-span-4 h-64 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
                <div className="lg:col-span-8 h-64 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 p-12 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-3">
                <GraduationCap className="w-10 h-10 text-purple-500 mx-auto" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  0 Classes Added Yet
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  Add a class above (for example Primary 4, JHS 1, or Grade 8), select its academic term, add subjects for that class, and upload class resources with front pages.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: PUBLISHED DIRECTORY */}
        {activeTab === "directory" && (
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Published Resources Directory
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Resources listed here are live on Services and visible in the Teacher Portal.
                </p>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none"
                >
                  <option value="All">All Models ({publishedResources.length})</option>
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>

                <div className="relative flex-1 sm:w-60">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Filter resources..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {filteredPublished.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 font-semibold">
                      <th className="py-3 px-4">Resource & Front Page</th>
                      <th className="py-3 px-4">Model</th>
                      <th className="py-3 px-4">Class / Term / Subject</th>
                      <th className="py-3 px-4">Publisher</th>
                      <th className="py-3 px-4">Format</th>
                      <th className="py-3 px-4 text-right">Downloads</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredPublished.map((res) => (
                      <tr key={res.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={res.frontPageImageUrl || res.thumbnail}
                              alt={res.title}
                              className="w-12 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 dark:text-white max-w-xs truncate">
                                {res.title}
                              </div>
                              <div className="text-[11px] text-slate-400 font-mono">
                                {res.createdAt}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-700 dark:text-slate-300 font-medium whitespace-nowrap">
                          {res.category}
                        </td>
                        <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                          <div className="font-medium">
                            {res.className ? `${res.className} (${res.term || "Term 1"}) · ` : ""}
                            {res.subject}
                          </div>
                          <div className="text-[11px] text-slate-400">{res.grade}</div>
                        </td>
                        <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                          <div className="flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-slate-400" />
                            <span>{res.author.name}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {res.fileType} · {res.fileSize}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                          {res.downloadCount}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setPreviewResource(res)}
                              className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg transition-colors"
                              title="Preview front page & details"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDownload(res)}
                              className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg transition-colors"
                              title="Download resource"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteConfirm({
                                  type: "resource",
                                  id: res.id,
                                  label: res.title,
                                })
                              }
                              className="p-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-lg transition-colors"
                              title="Delete resource"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : isLoading ? (
              <div className="space-y-3 animate-pulse">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800" />
                ))}
              </div>
            ) : (
              <div className="p-10 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
                <FileText className="w-9 h-9 text-slate-400 mx-auto" />
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  0 Published Resources Found
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                  Counters remain at 0 until Admin publishes verified resources or approves submissions from the review queue.
                </p>
                <button
                  onClick={() => resetUploadModal({ category: "Scheme of Work" })}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs rounded-xl inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Upload First Resource
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: MODERATION QUEUE */}
        {activeTab === "queue" && (
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Pending Submission Review Queue
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Resources submitted by Teachers remain hidden from the Teacher Library until approved here by Admin.
              </p>
            </div>

            {pendingResources.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                {pendingResources.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.subject}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.className ? `${item.className} (${item.term || "Term 1"})` : item.grade}</span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                        Submitted by {item.author.name} ({item.author.role}) on {item.createdAt}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => setPreviewResource(item)}
                        className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> Inspect
                      </button>
                      <button
                        onClick={() => {
                          onApproveResource(item.id);
                          showToast(`Approved and published "${item.title}".`);
                        }}
                        className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => {
                          onRejectResource(item.id);
                          showToast(`Rejected "${item.title}".`);
                        }}
                        className="px-3 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-10 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl space-y-2">
                <CheckCircle2 className="w-9 h-9 text-slate-400 mx-auto" />
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  0 Pending Submissions
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                  When teachers submit resources for review, they will appear here for Admin approval.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SERVICE MODELS OVERVIEW */}
        {activeTab === "models" && (
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Service Models Status
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                All {CATEGORIES.length} curriculum service models are waiting for and receiving Admin-published resources.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {CATEGORIES.map((cat) => {
                const count = publishedResources.filter((r) => r.category === cat.id).length;
                return (
                  <div
                    key={cat.id}
                    className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                          {count} {count === 1 ? "Item" : "Items"}
                        </span>
                        <span>{count > 0 ? "Active" : "Waiting for uploads"}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {cat.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {cat.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-700/80">
                      <button
                        onClick={() => resetUploadModal({ category: cat.id })}
                        className="flex-1 py-2 px-3 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" /> Upload to Model
                      </button>
                      <button
                        onClick={() => {
                          setSelectedCategory(cat.id);
                          setActiveTab("directory");
                        }}
                        className="py-2 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        View
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 5: JOURNAL ARTICLES PUBLISHER */}
        {activeTab === "overview" && (
          <AdminOverviewPanel
            authToken={authToken}
            onPreviewResource={(res) => setPreviewResource(res)}
            showToast={showToast}
            onUnreadCountChange={setUnreadInquiriesCount}
          />
        )}

        {activeTab === "journal" && (
          <AdminJournalPanel
            posts={journalPosts}
            authToken={authToken}
            onCreatePost={onCreateJournalPost}
            onUpdatePost={onUpdateJournalPost}
            onRequestDeletePost={(post) =>
              setDeleteConfirm({
                type: "journal",
                id: post.id,
                label: post.title,
              })
            }
            onPreviewPost={(post) => setPreviewJournalPost(post)}
            onNotify={showToast}
          />
        )}

        {activeTab === "lesson-studio" && (
          <AdminLessonNoteStudio
            authToken={authToken}
            classes={classes}
            resources={resources}
            onUploadResource={onUploadResource}
            onAddSubjectToClass={onAddSubjectToClass}
            showToast={showToast}
          />
        )}
      </div>

      {/* Admin Upload Verified Resource Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl relative space-y-5 max-h-[92vh] overflow-y-auto"
            >
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="absolute top-5 right-5 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-1">
                <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">
                  Admin Control
                </span>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  Upload Verified Resource
                </h3>
              </div>

              <form onSubmit={handleAddSubmit} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      Target Service Model
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as ResourceCategory)}
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium text-slate-900 dark:text-white"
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
                      Assign Class
                    </label>
                    <select
                      value={targetClassId}
                      onChange={(e) => handleClassSelectionInModal(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium text-slate-900 dark:text-white"
                    >
                      <option value="">General / All Classes</option>
                      {classes.map((cls) => (
                        <option key={cls.id} value={cls.id}>
                          {cls.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">
                      Academic Term
                    </label>
                    <select
                      value={targetTerm}
                      onChange={(e) => setTargetTerm(e.target.value as AcademicTerm)}
                      disabled={!targetClassId}
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium text-slate-900 dark:text-white disabled:opacity-50"
                    >
                      {TERMS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">
                    File Attachment
                  </label>
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const file = e.dataTransfer.files?.[0] || null;
                      if (file) handleSelectedFile(file);
                    }}
                    className="border border-dashed border-slate-300 dark:border-slate-700 hover:border-purple-500 rounded-xl p-4 text-center bg-slate-50 dark:bg-slate-800/40 relative cursor-pointer"
                  >
                    <input
                      type="file"
                      onChange={handleFileChange}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    <FileUp className="w-5 h-5 text-purple-600 mx-auto mb-1" />
                    <p className="font-semibold text-slate-700 dark:text-slate-200">
                      Click to select a file or drag and drop
                    </p>
                    <p className="text-[11px] text-slate-400">PDF, DOCX, PPTX, ZIP, MP4</p>
                  </div>

                  {selectedFile && (
                    <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800">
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
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 font-semibold text-[11px] border border-slate-200 dark:border-slate-700 hover:bg-rose-50 shrink-0 flex items-center gap-1"
                      >
                        <X className="w-3 h-3" /> Clear
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">
                    Resource Title
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Grade 8 Integrated Science Scheme of Work"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <label className="font-semibold text-slate-700 dark:text-slate-300">
                        Subject
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setIsCreatingNewSubject((prev) => !prev);
                          setUploadError(null);
                        }}
                        id="admin-modal-toggle-new-subject"
                        className="text-[11px] font-semibold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1"
                      >
                        {isCreatingNewSubject ? (
                          <span>Choose from list</span>
                        ) : (
                          <>
                            <Plus className="w-3 h-3" />
                            <span>Create Subject</span>
                          </>
                        )}
                      </button>
                    </div>

                    {isCreatingNewSubject ? (
                      <div className="space-y-1">
                        <input
                          type="text"
                          required
                          autoFocus
                          value={newSubjectName}
                          onChange={(e) => setNewSubjectName(e.target.value)}
                          placeholder="e.g. Robotics, French, Civic Ed"
                          id="admin-modal-new-subject-input"
                          className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-purple-400 dark:border-purple-600 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                        {modalClass && (
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            Will also be added to {modalClass.name} automatically.
                          </p>
                        )}
                      </div>
                    ) : (
                      <select
                        value={subject}
                        onChange={(e) => {
                          if (e.target.value === "__create_new__") {
                            setIsCreatingNewSubject(true);
                            setNewSubjectName("");
                          } else {
                            setSubject(e.target.value);
                          }
                        }}
                        className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                      >
                        {modalSubjectOptions.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                        <option value="__create_new__">+ Create New Subject...</option>
                      </select>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">Grade Level</label>
                    <select
                      value={grade}
                      onChange={(e) => setGrade(e.target.value as GradeLevel)}
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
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
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Publisher Label</label>
                  <input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Description</label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Overview of topics and classroom usage..."
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>

                {/* Front Page Configuration */}
                <FrontPageEditor
                  title={title}
                  category={category}
                  subject={activeModalSubject}
                  grade={grade}
                  className={modalClass?.name}
                  term={modalClass ? targetTerm : undefined}
                  authorName={authorName}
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
                  disabled={isSubmitting}
                  className="w-full py-3 bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white font-semibold text-xs rounded-xl transition-colors"
                >
                  {isSubmitting ? "Uploading & Publishing..." : "Publish Verified Resource"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm deletion"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {deleteConfirm.type === "class"
                  ? "Remove Class?"
                  : deleteConfirm.type === "journal"
                  ? "Delete Journal Article?"
                  : "Delete Published Resource?"}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Are you sure you want to delete{" "}
                <strong className="text-slate-800 dark:text-slate-200">
                  &ldquo;{deleteConfirm.label}&rdquo;
                </strong>
                ? This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (deleteConfirm.type === "class") {
                    onDeleteClass(deleteConfirm.id);
                    showToast(`Removed class "${deleteConfirm.label}".`);
                  } else if (deleteConfirm.type === "journal") {
                    onDeleteJournalPost(deleteConfirm.id);
                    showToast(`Deleted journal article "${deleteConfirm.label}".`);
                  } else {
                    onDeleteResource(deleteConfirm.id);
                    showToast(`Removed "${deleteConfirm.label}".`);
                  }
                  setDeleteConfirm(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <ResourcePreviewModal
        resource={previewResource}
        onClose={() => setPreviewResource(null)}
        onDownload={(res) => handleDownload(res)}
        onResourceUpdated={(updated) => {
          setPreviewResource(updated);
          onResourceUpdated?.(updated);
        }}
      />

      <JournalArticleModal
        post={previewJournalPost}
        onClose={() => setPreviewJournalPost(null)}
      />
    </div>
  );
};
