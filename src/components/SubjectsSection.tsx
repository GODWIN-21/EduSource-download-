import React, { useMemo, useState } from "react";
import { SUBJECTS } from "../data/subjects";
import { AdminClassItem, ResourceItem } from "../types";
import { SpotlightCard } from "./MotionEffects";
import {
  Calculator,
  BookOpenCheck,
  Atom,
  Cpu,
  Globe,
  Palette,
  Languages,
  Wrench,
  HeartHandshake,
  Activity,
  Hourglass,
  Compass,
  TrendingUp,
  Dna,
  TestTube2,
  Zap,
  ArrowRight,
  Search,
  BookOpen,
  X,
} from "lucide-react";

interface SubjectsSectionProps {
  onSelectSubject: (subjectName: string) => void;
  resources?: ResourceItem[];
  classes?: AdminClassItem[];
}

type SubjectFilterTab = "all" | "active" | "core" | "custom";

interface UnifiedSubject {
  id: string;
  name: string;
  code: string;
  description: string;
  iconName: string;
  gradient: string;
  isCustom: boolean;
  resourceCount: number;
  classCount: number;
}

export const SubjectsSection: React.FC<SubjectsSectionProps> = ({
  onSelectSubject,
  resources = [],
  classes = [],
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<SubjectFilterTab>("all");

  const getSubjectIcon = (iconName: string) => {
    switch (iconName) {
      case "Calculator":
        return <Calculator className="w-5 h-5" />;
      case "BookOpenCheck":
        return <BookOpenCheck className="w-5 h-5" />;
      case "Atom":
        return <Atom className="w-5 h-5" />;
      case "Cpu":
        return <Cpu className="w-5 h-5" />;
      case "Globe":
        return <Globe className="w-5 h-5" />;
      case "Palette":
        return <Palette className="w-5 h-5" />;
      case "Languages":
        return <Languages className="w-5 h-5" />;
      case "Wrench":
        return <Wrench className="w-5 h-5" />;
      case "HeartHandshake":
        return <HeartHandshake className="w-5 h-5" />;
      case "Activity":
        return <Activity className="w-5 h-5" />;
      case "Hourglass":
        return <Hourglass className="w-5 h-5" />;
      case "Compass":
        return <Compass className="w-5 h-5" />;
      case "TrendingUp":
        return <TrendingUp className="w-5 h-5" />;
      case "Dna":
        return <Dna className="w-5 h-5" />;
      case "TestTube2":
        return <TestTube2 className="w-5 h-5" />;
      case "Zap":
        return <Zap className="w-5 h-5" />;
      default:
        return <BookOpen className="w-5 h-5" />;
    }
  };

  // Merge core 16 subjects with any custom subjects created by Admin in classes or resources
  const allSubjects = useMemo<UnifiedSubject[]>(() => {
    const map = new Map<string, UnifiedSubject>();

    const countResources = (name: string, id?: string) =>
      resources.filter((r) => {
        const subj = r.subject?.toLowerCase() || "";
        return (
          subj === name.toLowerCase() ||
          (id ? subj === id.toLowerCase() : false) ||
          r.tags?.some((t) => t.toLowerCase() === name.toLowerCase())
        );
      }).length;

    const countClasses = (name: string) =>
      classes.filter((c) => c.subjects.some((s) => s.toLowerCase() === name.toLowerCase())).length;

    for (const subj of SUBJECTS) {
      map.set(subj.name.toLowerCase(), {
        id: subj.id,
        name: subj.name,
        code: subj.code,
        description: subj.description,
        iconName: subj.iconName,
        gradient: subj.gradient,
        isCustom: false,
        resourceCount: countResources(subj.name, subj.id),
        classCount: countClasses(subj.name),
      });
    }

    const customNames = new Set<string>();
    for (const c of classes) {
      for (const s of c.subjects) {
        if (s.trim()) customNames.add(s.trim());
      }
    }
    for (const r of resources) {
      if (r.subject?.trim()) customNames.add(r.subject.trim());
    }

    for (const customName of customNames) {
      const key = customName.toLowerCase();
      if (!map.has(key)) {
        const code = customName
          .replace(/[^a-zA-Z0-9]/g, "")
          .slice(0, 4)
          .toUpperCase() || "SUBJ";
        map.set(key, {
          id: `custom-${key.replace(/\s+/g, "-")}`,
          name: customName,
          code,
          description: "Custom subject added by Admin for class schemes, lesson plans, and uploads.",
          iconName: "BookOpen",
          gradient:
            "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60",
          isCustom: true,
          resourceCount: countResources(customName),
          classCount: countClasses(customName),
        });
      }
    }

    return Array.from(map.values());
  }, [resources, classes]);

  const filteredSubjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allSubjects.filter((subj) => {
      const matchesTab =
        activeTab === "all" ||
        (activeTab === "active" && (subj.resourceCount > 0 || subj.classCount > 0)) ||
        (activeTab === "core" && !subj.isCustom) ||
        (activeTab === "custom" && subj.isCustom);
      const matchesQuery =
        !q ||
        subj.name.toLowerCase().includes(q) ||
        subj.code.toLowerCase().includes(q) ||
        subj.description.toLowerCase().includes(q);
      return matchesTab && matchesQuery;
    });
  }, [allSubjects, activeTab, searchQuery]);

  const activeCount = allSubjects.filter((s) => s.resourceCount > 0 || s.classCount > 0).length;
  const customCount = allSubjects.filter((s) => s.isCustom).length;

  return (
    <section className="py-14 sm:py-16 bg-[#F8FAFC] dark:bg-[#050C1A] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">
              Syllabus Coverage
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight [text-wrap:balance]">
              Subject Catalog
            </h1>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md">
            Browse all {allSubjects.length} subjects ({SUBJECTS.length} core{customCount > 0 ? ` + ${customCount} custom` : ""}). Select any subject to open its filtered materials in the Resource Library.
          </p>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="bg-white dark:bg-[#0B172C] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: `All (${allSubjects.length})` },
                { id: "active", label: `With Content (${activeCount})` },
                { id: "core", label: `Core (${SUBJECTS.length})` },
                { id: "custom", label: `Added by Admin (${customCount})` },
              ] as { id: SubjectFilterTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-[#0B2347] dark:bg-sky-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search subjects or codes..."
              aria-label="Search subjects"
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear subject search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Subjects Grid */}
        {filteredSubjects.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredSubjects.map((subj) => (
              <SpotlightCard
                key={subj.id}
                onClick={() => onSelectSubject(subj.name)}
                id={`subject-card-${subj.id}`}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectSubject(subj.name);
                  }
                }}
                className="cursor-pointer p-4 rounded-2xl bg-white dark:bg-[#0B172C] border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-500 transition-all flex flex-col justify-between gap-4 group shadow-xs"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center border ${subj.gradient}`}
                    >
                      {getSubjectIcon(subj.iconName)}
                    </div>
                    <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                      {subj.code}
                      {subj.isCustom ? " · Custom" : ""}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-sky-700 dark:group-hover:text-sky-400 transition-colors">
                      {subj.name}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                      {subj.description}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300 group-hover:text-sky-700 dark:group-hover:text-sky-400">
                  <span className="font-mono tabular-nums">
                    {subj.resourceCount} {subj.resourceCount === 1 ? "file" : "files"}
                    {subj.classCount > 0 ? ` · ${subj.classCount} cls` : ""}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </SpotlightCard>
            ))}
          </div>
        ) : (
          <div className="p-12 text-center bg-white dark:bg-[#0B172C] rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 space-y-3">
            <BookOpen className="w-9 h-9 text-slate-400 mx-auto" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              No matching subjects found
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeTab === "custom"
                ? "Custom subjects added by Admin in classes or resources will appear here automatically."
                : "Try clearing your search query or switching to All subjects."}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setActiveTab("all");
              }}
              className="px-4 py-2 rounded-lg bg-[#0B2347] dark:bg-sky-600 text-white text-xs font-semibold cursor-pointer"
            >
              Show All Subjects
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
