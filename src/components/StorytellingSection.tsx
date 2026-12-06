import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Clock,
  FileQuestion,
  AlertTriangle,
  Search,
  Sparkles,
  Download,
  CheckCircle2,
  Smile,
  BarChart3,
  Award,
  BookOpen,
  ArrowRight,
  TrendingUp,
  Laptop,
  Users,
} from "lucide-react";

export const StorytellingSection: React.FC = () => {
  const [activeStep, setActiveStep] = useState(0);

  const steps = [
    {
      id: 1,
      tag: "The Challenge",
      title: "Teacher spends hours preparing lessons",
      subtitle: "Late nights, messy paperwork, syllabus pressure, and constant stress.",
      icon: Clock,
      color: "from-rose-500 to-amber-500",
      bgColor: "bg-rose-50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/40",
      badgeColor: "bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300",
      graphic: (
        <div className="relative w-full h-64 bg-slate-900 rounded-2xl p-6 flex flex-col items-center justify-center text-center overflow-hidden border border-slate-800 shadow-xl">
          {/* Animated ticking clock */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
            className="w-16 h-16 rounded-full border-4 border-dashed border-rose-400/80 flex items-center justify-center mb-3"
          >
            <Clock className="w-8 h-8 text-rose-400" />
          </motion.div>
          <div className="flex items-center gap-2 text-rose-400 font-mono text-sm font-bold mb-1">
            <AlertTriangle className="w-4 h-4" /> 11:45 PM — Preparing Lesson Plans...
          </div>
          <p className="text-xs text-slate-400 max-w-xs">
            Sorting messy stacks of syllabus sheets, searching multiple unverified blogs, typing worksheets manually from scratch.
          </p>
        </div>
      ),
    },
    {
      id: 2,
      tag: "The Discovery",
      title: "Teacher discovers EduSource",
      subtitle: "One clean, modern search bar for all curriculum-aligned resources.",
      icon: Search,
      color: "from-blue-500 to-sky-500",
      bgColor: "bg-blue-50 dark:bg-sky-950/20 border-blue-200 dark:border-sky-900/40",
      badgeColor: "bg-blue-100 dark:bg-sky-900/50 text-blue-700 dark:text-sky-300",
      graphic: (
        <div className="relative w-full h-64 bg-slate-900 rounded-2xl p-6 flex flex-col justify-center overflow-hidden border border-slate-800 shadow-xl">
          {/* Search bar simulation */}
          <div className="w-full bg-slate-800 rounded-xl p-3 border border-slate-700 flex items-center gap-3 mb-4 shadow-lg">
            <Search className="w-5 h-5 text-sky-400 animate-bounce" />
            <span className="text-sm font-medium text-slate-200">
              Grade 7 Mathematics Scheme of Work...
            </span>
            <span className="ml-auto px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-400 text-xs font-bold">
              Instant
            </span>
          </div>

          {/* Results popping up */}
          <div className="space-y-2">
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700/80 flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2 text-slate-200">
                <BookOpen className="w-4 h-4 text-sky-400" /> Complete Annual Scheme of Work
              </div>
              <span className="text-emerald-400 font-bold">Verified</span>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700/80 flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2 text-slate-200">
                <Sparkles className="w-4 h-4 text-amber-400" /> AI Lesson Plan Generator
              </div>
              <span className="text-amber-400 font-bold">10 Secs</span>
            </motion.div>
          </div>
        </div>
      ),
    },
    {
      id: 3,
      tag: "The Download",
      title: "Teacher downloads complete resource bundle",
      subtitle: "Instant access to Scheme of Work, Lesson Plans, Workbooks & Assessments.",
      icon: Download,
      color: "from-sky-500 to-teal-500",
      bgColor: "bg-sky-50 dark:bg-teal-950/20 border-sky-200 dark:border-teal-900/40",
      badgeColor: "bg-sky-100 dark:bg-teal-900/50 text-sky-700 dark:text-teal-300",
      graphic: (
        <div className="relative w-full h-64 bg-slate-900 rounded-2xl p-6 flex flex-col items-center justify-center text-center overflow-hidden border border-slate-800 shadow-xl">
          <div className="grid grid-cols-2 gap-3 w-full max-w-sm">
            <div className="p-3 rounded-xl bg-slate-800 border border-slate-700 text-left">
              <span className="text-xs font-bold text-sky-400 block mb-1">📘 Lesson Plans</span>
              <span className="text-[10px] text-slate-400">Editable DOCX</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-800 border border-slate-700 text-left">
              <span className="text-xs font-bold text-teal-400 block mb-1">📙 Scheme of Work</span>
              <span className="text-[10px] text-slate-400">PDF + Excel</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-800 border border-slate-700 text-left">
              <span className="text-xs font-bold text-amber-400 block mb-1">📚 Workbooks</span>
              <span className="text-[10px] text-slate-400">Printable Packs</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-800 border border-slate-700 text-left">
              <span className="text-xs font-bold text-purple-400 block mb-1">📝 Assessments</span>
              <span className="text-[10px] text-slate-400">With Rubrics</span>
            </div>
          </div>
          <p className="text-xs text-emerald-400 font-semibold mt-4 flex items-center gap-1">
            <CheckCircle2 className="w-4 h-4" /> Download Completed in 1.2 seconds
          </p>
        </div>
      ),
    },
    {
      id: 4,
      tag: "The Experience",
      title: "Teacher teaches confidently in classroom",
      subtitle: "Structured activities, technology integration, interactive charts & happy students.",
      icon: Smile,
      color: "from-teal-500 to-emerald-500",
      bgColor: "bg-teal-50 dark:bg-emerald-950/20 border-teal-200 dark:border-emerald-900/40",
      badgeColor: "bg-teal-100 dark:bg-emerald-900/50 text-teal-700 dark:text-emerald-300",
      graphic: (
        <div className="relative w-full h-64 bg-slate-900 rounded-2xl p-6 flex flex-col items-center justify-center text-center overflow-hidden border border-slate-800 shadow-xl">
          <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mb-3">
            <Laptop className="w-8 h-8 text-emerald-400" />
          </div>
          <h4 className="text-sm font-bold text-white mb-1">Interactive Digital Classroom</h4>
          <p className="text-xs text-slate-400 max-w-xs mb-3">
            Clear learning objectives on board, step-by-step group work, and maximum student participation.
          </p>
          <div className="flex items-center gap-2 text-xs text-emerald-400 font-semibold bg-emerald-950/60 px-3 py-1.5 rounded-full border border-emerald-800">
            <Users className="w-3.5 h-3.5" /> 100% Student Classroom Engagement
          </div>
        </div>
      ),
    },
    {
      id: 5,
      tag: "The Outcome",
      title: "Students perform better and achieve results",
      subtitle: "Measurable academic growth, higher test scores, and confident learners.",
      icon: Award,
      color: "from-amber-500 to-emerald-500",
      bgColor: "bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/40",
      badgeColor: "bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300",
      graphic: (
        <div className="relative w-full h-64 bg-slate-900 rounded-2xl p-6 flex flex-col justify-center overflow-hidden border border-slate-800 shadow-xl">
          <div className="grid grid-cols-2 gap-3 mb-2">
            <div className="p-3 rounded-xl bg-slate-800 border border-slate-700 text-center">
              <span className="text-2xl font-black text-emerald-400 block">+34%</span>
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Test Score Growth</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-800 border border-slate-700 text-center">
              <span className="text-2xl font-black text-sky-400 block">96%</span>
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Homework Mastery</span>
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-2 text-xs text-amber-300 font-semibold">
            <Award className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Top Performing Class District Award Recipient</span>
          </div>
        </div>
      ),
    },
  ];

  return (
    <section className="py-24 bg-white dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800/80 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-sky-300 text-xs font-bold uppercase tracking-wider">
            <TrendingUp className="w-3.5 h-3.5" /> The Teacher's Journey
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            From Preparation Stress to Classroom Success
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-base">
            See how EduSource transforms a teacher's daily routine in five simple visual steps.
          </p>
        </div>

        {/* Step Selector Pills */}
        <div className="flex items-center justify-center gap-2 overflow-x-auto pb-4 mb-10 no-scrollbar">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            const isActive = activeStep === idx;
            return (
              <button
                key={step.id}
                onClick={() => setActiveStep(idx)}
                id={`story-step-btn-${step.id}`}
                className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
                  isActive
                    ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-lg scale-105"
                    : "bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-blue-500/20 flex items-center justify-center text-[10px] font-bold">
                  {step.id}
                </span>
                <span>{step.tag}</span>
              </button>
            );
          })}
        </div>

        {/* Active Step Story Card Display */}
        <div className="max-w-4xl mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeStep}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className={`p-6 sm:p-10 rounded-3xl border shadow-2xl grid grid-cols-1 md:grid-cols-12 gap-8 items-center ${steps[activeStep].bgColor}`}
            >
              {/* Left Text */}
              <div className="md:col-span-6 space-y-4">
                <span className={`inline-block px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider ${steps[activeStep].badgeColor}`}>
                  Step 0{steps[activeStep].id} — {steps[activeStep].tag}
                </span>

                <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white leading-tight">
                  {steps[activeStep].title}
                </h3>

                <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
                  {steps[activeStep].subtitle}
                </p>

                <div className="pt-2 flex items-center gap-3">
                  <button
                    onClick={() => setActiveStep((prev) => (prev + 1) % steps.length)}
                    id="story-next-step-btn"
                    className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 transition-opacity flex items-center gap-2"
                  >
                    <span>Next Phase</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Right Graphic */}
              <div className="md:col-span-6">
                {steps[activeStep].graphic}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

      </div>
    </section>
  );
};
