import React from "react";
import { FilterState, GradeLevel, ResourceCategory, CurriculumType, FileType } from "../types";
import { SUBJECTS } from "../data/subjects";
import { CATEGORIES } from "../data/categories";
import { Search, X, RotateCcw } from "lucide-react";

interface SearchSectionProps {
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  totalResultsCount: number;
  onSearchSubmit?: () => void;
}

export const SearchSection: React.FC<SearchSectionProps> = ({
  filters,
  setFilters,
  totalResultsCount,
  onSearchSubmit,
}) => {
  const gradesList: GradeLevel[] = [
    "All Grades",
    "Kindergarten",
    "Grade 1-3 (Primary)",
    "Grade 4-6 (Upper Primary)",
    "Grade 7-9 (Junior High)",
    "Grade 10-12 (Senior High)",
  ];

  const curriculumList: CurriculumType[] = [
    "All Curriculums",
    "National Curriculum (GES/WAEC)",
    "Cambridge International",
    "US Common Core",
    "IB (International Baccalaureate)",
    "Australian Curriculum",
  ];

  const fileTypeList: (FileType | "All Formats")[] = [
    "All Formats",
    "PDF",
    "DOCX",
    "PPTX",
    "ZIP",
    "MP4",
  ];

  const resetFilters = () => {
    setFilters({
      searchQuery: "",
      subject: "All Subjects",
      grade: "All Grades",
      curriculum: "All Curriculums",
      category: "All Categories",
      fileType: "All Formats",
      sortBy: "popular",
      isFreeOnly: false,
    });
  };

  const hasActiveFilters =
    filters.searchQuery !== "" ||
    filters.subject !== "All Subjects" ||
    filters.grade !== "All Grades" ||
    filters.curriculum !== "All Curriculums" ||
    filters.category !== "All Categories" ||
    filters.fileType !== "All Formats" ||
    filters.isFreeOnly;

  return (
    <section className="py-8 bg-white dark:bg-slate-900 border-y border-slate-100 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-5">
          {/* Search Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (onSearchSubmit) onSearchSubmit();
            }}
            className="relative"
          >
            <input
              type="text"
              value={filters.searchQuery}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, searchQuery: e.target.value }))
              }
              placeholder="Search Admin-published schemes of work, lesson plans, or subjects..."
              id="main-resource-search-input"
              className="w-full pl-5 pr-28 py-3.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-slate-700 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium transition-all"
            />
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
              {filters.searchQuery && (
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, searchQuery: "" }))}
                  className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="submit"
                className="px-4 py-2 bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5 hidden sm:inline-block" />
                <span>Search</span>
              </button>
            </div>
          </form>

          {/* Filter Dropdowns */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Subject
              </label>
              <select
                value={filters.subject}
                onChange={(e) => setFilters((prev) => ({ ...prev, subject: e.target.value }))}
                id="filter-subject-select"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="All Subjects">All Subjects</option>
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Grade
              </label>
              <select
                value={filters.grade}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, grade: e.target.value as GradeLevel }))
                }
                id="filter-grade-select"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                {gradesList.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Curriculum
              </label>
              <select
                value={filters.curriculum}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, curriculum: e.target.value as CurriculumType }))
                }
                id="filter-curriculum-select"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                {curriculumList.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Service Model
              </label>
              <select
                value={filters.category}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    category: e.target.value as ResourceCategory | "All Categories",
                  }))
                }
                id="filter-category-select"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="All Categories">All Categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                File Format
              </label>
              <select
                value={filters.fileType}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    fileType: e.target.value as FileType | "All Formats",
                  }))
                }
                id="filter-filetype-select"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                {fileTypeList.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Model Filter Buttons & Reset */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORIES.map((cat) => {
                const isSelected = filters.category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        category: isSelected ? "All Categories" : cat.id,
                      }))
                    }
                    id={`chip-category-${cat.id.toLowerCase().replace(/\s+/g, "-")}`}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      isSelected
                        ? "bg-blue-600 text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    {cat.title}
                  </button>
                );
              })}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                id="clear-all-filters-btn"
                className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
              </button>
            )}
          </div>

          {/* Results Summary Counter */}
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 pt-1">
            Showing{" "}
            <span className="text-blue-600 dark:text-sky-400 font-mono tabular-nums font-bold">
              {totalResultsCount}
            </span>{" "}
            verified educational resources.
          </div>
        </div>
      </div>
    </section>
  );
};
