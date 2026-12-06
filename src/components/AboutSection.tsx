import React from "react";
import { BookOpen, Users, Award, ShieldCheck, Heart } from "lucide-react";

export const AboutSection: React.FC = () => {
  return (
    <div className="py-20 bg-white dark:bg-slate-950 min-h-screen">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        
        {/* Hero Banner */}
        <div className="text-center space-y-4">
          <span className="text-xs font-extrabold uppercase tracking-widest text-blue-600 dark:text-sky-400">
            About EduSource
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight">
            Building the Netflix of Educational Resources
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-base max-w-2xl mx-auto leading-relaxed">
            EduSource was founded by experienced educators to eliminate late-night lesson planning stress, ensuring every teacher has instant access to world-class teaching materials.
          </p>
        </div>

        {/* Mission Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-600 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Curriculum Rigor</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Every document on EduSource undergoes rigorous peer review by curriculum specialists before publication.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Teacher Empowerment</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              We return up to 15 hours of personal time every week back to teachers so they can focus on what matters most: inspiring students.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-600 flex items-center justify-center">
              <Heart className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Global Impact</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Serving classrooms across 45 nations, connecting educators across urban, rural, and international school settings.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};
