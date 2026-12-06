import React, { useState } from "react";
import { ResourceItem, FilterState } from "../types";
import { ResourceCard } from "./ResourceCard";
import { ResourcePreviewModal } from "./ResourcePreviewModal";
import { useAuth } from "../context/AuthContext";
import {
  Sparkles,
  ArrowUpDown,
  CheckCircle2,
  Download,
  AlertCircle,
} from "lucide-react";

import { triggerResourceDownload } from "../utils/resourceFile";

interface FeaturedResourcesProps {
  resources: ResourceItem[];
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  onDownloadResource?: (res: ResourceItem) => void;
}

export const FeaturedResources: React.FC<FeaturedResourcesProps> = ({
  resources,
  filters,
  setFilters,
  onDownloadResource,
}) => {
  const { addDownload } = useAuth();
  const [selectedPreviewResource, setSelectedPreviewResource] = useState<ResourceItem | null>(null);
  const [downloadSuccessToast, setDownloadSuccessToast] = useState<string | null>(null);

  // Filter resources based on current filter state
  const filtered = resources.filter((res) => {
    // Search query
    if (filters.searchQuery) {
      const q = filters.searchQuery.toLowerCase();
      const matchTitle = res.title.toLowerCase().includes(q);
      const matchSubj = res.subject.toLowerCase().includes(q);
      const matchCat = res.category.toLowerCase().includes(q);
      const matchTag = res.tags.some((t) => t.toLowerCase().includes(q));
      if (!matchTitle && !matchSubj && !matchCat && !matchTag) return false;
    }

    // Subject
    if (filters.subject !== "All Subjects" && res.subject !== filters.subject) {
      return false;
    }

    // Grade
    if (filters.grade !== "All Grades" && res.grade !== filters.grade) {
      return false;
    }

    // Curriculum
    if (filters.curriculum !== "All Curriculums" && res.curriculum !== filters.curriculum) {
      return false;
    }

    // Category
    if (filters.category !== "All Categories" && res.category !== filters.category) {
      return false;
    }

    // File Type
    if (filters.fileType !== "All Formats" && res.fileType !== filters.fileType) {
      return false;
    }

    // Free only
    if (filters.isFreeOnly && res.isPremium) {
      return false;
    }

    return true;
  });

  // Sort resources
  const sorted = [...filtered].sort((a, b) => {
    if (filters.sortBy === "newest") {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    if (filters.sortBy === "rating") {
      return b.rating - a.rating;
    }
    if (filters.sortBy === "downloads") {
      return b.downloadCount - a.downloadCount;
    }
    // popular
    return b.rating * b.downloadCount - a.rating * a.downloadCount;
  });

  const handleDownload = (res: ResourceItem) => {
    addDownload(res.id);
    if (onDownloadResource) onDownloadResource(res);
    triggerResourceDownload(res);
    setDownloadSuccessToast(`"${res.title}" downloaded (${res.fileType})`);
    setTimeout(() => setDownloadSuccessToast(null), 3500);
  };

  return (
    <section className="py-20 bg-slate-50/50 dark:bg-slate-900/40 relative" id="featured-resources-section">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Toast Alert on Download */}
        {downloadSuccessToast && (
          <div className="fixed bottom-6 right-6 z-50 p-4 rounded-2xl bg-emerald-600 text-white shadow-2xl flex items-center gap-3 font-semibold text-sm animate-in fade-in slide-in-from-bottom-5">
            <CheckCircle2 className="w-5 h-5 text-white" />
            <span>{downloadSuccessToast}</span>
          </div>
        )}

        {/* Section Header & Sort Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-10 gap-4 border-b border-slate-200/80 dark:border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-widest text-blue-600 dark:text-sky-400">
                Curriculum Library
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Featured Teaching Resources
            </h2>
          </div>

          {/* Sort selector */}
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <ArrowUpDown className="w-3.5 h-3.5" /> Sort By:
            </span>
            <select
              value={filters.sortBy}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  sortBy: e.target.value as FilterState["sortBy"],
                }))
              }
              id="resources-sort-select"
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none"
            >
              <option value="popular">Most Popular</option>
              <option value="newest">Recently Added</option>
              <option value="rating">Highest Rated</option>
              <option value="downloads">Most Downloaded</option>
            </select>
          </div>
        </div>

        {/* Resource Cards Grid */}
        {sorted.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {sorted.map((resource) => (
              <ResourceCard
                key={resource.id}
                resource={resource}
                onPreview={(res) => setSelectedPreviewResource(res)}
                onDownload={(res) => handleDownload(res)}
              />
            ))}
          </div>
        ) : (
          <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-xl mx-auto space-y-3">
            <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">No Resources Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              We couldn't find any teaching materials matching your exact search filters. Try clearing your filters or selecting another category.
            </p>
            <button
              onClick={() =>
                setFilters({
                  searchQuery: "",
                  subject: "All Subjects",
                  grade: "All Grades",
                  curriculum: "All Curriculums",
                  category: "All Categories",
                  fileType: "All Formats",
                  sortBy: "popular",
                  isFreeOnly: false,
                })
              }
              className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs"
            >
              Reset Filters
            </button>
          </div>
        )}

      </div>

      {/* Preview Modal */}
      <ResourcePreviewModal
        resource={selectedPreviewResource}
        onClose={() => setSelectedPreviewResource(null)}
        onDownload={(res) => handleDownload(res)}
      />
    </section>
  );
};
