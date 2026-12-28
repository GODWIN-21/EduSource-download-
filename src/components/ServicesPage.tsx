import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { CATEGORIES } from "../data/categories";
import { SUBJECTS } from "../data/subjects";
import { useAuth } from "../context/AuthContext";
import {
  AdminClassItem,
  ResourceCategory,
  ResourceItem,
  GradeLevel,
  FrontPageAccent,
} from "../types";
import { FrontPageEditor, ResourceFrontPage, resourceToFrontPageProps } from "./ResourceFrontPage";
import { ResourcePreviewModal } from "./ResourcePreviewModal";
import {
  detectFileType,
  getInitialAvatarDataUrl,
  getResourceCoverDataUrl,
  isAdminPublishedResource,
  triggerResourceDownload,
  uploadFileToSupabaseBucket,
} from "../utils/resourceFile";
import {
  Calendar,
  BookOpen,
  CheckCircle2,
  FileText,
  Video,
  Layers,
  FileSpreadsheet,
  FlaskConical,
  Laptop,
  Sparkles,
  UploadCloud,
  FileUp,
  Download,
  Eye,
  Trash2,
  Search,
  X,
  Check,
  Clock,
  Plus,
  User,
} from "lucide-react";

interface ServicesPageProps {
  resources: ResourceItem[];
  classes?: AdminClassItem[];
  initialCategory?: ResourceCategory | "All";
  isLoading?: boolean;
  onUploadResource: (newResource: ResourceItem) => Promise<{ ok: boolean; error?: string }> | void;
  onDeleteResource?: (id: string) => void;
  onDownloadResource?: (res: ResourceItem) => void;
  onResourceUpdated?: (updated: ResourceItem) => void;
}

export const ServicesPage: React.FC<ServicesPageProps> = ({
  resources,
  classes = [],
  initialCategory = "All",
  isLoading = false,
  onUploadResource,
  onDeleteResource,
  onDownloadResource,
  onResourceUpdated,
}) => {
  const { user, authToken, isAdminVerified, addDownload, openAuthModal } = useAuth();
  const [activeCategory, setActiveCategory] = useState<ResourceCategory | "All">(initialCategory);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    setActiveCategory(initialCategory);
  }, [initialCategory]);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadTargetCategory, setUploadTargetCategory] = useState<ResourceCategory>("Scheme of Work");

  // Form fields for resource upload
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subject, setSubject] = useState(SUBJECTS[0].name);
  const [isCreatingNewSubject, setIsCreatingNewSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [grade, setGrade] = useState<GradeLevel>("Grade 7-9 (Junior High)");
  const [authorName, setAuthorName] = useState(user?.name || "Classroom Teacher");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [frontPageSchool, setFrontPageSchool] = useState("");
  const [frontPageSubtitle, setFrontPageSubtitle] = useState("");
  const [frontPageAccent, setFrontPageAccent] = useState<FrontPageAccent>("blue");
  const [frontPageImageUrl, setFrontPageImageUrl] = useState("");
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Preview & Delete confirmation modal state
  const [previewResource, setPreviewResource] = useState<ResourceItem | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; label: string } | null>(null);

  const isAdmin = isAdminVerified;
  const publishedResources = resources.filter(isAdminPublishedResource);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case "Calendar":
        return <Calendar className="w-5 h-5" />;
      case "BookOpen":
        return <BookOpen className="w-5 h-5" />;
      case "CheckCircle2":
        return <CheckCircle2 className="w-5 h-5" />;
      case "FileText":
        return <FileText className="w-5 h-5" />;
      case "Video":
        return <Video className="w-5 h-5" />;
      case "Layers":
        return <Layers className="w-5 h-5" />;
      case "FileSpreadsheet":
        return <FileSpreadsheet className="w-5 h-5" />;
      case "FlaskConical":
        return <FlaskConical className="w-5 h-5" />;
      case "Laptop":
        return <Laptop className="w-5 h-5" />;
      case "Sparkles":
        return <Sparkles className="w-5 h-5" />;
      default:
        return <BookOpen className="w-5 h-5" />;
    }
  };

  const handleOpenUpload = (cat: ResourceCategory) => {
    setUploadTargetCategory(cat);
    setIsCreatingNewSubject(false);
    setNewSubjectName("");
    setTitle("");
    setDescription("");
    setSelectedFile(null);
    setFrontPageSchool("");
    setFrontPageSubtitle("");
    setFrontPageAccent("blue");
    setFrontPageImageUrl("");
    setUploadError(null);
    setAuthorName(user?.name || "Classroom Teacher");
    setIsUploadModalOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      if (!title) {
        const fileNameWithoutExt = e.target.files[0].name.replace(/\.[^/.]+$/, "");
        setTitle(fileNameWithoutExt);
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setUploadError(null);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFile(e.dataTransfer.files[0]);
      if (!title) {
        const fileNameWithoutExt = e.dataTransfer.files[0].name.replace(/\.[^/.]+$/, "");
        setTitle(fileNameWithoutExt);
      }
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isUploading) return;

    const resolvedSubject = (isAdmin && isCreatingNewSubject ? newSubjectName : subject).trim();
    if (!resolvedSubject) {
      setUploadError("Please select or enter a subject name.");
      return;
    }

    if (!authToken) {
      setUploadError("Please sign in to upload or submit curriculum resources.");
      return;
    }

    setUploadError(null);
    setIsUploading(true);
    const detectedType = detectFileType(selectedFile, uploadTargetCategory);

    let fileDataUrl: string | undefined;
    let storagePath: string | undefined;
    let fileName = selectedFile?.name;
    let fileSizeStr = selectedFile
      ? `${Math.max(0.1, selectedFile.size / (1024 * 1024)).toFixed(1)} MB`
      : "1.5 MB";

    if (selectedFile) {
      try {
        const uploaded = await uploadFileToSupabaseBucket(selectedFile, "resources", authToken);
        fileDataUrl = uploaded.url;
        storagePath = uploaded.path;
        fileName = uploaded.fileName;
        fileSizeStr = uploaded.fileSize;
      } catch (err: any) {
        setUploadError(err?.message || "Failed to upload file to Supabase Storage bucket.");
        setIsUploading(false);
        return;
      }
    }

    const resolvedAuthor = authorName.trim() || (isAdmin ? "System Admin" : "Classroom Teacher");

    const newResource: ResourceItem = {
      id: isAdmin ? `admin-res-${Date.now()}` : `teacher-sub-${Date.now()}`,
      title: title.trim(),
      description:
        description.trim() ||
        `Uploaded ${uploadTargetCategory} resource for ${resolvedSubject} (${grade}).`,
      subject: resolvedSubject,
      grade,
      category: uploadTargetCategory,
      fileType: detectedType,
      fileSize: fileSizeStr,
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
      status: isAdmin ? "published" : "pending",
      uploadedByRole: user?.role || "teacher",
      author: {
        name: resolvedAuthor,
        role: isAdmin ? "System Admin" : "Teacher",
        avatar: getInitialAvatarDataUrl(resolvedAuthor, isAdmin ? "#7C3AED" : "#000080"),
        verified: isAdmin,
      },
      thumbnail:
        frontPageImageUrl ||
        getResourceCoverDataUrl(uploadTargetCategory, resolvedSubject, title.trim(), "", "", frontPageAccent),
      tags: isAdmin
        ? [uploadTargetCategory, resolvedSubject, grade, "Official Admin"]
        : [uploadTargetCategory, resolvedSubject, grade, "Pending Admin Review"],
      createdAt: new Date().toISOString().split("T")[0],
    };

    const result = await onUploadResource(newResource);
    if (result && !result.ok) {
      setUploadError(result.error || "Could not save resource.");
      setIsUploading(false);
      return;
    }

    setIsUploading(false);
    setUploadSuccessMsg(
      isAdmin
        ? `Published resource to ${uploadTargetCategory}!`
        : `Submitted to Admin review queue for ${uploadTargetCategory}. Counters update once approved by Admin.`
    );
    setTimeout(() => {
      setUploadSuccessMsg("");
      setIsUploadModalOpen(false);
    }, 1800);
  };

  const handleDownload = (res: ResourceItem) => {
    void triggerResourceDownload(res, authToken);
    addDownload(res.id);
    if (onDownloadResource) onDownloadResource(res);
    showToast(`Downloaded "${res.title}".`);
  };

  const filteredResources = publishedResources.filter((res) => {
    const matchesCategory = activeCategory === "All" || res.category === activeCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      q === "" ||
      res.title.toLowerCase().includes(q) ||
      res.subject.toLowerCase().includes(q) ||
      (res.className || "").toLowerCase().includes(q) ||
      res.description.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="py-12 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xl text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Services Page Header */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#000080] dark:text-sky-400">
              <Sparkles className="w-4 h-4" />
              <span>Service Models & Resource Intake</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Curriculum Service Models
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
              All {CATEGORIES.length} service models are initialized and waiting to receive Admin-verified uploaded resources. Select any model below to inspect received items.
            </p>
          </div>
        </div>

        {/* 6 Service Models Grid (3x2) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CATEGORIES.map((cat) => {
            const countForCat = publishedResources.filter((r) => r.category === cat.id).length;
            const isSelected = activeCategory === cat.id;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                id={`model-tab-${cat.id.toLowerCase().replace(/\s+/g, "-")}`}
                className={`p-4 rounded-2xl border text-left transition-colors flex flex-col justify-between gap-3 ${
                  isSelected
                    ? "bg-[#000080] text-white border-[#000080]"
                    : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-[#000080]/50 dark:hover:border-slate-700"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`p-2 rounded-xl ${
                      isSelected
                        ? "bg-white/15 text-white"
                        : "bg-[#ECECFF] dark:bg-slate-800 text-[#000080] dark:text-sky-400"
                    }`}
                  >
                    {getIcon(cat.iconName)}
                  </span>
                  <span
                    className={`text-xs font-mono tabular-nums font-semibold ${
                      isSelected ? "text-sky-200" : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {countForCat} {countForCat === 1 ? "Item" : "Items"}
                  </span>
                </div>

                <div>
                  <h4 className="text-sm font-bold leading-tight">{cat.title}</h4>
                  <p
                    className={`text-xs mt-1 line-clamp-1 ${
                      isSelected ? "text-sky-100" : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {countForCat > 0 ? "Receiving uploads" : "Waiting for uploads"}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Model Filter Bar & Search */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            <button
              type="button"
              onClick={() => setActiveCategory("All")}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                activeCategory === "All"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              All Models ({publishedResources.length})
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                  activeCategory === cat.id
                    ? "bg-[#000080] text-white"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {cat.title} ({publishedResources.filter((r) => r.category === cat.id).length})
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search in models..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#000080]"
            />
          </div>
        </div>

        {/* Active Model Header & Upload Trigger */}
        {activeCategory !== "All" && (
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#000080] text-white flex items-center justify-center shrink-0">
                {getIcon(CATEGORIES.find((c) => c.id === activeCategory)?.iconName || "BookOpen")}
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {activeCategory}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {CATEGORIES.find((c) => c.id === activeCategory)?.description}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleOpenUpload(activeCategory)}
              id={`upload-btn-${activeCategory.toLowerCase().replace(/\s+/g, "-")}`}
              className="px-4 py-2.5 bg-[#000080] hover:bg-[#000066] text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-1.5 shrink-0 whitespace-nowrap"
            >
              <UploadCloud className="w-4 h-4" />
              <span>{isAdmin ? `Upload to ${activeCategory}` : `Submit to ${activeCategory}`}</span>
            </button>
          </div>
        )}

        {/* Resources Grid, Loading Skeletons, or Waiting State */}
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
            {filteredResources.map((res) => (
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
                    <span className="text-[11px] truncate max-w-[110px]">{res.author.name}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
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
                    {isAdmin && onDeleteResource && (
                      <button
                        type="button"
                        onClick={() => setDeleteConfirm({ id: res.id, label: res.title })}
                        title="Delete uploaded resource"
                        className="p-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center max-w-2xl mx-auto space-y-5">
            <Clock className="w-10 h-10 text-slate-400 mx-auto" />

            <div className="space-y-1.5">
              <div className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                0 Published Items · Waiting for Admin Uploads
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                No resources published for {activeCategory === "All" ? "any service model" : activeCategory} yet
              </h3>
              <p className="text-slate-500 dark:text-slate-400 text-xs max-w-md mx-auto leading-relaxed">
                This model is initialized and ready to receive curriculum materials. Counters stay at 0 until Admin uploads or approves a resource.
              </p>
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => handleOpenUpload(activeCategory === "All" ? "Scheme of Work" : activeCategory)}
              className="p-5 bg-slate-50 dark:bg-slate-800/50 hover:bg-[#F2F2FF] dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer transition-colors flex flex-col items-center justify-center gap-1.5"
            >
              <FileUp className="w-6 h-6 text-[#000080] dark:text-sky-400" />
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {isAdmin ? "Upload" : "Submit"} a resource to{" "}
                <span className="text-[#000080] dark:text-sky-400">
                  {activeCategory === "All" ? "Scheme of Work" : activeCategory}
                </span>
              </p>
              <p className="text-[11px] text-slate-400">Supports PDF, DOCX, PPTX, ZIP, MP4</p>
            </div>

            <button
              type="button"
              onClick={() => handleOpenUpload(activeCategory === "All" ? "Scheme of Work" : activeCategory)}
              id="waiting-upload-btn"
              className="px-5 py-2.5 bg-[#000080] hover:bg-[#000066] text-white font-semibold text-xs rounded-xl transition-colors inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> {isAdmin ? "Upload Resource" : "Submit for Admin Review"}
            </button>
          </div>
        )}
      </div>

      {/* Upload / Submit Modal */}
      <AnimatePresence>
        {isUploadModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-xl w-full p-6 sm:p-8 shadow-2xl relative space-y-5 max-h-[90vh] overflow-y-auto"
            >
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(false)}
                className="absolute top-5 right-5 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-1">
                <span className="text-xs font-semibold text-[#000080] dark:text-sky-400">
                  {isAdmin ? "Admin Direct Publish" : "Resource Intake Submission"}
                </span>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  {isAdmin ? "Upload Resource to Service Model" : "Submit Resource for Admin Review"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isAdmin
                    ? "Published items immediately update model counters and appear in the Teacher Library."
                    : "Your submission will enter the Admin Moderation Queue before becoming visible."}
                </p>
              </div>

              {uploadSuccessMsg ? (
                <div className="p-5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 rounded-xl flex items-center gap-3 text-xs font-semibold">
                  <Check className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>{uploadSuccessMsg}</span>
                </div>
              ) : (
                <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handleDrop}
                    className="border border-dashed border-slate-300 dark:border-slate-700 hover:border-[#000080] rounded-xl p-5 text-center cursor-pointer bg-slate-50 dark:bg-slate-800/40 relative"
                  >
                    <input
                      type="file"
                      onChange={handleFileChange}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    <UploadCloud className="w-6 h-6 text-[#000080] dark:text-sky-400 mx-auto mb-1.5" />
                    <p className="font-semibold text-slate-700 dark:text-slate-200">
                      Click to select a file or drag and drop
                    </p>
                    <p className="text-[11px] text-slate-400">PDF, DOCX, PPTX, ZIP, MP4</p>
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
                      Target Service Model
                    </label>
                    <select
                      value={uploadTargetCategory}
                      onChange={(e) => setUploadTargetCategory(e.target.value as ResourceCategory)}
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium text-slate-800 dark:text-slate-100"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.title}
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
                      placeholder="e.g. Grade 7 Mathematics Scheme of Work"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <label className="font-semibold text-slate-700 dark:text-slate-300">Subject</label>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsCreatingNewSubject((prev) => !prev);
                              setUploadError(null);
                            }}
                            className="text-[11px] font-semibold text-[#000080] dark:text-sky-400 hover:underline flex items-center gap-1"
                          >
                            {isCreatingNewSubject ? "Choose from list" : "+ Create Subject"}
                          </button>
                        )}
                      </div>

                      {isAdmin && isCreatingNewSubject ? (
                        <input
                          type="text"
                          required
                          autoFocus
                          value={newSubjectName}
                          onChange={(e) => setNewSubjectName(e.target.value)}
                          placeholder="e.g. Robotics, French, Coding"
                          className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-[#000080] dark:border-sky-500 rounded-xl text-slate-800 dark:text-slate-100"
                        />
                      ) : (
                        <select
                          value={subject}
                          onChange={(e) => {
                            if (isAdmin && e.target.value === "__create_new__") {
                              setIsCreatingNewSubject(true);
                              setNewSubjectName("");
                            } else {
                              setSubject(e.target.value);
                            }
                          }}
                          className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100"
                        >
                          {Array.from(
                            new Set([
                              ...SUBJECTS.map((s) => s.name),
                              ...classes.flatMap((c) => c.subjects).filter(Boolean),
                              ...publishedResources.map((r) => r.subject).filter(Boolean),
                            ])
                          ).map((subjName) => (
                            <option key={subjName} value={subjName}>
                              {subjName}
                            </option>
                          ))}
                          {isAdmin && <option value="__create_new__">+ Create New Subject...</option>}
                        </select>
                      )}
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
                    <label className="font-semibold text-slate-700 dark:text-slate-300">Author Name</label>
                    <input
                      type="text"
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-300">Description</label>
                    <textarea
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Brief overview of learning objectives and topics..."
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100"
                    />
                  </div>

                  <FrontPageEditor
                    title={title}
                    category={uploadTargetCategory}
                    subject={(isAdmin && isCreatingNewSubject ? newSubjectName.trim() : subject) || subject}
                    grade={grade}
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
                    <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-xl text-rose-700 dark:text-rose-300 text-xs font-medium flex items-center justify-between gap-2">
                      <span>{uploadError}</span>
                      {!authToken && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsUploadModalOpen(false);
                            openAuthModal();
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#000080] text-white font-semibold shrink-0"
                        >
                          Sign In
                        </button>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isUploading}
                    className="w-full py-3 bg-[#000080] hover:bg-[#000066] disabled:opacity-60 text-white font-semibold text-xs rounded-xl transition-colors"
                  >
                    {isUploading
                      ? "Uploading..."
                      : isAdmin
                      ? "Publish Resource Now"
                      : "Submit to Admin Queue"}
                  </button>
                </form>
              )}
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
                Delete Published Resource?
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
                  if (onDeleteResource) {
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
    </div>
  );
};
