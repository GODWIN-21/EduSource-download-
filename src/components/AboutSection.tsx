import React from "react";
import { PageView } from "../types";
import { AnimatedCounter, Reveal, SpotlightCard } from "./MotionEffects";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  FileText,
  FolderKanban,
  GraduationCap,
  Layers,
  Mail,
  ShieldCheck,
  Smartphone,
  Users,
} from "lucide-react";
import heroTeacherImg from "../assets/images/hero_teacher_classroom_1796574477792.jpg";
import ctaTeacherImg from "../assets/images/cta_teacher_mentoring_1796574478920.jpg";

interface AboutSectionProps {
  setCurrentPage?: (page: PageView) => void;
  publishedResourcesCount?: number;
  classesCount?: number;
  subjectsCount?: number;
  totalDownloads?: number;
}

export const AboutSection: React.FC<AboutSectionProps> = ({
  setCurrentPage,
  publishedResourcesCount = 0,
  classesCount = 0,
  subjectsCount = 16,
  totalDownloads = 0,
}) => {
  const pillars = [
    {
      icon: ShieldCheck,
      title: "Admin-Verified Publishing",
      description:
        "Every scheme of work, lesson plan, and assessment is reviewed before appearing in the public catalog or Teacher Dashboard.",
      accent: "text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60",
    },
    {
      icon: FolderKanban,
      title: "Class & Term Organization",
      description:
        "Materials are structured by class, academic term (Term 1–3), subject, and curriculum model so planning takes minutes.",
      accent: "text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60",
    },
    {
      icon: Calendar,
      title: "Weekly Teaching Workspace",
      description:
        "Teachers return each week for 12-week lesson checklists, term calendars, and editable school header templates.",
      accent: "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60",
    },
    {
      icon: Smartphone,
      title: "Installable & Offline-Friendly",
      description:
        "Install EduSource on mobile or desktop so catalog listings and teacher planning tools stay accessible on slow connections.",
      accent: "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60",
    },
  ];

  const jumpLinks: {
    title: string;
    desc: string;
    page: PageView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      title: "Resource Library",
      desc: "Search and filter published schemes, lesson plans, and assessments.",
      page: "resources",
      label: "Browse Library",
      icon: FileText,
    },
    {
      title: "Service Models",
      desc: "Inspect all six curriculum models and submit classroom materials.",
      page: "services",
      label: "Explore Services",
      icon: Layers,
    },
    {
      title: "EduSource Journal",
      desc: "Read illustrated classroom guides and watch walkthrough videos.",
      page: "blog",
      label: "Read Journal",
      icon: BookOpen,
    },
    {
      title: "Contact Team",
      desc: "Reach support for school onboarding, licensing, or subject requests.",
      page: "contact",
      label: "Contact Us",
      icon: Mail,
    },
  ];

  return (
    <div className="bg-[#F8FAFC] dark:bg-[#050C1A] min-h-screen">
      {/* Dark Aurora Header Band */}
      <section className="relative bg-[#061226] text-white py-16 sm:py-20 overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0 edu-grid-pattern opacity-40" />
        <div
          aria-hidden="true"
          className="absolute -top-24 -left-16 w-96 h-96 rounded-full bg-sky-500/20 blur-[110px] pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-24 right-0 w-96 h-96 rounded-full bg-amber-500/15 blur-[110px] pointer-events-none"
        />

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <Reveal className="lg:col-span-7 space-y-5">
            <p className="text-xs font-semibold tracking-wide text-sky-300">
              About EduSource
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] [text-wrap:balance]">
              Organized curriculum tools built for{" "}
              <span className="bg-gradient-to-r from-sky-300 to-amber-300 bg-clip-text text-transparent">
                everyday classrooms
              </span>
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
              EduSource gives school administrators a single console to publish verified teaching materials by class and term, and gives teachers a weekly workspace designed for reliable preparation.
            </p>
            {setCurrentPage && (
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setCurrentPage("resources")}
                  className="px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#061226] text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <span>Browse Resources</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage("contact")}
                  className="px-5 py-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  Get in Touch
                </button>
              </div>
            )}
          </Reveal>

          <Reveal delay={0.08} className="lg:col-span-5">
            <div className="relative rounded-2xl overflow-hidden border border-white/15 shadow-2xl aspect-[4/3] bg-slate-800">
              <img
                src={heroTeacherImg}
                alt="Teacher preparing structured lesson plans"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#061226]/70 via-transparent to-transparent"
              />
              <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs text-white">
                <span className="font-semibold">Built for Schools &amp; Educators</span>
                <span className="font-mono text-amber-300">Term 1–3</span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Live Metrics Strip */}
      <div className="relative z-20 -mt-8 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="rounded-2xl bg-white dark:bg-[#0B172C] border border-slate-200 dark:border-slate-800 shadow-lg p-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex items-center gap-3">
              <FileText className="w-6 h-6 text-sky-600 dark:text-sky-400 shrink-0" />
              <div>
                <p className="text-xl font-extrabold font-mono text-slate-900 dark:text-white leading-none">
                  <AnimatedCounter value={publishedResourcesCount} />
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Published Resources
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <GraduationCap className="w-6 h-6 text-blue-600 dark:text-blue-400 shrink-0" />
              <div>
                <p className="text-xl font-extrabold font-mono text-slate-900 dark:text-white leading-none">
                  <AnimatedCounter value={classesCount} />
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Managed Classes
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <BookOpen className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0" />
              <div>
                <p className="text-xl font-extrabold font-mono text-slate-900 dark:text-white leading-none">
                  <AnimatedCounter value={subjectsCount} />
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Catalog Subjects
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Users className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <p className="text-xl font-extrabold font-mono text-slate-900 dark:text-white leading-none">
                  <AnimatedCounter value={totalDownloads} />
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Total Downloads
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>

      {/* Mission & Core Pillars */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
        <Reveal className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-md aspect-[4/3] bg-slate-200 dark:bg-slate-800">
              <img
                src={ctaTeacherImg}
                alt="Educators reviewing curriculum binders together"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">
              Our Mission
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Replacing scattered files with a dependable term system
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Too many schools juggle lesson plans across chat groups, USB drives, and mismatched templates. EduSource brings schemes, notes, assessments, workbooks, videos, and revision guides into one verified, searchable library that stays ready throughout Term 1, Term 2, and Term 3.
            </p>
            <ul className="space-y-2 pt-1 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Custom cover front pages automatically generated for uploaded packs</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Clear separation between public browsing, Teacher workspace, and Admin control</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Live database storage for resources, newsletter subscribers, and inquiries</span>
              </li>
            </ul>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {pillars.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <Reveal key={pillar.title} delay={idx * 0.05}>
                <SpotlightCard className="h-full p-6 rounded-2xl bg-white dark:bg-[#0B172C] border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${pillar.accent}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {pillar.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {pillar.description}
                  </p>
                </SpotlightCard>
              </Reveal>
            );
          })}
        </div>

        {/* Working Platform Directory Links */}
        {setCurrentPage && (
          <div className="pt-4 space-y-5">
            <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
              Explore EduSource
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {jumpLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.page}
                    type="button"
                    onClick={() => setCurrentPage(item.page)}
                    className="text-left p-5 rounded-2xl bg-white dark:bg-[#0B172C] border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-500 hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-4 cursor-pointer"
                  >
                    <div className="space-y-2">
                      <Icon className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B2347] dark:text-sky-400">
                      {item.label} <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
