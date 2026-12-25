import React, { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { PageView } from "../types";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Layers,
  ShieldCheck,
} from "lucide-react";
import heroTeacherImg from "../assets/images/hero_teacher_classroom_1796574477792.jpg";

interface HeroSectionProps {
  setCurrentPage: (page: PageView) => void;
  resourceCount?: number;
}

type AudienceKey = "teachers" | "schools" | "learners";
type LevelKey = "Primary" | "JHS" | "SHS";
type TermKey = "Term 1" | "Term 2" | "Term 3";
type PreviewMode = "lesson" | "scheme" | "assessment";

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

const AUDIENCE_COPY: Record<
  AudienceKey,
  {
    kicker: string;
    headlineLead: string;
    headlineAccent: string;
    subtitle: string;
    primaryCta: string;
    primaryPage: PageView;
    secondaryCta: string;
    secondaryPage: PageView;
  }
> = {
  teachers: {
    kicker: "Curriculum Hub & Weekly Teaching Workspace",
    headlineLead: "Teach Smarter With",
    headlineAccent: "Ready Classroom Plans",
    subtitle:
      "Access verified Schemes of Work, structured Lesson Plans, Assessments, and Workbooks organized by class, academic term, and subject—ready to preview offline or download in seconds.",
    primaryCta: "Explore Resources",
    primaryPage: "resources",
    secondaryCta: "Browse Services",
    secondaryPage: "services",
  },
  schools: {
    kicker: "Built for Heads of School & Coordinators",
    headlineLead: "Standardize Every Term",
    headlineAccent: "Across Your School",
    subtitle:
      "Publish approved class materials once, manage subjects by term, track downloads across active educators, and equip every classroom with unified header templates.",
    primaryCta: "View School Services",
    primaryPage: "services",
    secondaryCta: "Contact Team",
    secondaryPage: "contact",
  },
  learners: {
    kicker: "Structured Study & Exam Preparation",
    headlineLead: "Master Every Topic",
    headlineAccent: "From Class to Exam",
    subtitle:
      "Explore organized revision guides, guided practice workbooks, teaching videos, and past-paper walkthroughs aligned across Primary, JHS, and SHS levels.",
    primaryCta: "Browse Subjects",
    primaryPage: "subjects",
    secondaryCta: "Read Journal",
    secondaryPage: "blog",
  },
};

const PREVIEW_SAMPLES: Record<
  LevelKey,
  Record<PreviewMode, { subject: string; indicator: string; lines: string[]; format: string }>
> = {
  Primary: {
    lesson: {
      subject: "Mathematics · Basic 4",
      indicator: "B4.1.3.1 — Compare and order fractions with common denominators",
      lines: [
        "Starter: Visual fraction strip warm-up using paper folding",
        "Core Activity: Guided pair sorting from smallest to greatest",
        "Plenary: Exit check with 3 quick number-line comparisons",
      ],
      format: "DOCX & PDF · Front Page Ready",
    },
    scheme: {
      subject: "English Language · Basic 5",
      indicator: "12-Week Term Outline · Reading, Grammar & Composition",
      lines: [
        "Weeks 1–4: Narrative comprehension & irregular verb forms",
        "Weeks 5–8: Informational texts, sequencing & paragraph writing",
        "Weeks 9–12: Review workshop, oral presentation & term test",
      ],
      format: "PDF Scheme Map · Weeks 1–12",
    },
    assessment: {
      subject: "Integrated Science · Basic 6",
      indicator: "Formative Checkpoint · Energy & Simple Machines",
      lines: [
        "Section A: 20 curriculum-aligned objective questions",
        "Section B: 4 short structured diagram labeling prompts",
        "Included: Full marking scheme and score distribution guide",
      ],
      format: "PDF + Marking Scheme",
    },
  },
  JHS: {
    lesson: {
      subject: "Integrated Science · Basic 8",
      indicator: "B8.2.1.1 — Explain the structure and function of plant cells",
      lines: [
        "Starter: Quick observation prompt comparing leaf and root slides",
        "Core Activity: Labelled cell-organelle matrix with group discussion",
        "Reflection: Concept check tying chloroplasts to photosynthesis",
      ],
      format: "DOCX & PDF · Teacher Notes",
    },
    scheme: {
      subject: "Mathematics · Basic 9 (BECE)",
      indicator: "12-Week Exam-Ready Strand Map · Algebra & Geometry",
      lines: [
        "Weeks 1–4: Linear equations, inequalities & word problems",
        "Weeks 5–8: Bearings, vectors & coordinate transformations",
        "Weeks 9–12: BECE timed mock papers & worked solutions",
      ],
      format: "PDF Term Plan · BECE Track",
    },
    assessment: {
      subject: "Social Studies · Basic 9",
      indicator: "Mock Series Paper 1 & 2 · Governance & Development",
      lines: [
        "Paper 1: 40 objective items covering Term 1–3 strands",
        "Paper 2: 3 compulsory essay questions with rubric points",
        "Included: Detailed examiner marking guide for grading",
      ],
      format: "BECE Mock Pack · PDF",
    },
  },
  SHS: {
    lesson: {
      subject: "Core Mathematics · SHS 2",
      indicator: "Quadratic Functions, Factorisation & Graphical Turning Points",
      lines: [
        "Starter: Real-world projectile table pattern warm-up",
        "Core Activity: Completing the square & vertex sketching",
        "Extension: WASSCE structured problem walkthrough",
      ],
      format: "Lesson Slide Deck + PDF",
    },
    scheme: {
      subject: "English Language · SHS 1",
      indicator: "Semester Progression · Summary, Lexis & Essay Craft",
      lines: [
        "Weeks 1–4: Formal letter mechanics & register analysis",
        "Weeks 5–8: Summary extraction & comprehension inference",
        "Weeks 9–12: Argumentative essay draft review & mock exam",
      ],
      format: "Full Semester Scheme · PDF",
    },
    assessment: {
      subject: "Elective Chemistry · SHS 3",
      indicator: "WASSCE Revision Set · Acids, Bases & Volumetric Analysis",
      lines: [
        "Part 1: 30 timed quantitative titration & pH MCQs",
        "Part 2: 5 worked stoichiometric calculation questions",
        "Included: Step-by-step worked solution manual",
      ],
      format: "Revision Guide & Key",
    },
  },
};

export const HeroSection: React.FC<HeroSectionProps> = ({
  setCurrentPage,
  resourceCount = 0,
}) => {
  const prefersReduced = useReducedMotion();
  const [audience, setAudience] = useState<AudienceKey>("teachers");
  const [level, setLevel] = useState<LevelKey>("JHS");
  const [term, setTerm] = useState<TermKey>("Term 1");
  const [previewMode, setPreviewMode] = useState<PreviewMode>("lesson");

  const copy = AUDIENCE_COPY[audience];
  const sample = PREVIEW_SAMPLES[level][previewMode];

  const handleOpenMode = () => {
    setCurrentPage(previewMode === "scheme" ? "services" : "resources");
  };

  return (
    <section className="relative pt-28 sm:pt-32 pb-20 sm:pb-24 bg-[#061226] text-white overflow-hidden">
      {/* Ambient Mesh & Grid Background */}
      <div aria-hidden="true" className="absolute inset-0 edu-grid-pattern opacity-45" />
      <div
        aria-hidden="true"
        className="absolute -top-32 -left-24 w-[460px] h-[460px] rounded-full bg-sky-500/20 blur-[110px] animate-edu-float pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute top-12 right-[-60px] w-[420px] h-[420px] rounded-full bg-blue-600/25 blur-[110px] animate-edu-float-reverse pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-32 left-1/3 w-[380px] h-[380px] rounded-full bg-amber-500/12 blur-[100px] animate-edu-float pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#061226] to-transparent pointer-events-none"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Copy Column */}
          <motion.div
            className="lg:col-span-6 space-y-6 text-center lg:text-left"
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
          >
            {/* Interactive Audience Switcher */}
            <div className="inline-flex items-center p-1 rounded-xl bg-white/[0.06] border border-white/[0.12] backdrop-blur-md">
              {(
                [
                  { id: "teachers", label: "For Teachers" },
                  { id: "schools", label: "For Schools" },
                  { id: "learners", label: "For Learners" },
                ] as const
              ).map((tab) => {
                const active = audience === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAudience(tab.id)}
                    className={`relative px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active ? "text-[#061226]" : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="hero-audience-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        className="absolute inset-0 bg-white rounded-lg shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={audience}
                initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                className="space-y-4"
              >
                <p className="text-xs font-semibold tracking-wide text-sky-300/95">
                  {copy.kicker}
                </p>

                <h1 className="font-display font-extrabold tracking-tight text-white leading-[1.08] [text-wrap:balance] text-[clamp(2.25rem,4.5vw,3.75rem)]">
                  {copy.headlineLead}{" "}
                  <span className="bg-gradient-to-r from-sky-300 via-blue-400 to-amber-300 bg-clip-text text-transparent animate-edu-gradient-text">
                    {copy.headlineAccent}
                  </span>
                </h1>

                <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                  {copy.subtitle}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Primary & Secondary Actions */}
            <div className="pt-1 flex flex-wrap items-center justify-center lg:justify-start gap-3">
              <button
                type="button"
                onClick={() => setCurrentPage(copy.primaryPage)}
                id="hero-explore-btn"
                className="relative overflow-hidden edu-shimmer-bar px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#061226] font-bold text-sm transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 shadow-lg shadow-amber-500/20 flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{copy.primaryCta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setCurrentPage(copy.secondaryPage)}
                id="hero-services-btn"
                className="px-6 py-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] text-white border border-white/[0.14] backdrop-blur-md font-semibold text-sm transition-all duration-200 hover:-translate-y-0.5 flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{copy.secondaryCta}</span>
              </button>
            </div>

            {/* Quiet Unboxed Trust Line */}
            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-x-3 gap-y-1 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
                Admin-verified library
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-slate-300">
                {resourceCount} published {resourceCount === 1 ? "pack" : "packs"}
              </span>
              <span aria-hidden="true">·</span>
              <span>Installable & offline-ready</span>
            </div>
          </motion.div>

          {/* Right Live Interactive Curriculum Preview Widget */}
          <motion.div
            className="lg:col-span-6 relative"
            initial={prefersReduced ? false : { opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.12, ease: EASE_OUT_EXPO }}
          >
            <div className="relative mx-auto max-w-xl">
              {/* Main Frosted Interactive Preview Card */}
              <div className="rounded-2xl bg-[#0B1B34]/90 backdrop-blur-xl border border-white/[0.12] shadow-2xl shadow-black/40 overflow-hidden">
                {/* Top Preview Chrome */}
                <div className="px-5 py-3.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <BookOpen className="w-4 h-4 text-sky-400 shrink-0" />
                    <span className="text-xs font-semibold text-white truncate">
                      Interactive Curriculum Preview
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] font-mono text-slate-400">
                    <span>{level}</span>
                    <span aria-hidden="true">/</span>
                    <span className="text-amber-300">{term}</span>
                  </div>
                </div>

                {/* Controls Row: Level + Term */}
                <div className="px-5 pt-4 pb-3 space-y-3 border-b border-white/[0.07]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1 p-1 rounded-lg bg-white/[0.05] border border-white/[0.08]">
                      {(["Primary", "JHS", "SHS"] as LevelKey[]).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setLevel(lvl)}
                          className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                            level === lvl
                              ? "bg-sky-500 text-[#061226]"
                              : "text-slate-300 hover:text-white"
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1 p-1 rounded-lg bg-white/[0.05] border border-white/[0.08]">
                      {(["Term 1", "Term 2", "Term 3"] as TermKey[]).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTerm(t)}
                          className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                            term === t
                              ? "bg-white text-[#061226]"
                              : "text-slate-300 hover:text-white"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Resource Mode Tabs */}
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: "lesson", label: "Lesson Note", icon: FileText },
                        { id: "scheme", label: "Scheme Map", icon: Calendar },
                        { id: "assessment", label: "Assessment", icon: ClipboardCheck },
                      ] as const
                    ).map((m) => {
                      const Icon = m.icon;
                      const active = previewMode === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setPreviewMode(m.id)}
                          className={`relative px-2.5 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? "bg-sky-500/20 text-sky-200 border border-sky-400/40"
                              : "bg-white/[0.03] text-slate-400 border border-white/[0.06] hover:text-slate-200"
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Animated Live Sample Output */}
                <div className="p-5 min-h-[212px] flex flex-col justify-between">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${level}-${term}-${previewMode}`}
                      initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
                      transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                      className="space-y-3"
                    >
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-amber-300">
                          {sample.subject} · {term}
                        </p>
                        <p className="text-sm font-bold text-white leading-snug">
                          {sample.indicator}
                        </p>
                      </div>

                      <ul className="space-y-2 pt-1">
                        {sample.lines.map((line, idx) => (
                          <li
                            key={line}
                            className="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <span>
                              <span className="font-mono text-slate-500 mr-1.5">
                                0{idx + 1}.
                              </span>
                              {line}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  </AnimatePresence>

                  <div className="mt-5 pt-3.5 border-t border-white/[0.08] flex items-center justify-between gap-3">
                    <span className="text-[11px] font-mono text-slate-400 truncate">
                      {sample.format}
                    </span>
                    <button
                      type="button"
                      onClick={handleOpenMode}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:text-sky-200 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Open Library</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Compact Grounded Classroom Thumbnail Strip beneath the preview */}
              <div className="mt-4 flex items-center justify-between gap-4 rounded-xl bg-white/[0.05] border border-white/[0.1] backdrop-blur-md p-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-10 rounded-lg overflow-hidden shrink-0 bg-slate-800">
                    <img
                      src={heroTeacherImg}
                      alt="Teacher preparing classroom lesson materials"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">
                      Custom Front Page Covers & Header Templates
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">
                      Printable school headers, checklists & term calendars included
                    </p>
                  </div>
                </div>
                <Layers className="w-4 h-4 text-amber-400 shrink-0 hidden sm:block" />
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
