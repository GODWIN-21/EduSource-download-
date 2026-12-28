import React, { useState } from "react";
import { AdminClassItem, FilterState, ResourceItem } from "../types";
import { ResourceCard } from "./ResourceCard";
import { ResourcePreviewModal } from "./ResourcePreviewModal";
import { useAuth } from "../context/AuthContext";
import { ArrowUpDown, CheckCircle2, AlertCircle } from "lucide-react";
import { triggerResourceDownload } from "../utils/resourceFile";

interface FeaturedResourcesProps {
  resources: ResourceItem[];
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  classes?: AdminClassItem[];
  isLoading?: boolean;
  onDownloadResource?: (res: ResourceItem) => void;
  onResourceUpdated?: (updated: ResourceItem) => void;
}

export const FeaturedResources: React.FC<FeaturedResourcesProps> = ({
  resources,
  filters,
  setFilters,
  isLoading = false,
  onDownloadResource,
  onResourceUpdated,
}) => {
  const { authToken, addDownload } = useAuth();
  const [selectedPreviewResource, setSelectedPreviewResource] = useState<ResourceItem | null>(null);
  const [downloadSuccessToast, setDownloadSuccessToast] = useState<string | null>(null);

  // Filter resources based on current filter state
  const filtered = resources.filter((res) => {
    if (filters.searchQuery) {
      const q = filters.searchQuery.toLowerCase();
      const matchTitle = res.title.toLowerCase().includes(q);
      const matchSubj = res.subject.toLowerCase().includes(q);
      const matchCat = res.category.toLowerCase().includes(q);
      const matchClass = (res.className || "").toLowerCase().includes(q);
      const matchTerm = (res.term || "").toLowerCase().includes(q);
      const matchTag = res.tags.some((t) => t.toLowerCase().includes(q));
      if (!matchTitle && !matchSubj && !matchCat && !matchClass && !matchTerm && !matchTag) {
        return false;
      }
    }

    if (filters.className !== "All Classes" && res.className !== filters.className) {
      return false;
    }

    if (filters.term !== "All Terms" && res.term !== filters.term) {
      return false;
    }

    if (
      filters.subject !== "All Subjects" &&
      res.subject.toLowerCase() !== filters.subject.toLowerCase()
    ) {
      return false;
    }

    if (filters.grade !== "All Grades" && res.grade !== filters.grade) {
      return false;
    }

    if (filters.category !== "All Categories" && res.category !== filters.category) {
      return false;
    }

    if (filters.fileType !== "All Formats" && res.fileType !== filters.fileType) {
      return false;
    }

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
    return b.rating * b.downloadCount - a.rating * a.downloadCount;
  });

  const handleDownload = (res: ResourceItem) => {
    addDownload(res.id);
    if (onDownloadResource) onDownloadResource(res);
    void triggerResourceDownload(res, authToken);
    setDownloadSuccessToast(`"${res.title}" downloaded (${res.fileType})`);
    setTimeout(() => setDownloadSuccessToast(null), 3500);
  };

  return (
    <section
      className="py-16 sm:py-20 bg-slate-50/50 dark:bg-slate-900/40 relative"
      id="featured-resources-section"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {downloadSuccessToast && (
          <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xl flex items-center gap-2.5 font-semibold text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>{downloadSuccessToast}</span>
          </div>
        )}

        {/* Section Header & Sort Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-10 gap-4 border-b border-slate-200/80 dark:border-slate-800 pb-6">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#000080] dark:text-sky-400">
              Curriculum Library
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
              Verified Teaching Resources
            </h2>
          </div>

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
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#000080]"
            >
              <option value="popular">Most Popular</option>
              <option value="newest">Recently Added</option>
              <option value="rating">Highest Rated</option>
              <option value="downloads">Most Downloaded</option>
            </select>
          </div>
        </div>

        {/* Loading Skeletons or Resource Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 animate-pulse"
              >
                <div className="h-44 rounded-xl bg-slate-200 dark:bg-slate-800" />
                <div className="space-y-2">
                  <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-5 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="h-4 w-24 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-8 w-24 rounded-lg bg-slate-200 dark:bg-slate-800" />
                </div>
              </div>
            ))}
          </div>
        ) : sorted.length > 0 ? (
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
          <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-xl mx-auto space-y-3 px-6">
            <AlertCircle className="w-10 h-10 text-[#F5820D] mx-auto" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">No Resources Found</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
              We could not find any teaching materials matching your selected class, term, or subject filters.
            </p>
            <button
              type="button"
              onClick={() =>
                setFilters({
                  searchQuery: "",
                  subject: "All Subjects",
                  grade: "All Grades",
                  className: "All Classes",
                  term: "All Terms",
                  category: "All Categories",
                  fileType: "All Formats",
                  sortBy: "popular",
                  isFreeOnly: false,
                })
              }
              className="px-4 py-2 rounded-xl bg-[#000080] hover:bg-[#000066] text-white font-bold text-xs transition-colors"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      <ResourcePreviewModal
        resource={selectedPreviewResource}
        onClose={() => setSelectedPreviewResource(null)}
        onDownload={(res) => handleDownload(res)}
        onResourceUpdated={(updated) => {
          setSelectedPreviewResource(updated);
          onResourceUpdated?.(updated);
        }}
      />
    </section>
  );
};
