import React from "react";
import { PageView } from "../types";
import { ArrowRight, BookOpen } from "lucide-react";
import ctaTeacherImg from "../assets/images/cta_teacher_mentoring_1796574478920.jpg";

interface CTASectionProps {
  setCurrentPage: (page: PageView) => void;
  onSignInTeacher?: () => void;
}

export const CTASection: React.FC<CTASectionProps> = ({
  setCurrentPage,
  onSignInTeacher,
}) => {
  return (
    <section className="py-16 sm:py-20 bg-white dark:bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 text-white">
          {/* Left Copy */}
          <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center space-y-5">
            <p className="text-xs font-semibold text-sky-300">
              For Teachers & Schools
            </p>

            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight [text-wrap:balance]">
              Organized resources ready for your next term.
            </h2>

            <p className="text-sm text-slate-300 leading-relaxed max-w-lg">
              Sign in to the Teacher Portal to view Admin-published class packs, preview front pages, and download verified files straight to your classroom folder.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                onClick={() => setCurrentPage("resources")}
                id="cta-browse-resources-btn"
                className="px-6 py-3 rounded-xl bg-white text-slate-900 hover:bg-slate-100 font-semibold text-sm flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Browse Library</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  if (onSignInTeacher) {
                    onSignInTeacher();
                  } else {
                    setCurrentPage("teacher-dashboard");
                  }
                }}
                id="cta-join-edusource-btn"
                className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
              >
                Teacher Portal
              </button>
            </div>
          </div>

          {/* Right Documentary Photograph */}
          <div className="lg:col-span-6 relative min-h-[260px] sm:min-h-[320px] bg-slate-800">
            <div className="absolute inset-0 flex items-center justify-center text-slate-500">
              <BookOpen className="w-8 h-8" />
            </div>
            <img
              src={ctaTeacherImg}
              alt="Two educators reviewing a printed curriculum folder together in a school staffroom"
              referrerPolicy="no-referrer"
              className="relative z-10 w-full h-full object-cover"
              loading="lazy"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
