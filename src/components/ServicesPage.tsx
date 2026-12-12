import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { CATEGORIES } from "../data/categories";
import { SUBJECTS } from "../data/subjects";
import { useAuth } from "../context/AuthContext";
import { ResourceCategory, ResourceItem, GradeLevel, CurriculumType, FrontPageAccent } from "../types";
import { FrontPageEditor, ResourceFrontPage, resourceToFrontPageProps } from "./ResourceFrontPage";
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
  onUploadResource: (newResource: ResourceItem) => Promise<{ ok: boolean; error?: string }> | void;
  onDeleteResource?: (id: string) => void;
  onDownloadResource?: (res: ResourceItem) => void;
}

export const ServicesPage: React.FC<ServicesPageProps> = ({
  resources,
  onUploadResource,
  onDeleteResource,
  onDownloadResource,
}) => {
  const { user, authToken, isAdminVerified, addDownload, openAuthModal } = useAuth();
  const [activeCategory, setActiveCategory] = useState<ResourceCategory | "All">("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadTargetCategory, setUploadTargetCategory] = useState<ResourceCategory>("Scheme of Work");

  // Form fields for resource upload
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subject, setSubject] = useState(SUBJECTS[0].name);
  const [grade, setGrade] = useState<GradeLevel>("Grade 7-9 (Junior High)");
  const [curriculum, setCurriculum] = useState<CurriculumType>("National Curriculum (GES/WAEC)");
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

  // Preview Modal state
  const [previewResource, setPreviewResource] = useState<ResourceItem | null>(null);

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
        `Uploaded ${uploadTargetCategory} resource for ${subject} (${grade}).`,
      subject,
      grade,
      curriculum,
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
        getResourceCoverDataUrl(uploadTargetCategory, subject, title.trim(), "", "", frontPageAccent),
      tags: isAdmin
        ? [uploadTargetCategory, subject, grade, "Official Admin"]
        : [uploadTargetCategory, subject, grade, "Pending Admin Review"],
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
            <div className="flex items-center gap-2 text-xs font-semibold text-[#2563EB] dark:text-sky-400">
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
                onClick={() => setActiveCategory(cat.id)}
                id={`model-tab-${cat.id.toLowerCase().replace(/\s+/g, "-")}`}
                className={`p-4 rounded-2xl border text-left transition-colors flex flex-col justify-between gap-3 ${
                  isSelected
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-slate-700"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`p-2 rounded-xl ${
                      isSelected
                        ? "bg-white/15 text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {getIcon(cat.iconName)}
                  </span>
                  <span
                    className={`text-xs font-mono tabular-nums font-semibold ${
                      isSelected ? "text-blue-100" : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {countForCat} {countForCat === 1 ? "Item" : "Items"}
                  </span>
                </div>

                <div>
                  <h4 className="text-sm font-bold leading-tight">{cat.title}</h4>
                  <p
                    className={`text-xs mt-1 line-clamp-1 ${
                      isSelected ? "text-blue-100" : "text-slate-500 dark:text-slate-400"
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
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                  activeCategory === cat.id
                    ? "bg-[#2563EB] text-white"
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
              className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Active Model Header & Upload Trigger */}
        {activeCategory !== "All" && (
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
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
              onClick={() => handleOpenUpload(activeCategory)}
              id={`upload-btn-${activeCategory.toLowerCase().replace(/\s+/g, "-")}`}
              className="px-4 py-2.5 bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-1.5 shrink-0 whitespace-nowrap"
            >
              <UploadCloud className="w-4 h-4" />
              <span>{isAdmin ? `Upload to ${activeCategory}` : `Submit to ${activeCategory}`}</span>
            </button>
          </div>
        )}

        {/* Resources Grid or Waiting State */}
        {filteredResources.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredResources.map((res) => (
              <div
                key={res.id}
                className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <ResourceFrontPage {...resourceToFrontPageProps(res)} compact />

                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-[#2563EB] dark:text-sky-400">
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
                      onClick={() => setPreviewResource(res)}
                      className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" /> Preview
                    </button>
                    <button
                      onClick={() => handleDownload(res)}
                      className="px-2.5 py-1.5 bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    {isAdmin && onDeleteResource && (
                      <button
                        onClick={() => {
                          onDeleteResource(res.id);
                          showToast(`Removed "${res.title}".`);
                        }}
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
              className="p-5 bg-slate-50 dark:bg-slate-800/50 hover:bg-blue-50/50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer transition-colors flex flex-col items-center justify-center gap-1.5"
            >
              <FileUp className="w-6 h-6 text-blue-600" />
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {isAdmin ? "Upload" : "Submit"} a resource to{" "}
                <span className="text-[#2563EB] dark:text-sky-400">
                  {activeCategory === "All" ? "Scheme of Work" : activeCategory}
                </span>
              </p>
              <p className="text-[11px] text-slate-400">Supports PDF, DOCX, PPTX, ZIP, MP4</p>
            </div>

            <button
              onClick={() => handleOpenUpload(activeCategory === "All" ? "Scheme of Work" : activeCategory)}
              id="waiting-upload-btn"
              className="px-5 py-2.5 bg-[#2563EB] hover:bg-blue-700 text-white font-semibold text-xs rounded-xl transition-colors inline-flex items-center gap-1.5"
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
                onClick={() => setIsUploadModalOpen(false)}
                className="absolute top-5 right-5 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-1">
                <span className="text-xs font-semibold text-[#2563EB] dark:text-sky-400">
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
                    className="border border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 rounded-xl p-5 text-center cursor-pointer bg-slate-50 dark:bg-slate-800/40 relative"
                  >
                    <input
                      type="file"
                      onChange={handleFileChange}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    <UploadCloud className="w-6 h-6 text-blue-600 mx-auto mb-1.5" />
                    {selectedFile ? (
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-100">
                          {selectedFile.name}
                        </p>
                        <p className="text-[11px] text-slate-400 font-mono">
                          {Math.max(0.1, selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                        </p>
                      </div>
                    ) : (
                      <div>
                        <p className="font-semibold text-slate-700 dark:text-slate-200">
                          Click to select a file or drag and drop
                        </p>
                        <p className="text-[11px] text-slate-400">PDF, DOCX, PPTX, ZIP, MP4</p>
                      </div>
                    )}
                  </div>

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

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700 dark:text-slate-300">Curriculum</label>
                      <select
                        value={curriculum}
                        onChange={(e) => setCurriculum(e.target.value as CurriculumType)}
                        className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100"
                      >
                        <option value="National Curriculum (GES/WAEC)">National Curriculum (GES/WAEC)</option>
                        <option value="Cambridge International">Cambridge International</option>
                        <option value="US Common Core">US Common Core</option>
                        <option value="IB (International Baccalaureate)">IB (International Baccalaureate)</option>
                        <option value="Australian Curriculum">Australian Curriculum</option>
                      </select>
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
                    subject={subject}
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
                    className="w-full py-3 bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 text-white font-semibold text-xs rounded-xl transition-colors"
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

      {/* Preview Modal */}
      <AnimatePresence>
        {previewResource && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
              <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative space-y-5 max-h-[90vh] overflow-y-auto"
            >
              <button
                onClick={() => setPreviewResource(null)}
                className="absolute top-5 right-5 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 z-10"
              >
                <X className="w-5 h-5" />
              </button>

              <ResourceFrontPage {...resourceToFrontPageProps(previewResource)} />

              <div className="space-y-2.5">
                <span className="text-xs font-semibold text-[#2563EB] dark:text-sky-400">
                  {previewResource.category}
                </span>

                <h3 className="text-xl font-bold text-slate-900 dark:text-white leading-tight">
                  {previewResource.title}
                </h3>

                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  {previewResource.className && (
                    <>
                      <span>{previewResource.className} ({previewResource.term || "Term 1"})</span>
                      <span aria-hidden="true">·</span>
                    </>
                  )}
                  <span>{previewResource.subject}</span>
                  <span aria-hidden="true">·</span>
                  <span>{previewResource.grade}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">
                    {previewResource.fileType} ({previewResource.fileSize})
                  </span>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1.5">
                  <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">Overview</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {previewResource.description}
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Published by {previewResource.author.name}</span>
                  <span className="font-mono">{previewResource.createdAt}</span>
                </div>
              </div>

              <button
                onClick={() => handleDownload(previewResource)}
                className="w-full py-3 bg-[#2563EB] hover:bg-blue-700 text-white font-semibold text-xs rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" /> Download Attached File
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
