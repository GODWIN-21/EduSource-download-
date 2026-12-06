import React, { useState } from "react";
import { ResourceItem } from "../types";
import { useAuth } from "../context/AuthContext";
import { ResourceFrontPage, resourceToFrontPageProps } from "./ResourceFrontPage";
import {
  X,
  Star,
  Download,
  CheckCircle2,
  Bookmark,
  FileText,
  Share2,
  Calendar,
  Layers,
  Sparkles,
  User,
  ThumbsUp,
} from "lucide-react";

interface ResourcePreviewModalProps {
  resource: ResourceItem | null;
  onClose: () => void;
  onDownload: (resource: ResourceItem) => void;
}

export const ResourcePreviewModal: React.FC<ResourcePreviewModalProps> = ({
  resource,
  onClose,
  onDownload,
}) => {
  const { favorites, toggleFavorite } = useAuth();
  const [activeTab, setActiveTab] = useState<"overview" | "preview" | "reviews">("overview");

  if (!resource) return null;

  const isFav = favorites.includes(resource.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col">
        
        {/* Top Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-sky-300">
              {resource.category}
            </span>
            <span className="text-xs text-slate-500 font-medium">
              {resource.className ? `${resource.className} (${resource.term || "Term 1"}) • ` : ""}
              {resource.subject} • {resource.grade}
            </span>
          </div>

          <button
            onClick={onClose}
            id="modal-close-btn"
            className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          <ResourceFrontPage {...resourceToFrontPageProps(resource)} />

          {/* Title & Author Header */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-8 space-y-3">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white leading-tight">
                {resource.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {resource.description}
              </p>

              {/* Tags */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {resource.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-semibold"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Right Meta Card */}
            <div className="md:col-span-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 space-y-3">
              <div className="flex items-center gap-3 pb-3 border-b border-slate-200 dark:border-slate-700">
                <img
                  src={resource.author.avatar}
                  alt={resource.author.name}
                  className="w-10 h-10 rounded-full object-cover ring-2 ring-blue-500/30"
                />
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1">
                    {resource.author.name}
                    {resource.author.verified && <CheckCircle2 className="w-4 h-4 text-sky-500 fill-sky-500 text-white" />}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{resource.author.role}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">File Format</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{resource.fileType} ({resource.fileSize})</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Page Count</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{resource.pageCount} Pages</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Curriculum</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 truncate block">{resource.curriculum}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Downloads</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{resource.downloadCount.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="border-b border-slate-200 dark:border-slate-800 flex items-center gap-6 text-sm font-bold">
            <button
              onClick={() => setActiveTab("overview")}
              className={`pb-3 border-b-2 transition-colors ${
                activeTab === "overview"
                  ? "border-blue-600 text-blue-600 dark:text-sky-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              Document Outline
            </button>
            <button
              onClick={() => setActiveTab("preview")}
              className={`pb-3 border-b-2 transition-colors ${
                activeTab === "preview"
                  ? "border-blue-600 text-blue-600 dark:text-sky-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              Sample Page Preview ({resource.previewPages?.length || 4})
            </button>
            <button
              onClick={() => setActiveTab("reviews")}
              className={`pb-3 border-b-2 transition-colors ${
                activeTab === "reviews"
                  ? "border-blue-600 text-blue-600 dark:text-sky-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              Teacher Reviews ({resource.ratingCount})
            </button>
          </div>

          {/* Tab Content */}
          {activeTab === "overview" && (
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Module Breakdown & Learning Objectives
              </h4>
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2 text-sm text-slate-700 dark:text-slate-300">
                <p>✔ Aligned to standard learning outcomes and syllabus objectives.</p>
                <p>✔ Includes teacher answer keys, student rubrics, and step-by-step procedures.</p>
                <p>✔ Fully editable format compatible with Microsoft Word, Google Docs, and PDF readers.</p>
                <p>✔ Verified for classroom deployment by EduSource Quality Assurance Board.</p>
              </div>
            </div>
          )}

          {activeTab === "preview" && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">Sample Page Thumbnails & Content Structure:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(resource.previewPages || [
                  "Section 1: Unit Objectives & Warm-up Activities",
                  "Section 2: Step-by-Step Guided Direct Instruction",
                  "Section 3: Independent Practice & Worksheets",
                  "Section 4: Answer Key & Marking Scheme",
                ]).map((page, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-col justify-between h-36 relative overflow-hidden"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-slate-400">
                      <span>PAGE 0{idx + 1}</span>
                      <FileText className="w-4 h-4 text-blue-500" />
                    </div>
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{page}</p>
                    <span className="text-[10px] text-emerald-600 font-semibold">Verified Watermark Preview</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "reviews" && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300">
                <Star className="w-8 h-8 fill-amber-500 text-amber-500 shrink-0" />
                <div>
                  <p className="text-lg font-bold">{resource.rating} out of 5 Stars</p>
                  <p className="text-xs">
                    {resource.ratingCount > 0
                      ? `Based on ${resource.ratingCount} educator ${resource.ratingCount === 1 ? "evaluation" : "evaluations"}.`
                      : "No teacher reviews submitted yet."}
                  </p>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Modal Bottom Actions */}
        <div className="p-6 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => toggleFavorite(resource.id)}
              id="modal-favorite-toggle-btn"
              className={`px-4 py-2.5 rounded-xl border font-bold text-xs flex items-center gap-2 transition-colors ${
                isFav
                  ? "bg-amber-500 text-white border-amber-500"
                  : "bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-600 hover:bg-slate-100"
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isFav ? "fill-white" : ""}`} />
              <span>{isFav ? "Saved in Favorites" : "Save to Favorites"}</span>
            </button>
          </div>

          <button
            onClick={() => {
              onDownload(resource);
              onClose();
            }}
            id="modal-primary-download-btn"
            className="w-full sm:w-auto px-8 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-xl shadow-blue-500/20 transition-all flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" /> Download {resource.fileType} Document ({resource.fileSize})
          </button>
        </div>

      </div>
    </div>
  );
};
