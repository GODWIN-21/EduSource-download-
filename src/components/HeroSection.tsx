import React from "react";
import { PageView } from "../types";
import { CATEGORIES } from "../data/categories";
import { PlayCircle, BookOpen, Layers, FileCheck } from "lucide-react";
import heroTeacherImg from "../assets/images/hero_teacher_classroom_1796574477792.jpg";

interface HeroSectionProps {
  setCurrentPage: (page: PageView) => void;
  resourceCount?: number;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  setCurrentPage,
  resourceCount = 0,
}) => {
  return (
    <section className="relative pt-28 md:pt-36 pb-14 md:pb-20 bg-[#F2F2FF] dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 space-y-5 text-center lg:text-left">
            <p className="text-xs font-bold uppercase tracking-wider text-[#000080] dark:text-sky-400">
              Curriculum Resource Platform
            </p>

            <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-[1.12] [text-wrap:balance]">
              Build Your Classroom{" "}
              <span className="text-[#000080] dark:text-sky-400">With EduSource</span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-lg mx-auto lg:mx-0 leading-relaxed">
              Access verified Schemes of Work, Lesson Plans, Assessments, and Workbooks organized cleanly by class, academic term, and subject.
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-3">
              <button
                onClick={() => setCurrentPage("resources")}
                id="hero-explore-btn"
                className="px-6 py-3 rounded-lg bg-[#000080] hover:bg-[#000066] text-white font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0"
              >
                Explore Resources
              </button>

              <button
                onClick={() => setCurrentPage("services")}
                id="hero-services-btn"
                className="px-6 py-3 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 font-semibold text-xs sm:text-sm flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Learn More</span>
                <PlayCircle className="w-4 h-4 text-[#000080] dark:text-sky-400" />
              </button>
            </div>
          </div>

          {/* Right Framed Visual with Real Metric Cards */}
          <div className="lg:col-span-6 relative flex justify-center">
            <div className="relative w-full max-w-lg flex items-center justify-center py-4">
              {/* Navy Blue Circular Backdrop */}
              <div
                aria-hidden="true"
                className="w-64 h-64 sm:w-80 sm:h-80 rounded-full bg-[#000080] dark:bg-[#000080]/80 absolute right-4 sm:right-8 top-6"
              />

              {/* Primary Hero Photograph */}
              <div className="relative z-10 w-[85%] aspect-[4/3] rounded-2xl overflow-hidden border-4 border-white dark:border-slate-800 shadow-xl bg-slate-200 dark:bg-slate-800">
                <div className="absolute inset-0 flex items-center justify-center text-slate-400">
                  <BookOpen className="w-8 h-8" />
                </div>
                <img
                  src={heroTeacherImg}
                  alt="Teacher preparing lesson plans and textbooks at a classroom desk"
                  referrerPolicy="no-referrer"
                  className="relative z-10 w-full h-full object-cover"
                />
              </div>

              {/* Left White Card — Real Published Count */}
              <div className="hidden sm:flex items-center gap-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 shadow-lg absolute left-0 bottom-8 z-20">
                <div className="w-9 h-9 rounded-lg bg-[#ECECFF] dark:bg-slate-700 text-[#000080] dark:text-sky-400 flex items-center justify-center shrink-0">
                  <FileCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-base font-extrabold font-mono tabular-nums text-slate-900 dark:text-white leading-none">
                    {resourceCount}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Published Resources
                  </p>
                </div>
              </div>

              {/* Right White Card — Core Models Count */}
              <div className="hidden sm:flex items-center gap-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 shadow-lg absolute right-0 top-10 z-20">
                <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-[#F5820D] flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-extrabold font-mono tabular-nums text-slate-900 dark:text-white leading-none">
                    {CATEGORIES.length} Models
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Class & Term Ready
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
