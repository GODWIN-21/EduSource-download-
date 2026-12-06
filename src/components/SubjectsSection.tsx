import React from "react";
import { SUBJECTS } from "../data/subjects";
import { ResourceItem } from "../types";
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
} from "lucide-react";

interface SubjectsSectionProps {
  onSelectSubject: (subjectName: string) => void;
  resources?: ResourceItem[];
}

export const SubjectsSection: React.FC<SubjectsSectionProps> = ({
  onSelectSubject,
  resources,
}) => {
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
        return <Calculator className="w-5 h-5" />;
    }
  };

  return (
    <section className="py-16 sm:py-20 bg-slate-50/70 dark:bg-slate-900/30 border-b border-slate-200/80 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-blue-600 dark:text-sky-400">
              Syllabus Coverage
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight [text-wrap:balance]">
              Subjects Directory
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md">
            Teaching materials across 16 core school subjects from Primary through Senior High.
          </p>
        </div>

        {/* Subjects Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {SUBJECTS.map((subj) => {
            const count = resources
              ? resources.filter(
                  (r) =>
                    r.subject?.toLowerCase() === subj.name.toLowerCase() ||
                    r.subject?.toLowerCase() === subj.id.toLowerCase() ||
                    r.tags?.some((t) => t.toLowerCase() === subj.name.toLowerCase())
                ).length
              : subj.resourceCount;

            return (
              <div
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
                className="cursor-pointer p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500/60 dark:hover:border-sky-500/60 transition-colors flex flex-col justify-between gap-4 group"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center border ${subj.gradient}`}
                    >
                      {getSubjectIcon(subj.iconName)}
                    </div>
                    <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                      {subj.code}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-sky-400 transition-colors">
                      {subj.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                      {subj.description}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300 group-hover:text-blue-600 dark:group-hover:text-sky-400">
                  <span className="font-mono tabular-nums">
                    {count} {count === 1 ? "Resource" : "Resources"}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
