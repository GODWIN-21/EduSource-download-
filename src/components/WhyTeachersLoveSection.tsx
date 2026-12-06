import React from "react";
import { motion } from "motion/react";
import {
  DownloadCloud,
  CheckCircle2,
  FileEdit,
  Printer,
  Cloud,
  Smartphone,
  Sparkles,
  WifiOff,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";

export const WhyTeachersLoveSection: React.FC = () => {
  const features = [
    {
      title: "Instant Downloads",
      description: "One-click downloads for PDF, DOCX, and PPTX formats without waiting times.",
      icon: DownloadCloud,
      color: "text-blue-600 dark:text-sky-400 bg-blue-100 dark:bg-blue-950/60",
    },
    {
      title: "Curriculum Aligned",
      description: "Mapped directly to national, Cambridge, IB, and Common Core learning outcomes.",
      icon: CheckCircle2,
      color: "text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/60",
    },
    {
      title: "Editable Documents",
      description: "Customize lesson plans, names, dates, and worksheets to suit your exact class.",
      icon: FileEdit,
      color: "text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-950/60",
    },
    {
      title: "Printable Resources",
      description: "High-resolution classroom-ready worksheets, flashcards, and assessment papers.",
      icon: Printer,
      color: "text-teal-600 dark:text-teal-400 bg-teal-100 dark:bg-teal-950/60",
    },
    {
      title: "Cloud Access",
      description: "Store your saved teaching bundles safely in your EduSource cloud drive.",
      icon: Cloud,
      color: "text-sky-600 dark:text-sky-400 bg-sky-100 dark:bg-sky-950/60",
    },
    {
      title: "Mobile Friendly",
      description: "Browse, preview, and download resources seamlessly on phone, tablet, or PC.",
      icon: Smartphone,
      color: "text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-950/60",
    },
    {
      title: "AI Recommendations",
      description: "Smart AI suggestions matching your current subject, topic, and grade level.",
      icon: Sparkles,
      color: "text-yellow-600 dark:text-yellow-400 bg-yellow-100 dark:bg-yellow-950/60",
    },
    {
      title: "Offline Downloads",
      description: "Save materials directly to your offline storage for remote school zones.",
      icon: WifiOff,
      color: "text-indigo-600 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-950/60",
    },
    {
      title: "Secure Storage",
      description: "Bank-grade encryption protecting all your uploaded contributions and files.",
      icon: ShieldCheck,
      color: "text-rose-600 dark:text-rose-400 bg-rose-100 dark:bg-rose-950/60",
    },
    {
      title: "Regular Updates",
      description: "Fresh schemes of work and termly mock exam sets uploaded every week.",
      icon: RefreshCw,
      color: "text-orange-600 dark:text-orange-400 bg-orange-100 dark:bg-orange-950/60",
    },
  ];

  return (
    <section className="py-20 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-200/80 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-16">
          <span className="text-xs font-extrabold uppercase tracking-widest text-blue-600 dark:text-sky-400">
            Platform Advantages
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Why Teachers Love EduSource
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-sm">
            Designed specifically by master educators to save time, elevate teaching quality, and reduce workload.
          </p>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {features.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: idx * 0.04 }}
                whileHover={{ y: -4 }}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-xl transition-all duration-300 space-y-3"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${feat.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {feat.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {feat.description}
                </p>
              </motion.div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
