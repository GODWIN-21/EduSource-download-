import React from "react";
import {
  AcademicTerm,
  AdminClassItem,
  FileType,
  FilterState,
  GradeLevel,
  ResourceCategory,
  ResourceItem,
} from "../types";
import { SUBJECTS } from "../data/subjects";
import { CATEGORIES } from "../data/categories";
import { Search, X, RotateCcw } from "lucide-react";

interface SearchSectionProps {
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  totalResultsCount: number;
  classes?: AdminClassItem[];
  resources?: ResourceItem[];
  onSearchSubmit?: () => void;
}

export const SearchSection: React.FC<SearchSectionProps> = ({
  filters,
  setFilters,
  totalResultsCount,
  classes = [],
  resources = [],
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

  const fileTypeList: (FileType | "All Formats")[] = [
    "All Formats",
    "PDF",
    "DOCX",
    "PPTX",
    "ZIP",
    "MP4",
  ];

  const termsList: (AcademicTerm | "All Terms")[] = [
    "All Terms",
    "Term 1",
    "Term 2",
    "Term 3",
  ];

  const classOptions = Array.from(new Set(classes.map((c) => c.name)));
  const subjectOptions = Array.from(
    new Set([
      ...SUBJECTS.map((s) => s.name),
      ...classes.flatMap((c) => c.subjects),
      ...resources.map((r) => r.subject).filter(Boolean),
    ])
  );

  const resetFilters = () => {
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
    });
  };

  const hasActiveFilters =
    filters.searchQuery !== "" ||
    filters.subject !== "All Subjects" ||
    filters.grade !== "All Grades" ||
    filters.className !== "All Classes" ||
    filters.term !== "All Terms" ||
    filters.category !== "All Categories" ||
    filters.fileType !== "All Formats" ||
    filters.isFreeOnly;

  return (
    <section className="py-8 bg-white dark:bg-slate-900 border-y border-slate-100 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto space-y-5">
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
              placeholder="Search Admin-published schemes of work, lesson plans, classes, or subjects..."
              id="main-resource-search-input"
              className="w-full pl-5 pr-28 py-3.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-slate-700 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#000080] text-sm font-medium transition-all"
            />
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
              {filters.searchQuery && (
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, searchQuery: "" }))}
                  aria-label="Clear search query"
                  className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="submit"
                className="px-4 py-2 bg-[#000080] hover:bg-[#000066] text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5 hidden sm:inline-block" />
                <span>Search</span>
              </button>
            </div>
          </form>

          {/* Filter Dropdowns */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Class
              </label>
              <select
                value={filters.className}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, className: e.target.value }))
                }
                id="filter-class-select"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-[#000080] focus:outline-none"
              >
                <option value="All Classes">All Classes</option>
                {classOptions.map((cName) => (
                  <option key={cName} value={cName}>
                    {cName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Academic Term
              </label>
              <select
                value={filters.term}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    term: e.target.value as AcademicTerm | "All Terms",
                  }))
                }
                id="filter-term-select"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-[#000080] focus:outline-none"
              >
                {termsList.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Subject
              </label>
              <select
                value={filters.subject}
                onChange={(e) => setFilters((prev) => ({ ...prev, subject: e.target.value }))}
                id="filter-subject-select"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-[#000080] focus:outline-none"
              >
                <option value="All Subjects">All Subjects</option>
                {subjectOptions.map((subjName) => (
                  <option key={subjName} value={subjName}>
                    {subjName}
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
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-[#000080] focus:outline-none"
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
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-[#000080] focus:outline-none"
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
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-[#000080] focus:outline-none"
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
                        ? "bg-[#000080] text-white"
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
            <span className="text-[#000080] dark:text-sky-400 font-mono tabular-nums font-bold">
              {totalResultsCount}
            </span>{" "}
            verified educational resources.
          </div>
        </div>
      </div>
    </section>
  );
};
