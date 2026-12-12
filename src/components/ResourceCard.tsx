import React from "react";
import { motion } from "motion/react";
import { ResourceItem } from "../types";
import { useAuth } from "../context/AuthContext";
import { ResourceFrontPage, resourceToFrontPageProps } from "./ResourceFrontPage";
import {
  Star,
  Download,
  Eye,
  Bookmark,
  Check,
  FileText,
  Lock,
  Sparkles,
} from "lucide-react";

interface ResourceCardProps {
  resource: ResourceItem;
  onPreview: (resource: ResourceItem) => void;
  onDownload: (resource: ResourceItem) => void;
}

export const ResourceCard: React.FC<ResourceCardProps> = ({
  resource,
  onPreview,
  onDownload,
}) => {
  const { favorites, toggleFavorite } = useAuth();
  const isFavorite = favorites.includes(resource.id);

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25 }}
      className="bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-sm hover:shadow-md border border-slate-100 dark:border-slate-800 group flex flex-col justify-between transition-all duration-300"
    >
      <div>
        {/* Front Page Cover Header */}
        <div className="mb-3">
          <ResourceFrontPage {...resourceToFrontPageProps(resource)} compact />
        </div>

        {/* Body Content */}
        <div className="space-y-1.5 mb-3">
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#000080] dark:text-sky-400">
            <span className="truncate">{resource.subject}</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-slate-500 dark:text-slate-400 font-mono text-[10px]">
                {resource.fileType}
              </span>
              <span className="text-slate-400 dark:text-slate-500 font-normal">
                {resource.className ? `${resource.className} · ${resource.term || "Term 1"}` : resource.grade}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFavorite(resource.id);
                }}
                id={`bookmark-btn-${resource.id}`}
                className={`p-1 rounded-md transition-colors ${
                  isFavorite
                    ? "text-amber-500 bg-amber-50 dark:bg-amber-950/50"
                    : "text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                }`}
                title={isFavorite ? "Remove from saved" : "Save for later"}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isFavorite ? "fill-current" : ""}`} />
              </button>
            </div>
          </div>

          <h3 className="text-base font-bold text-slate-800 dark:text-white line-clamp-1 group-hover:text-[#000080] dark:group-hover:text-sky-400 transition-colors">
            {resource.title}
          </h3>

          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
            {resource.description}
          </p>
        </div>
      </div>

      {/* Card Footer Action Bar */}
      <div className="pt-3 border-t border-slate-50 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
          <span className="text-xs font-bold font-mono tabular-nums text-slate-800 dark:text-slate-200">
            {resource.rating.toFixed(1)}
          </span>
          <span className="text-[10px] font-mono tabular-nums text-slate-400">
            ({resource.ratingCount > 999 ? `${(resource.ratingCount / 1000).toFixed(1)}k` : resource.ratingCount})
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onPreview(resource)}
            id={`preview-btn-${resource.id}`}
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-semibold transition-colors flex items-center gap-1"
          >
            <Eye className="w-3 h-3" /> Preview
          </button>
          <button
            onClick={() => onDownload(resource)}
            id={`download-btn-${resource.id}`}
            className="px-3 py-1.5 bg-[#000080] hover:bg-[#000066] text-white text-[11px] font-bold rounded-lg transition-colors flex items-center gap-1"
          >
            <Download className="w-3 h-3" /> Download
          </button>
        </div>
      </div>
    </motion.div>
  );
};
