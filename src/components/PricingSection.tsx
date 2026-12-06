import React, { useState } from "react";
import { Check, Sparkles, Zap, Shield, HelpCircle } from "lucide-react";

export const PricingSection: React.FC = () => {
  const [isAnnual, setIsAnnual] = useState(true);

  return (
    <section className="py-24 bg-white dark:bg-slate-950 relative border-t border-slate-100 dark:border-slate-800" id="pricing-plans-section">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-12">
          <span className="text-xs font-extrabold uppercase tracking-widest text-blue-600 dark:text-sky-400">
            Simple, Transparent Plans
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Invest in Your Teaching Efficiency
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-sm">
            Access verified curriculum-aligned materials and termly resource packs. No hidden fees.
          </p>

          {/* Monthly / Annual Toggle */}
          <div className="pt-4 flex items-center justify-center gap-3">
            <span className={`text-xs font-bold ${!isAnnual ? "text-slate-900 dark:text-white" : "text-slate-400"}`}>
              Monthly
            </span>
            <button
              onClick={() => setIsAnnual(!isAnnual)}
              id="pricing-billing-toggle"
              className="w-14 h-8 rounded-full bg-slate-200 dark:bg-slate-800 p-1 relative transition-colors"
            >
              <div
                className={`w-6 h-6 rounded-full bg-blue-600 transition-transform ${
                  isAnnual ? "translate-x-6" : "translate-x-0"
                }`}
              />
            </button>
            <span className={`text-xs font-bold flex items-center gap-1 ${isAnnual ? "text-slate-900 dark:text-white" : "text-slate-400"}`}>
              <span>Annual Billing</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 text-[10px] font-black">
                Save 25%
              </span>
            </span>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto items-stretch">
          
          {/* FREE TIER */}
          <div className="p-8 rounded-3xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Free Starter</span>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white">Individual Teacher</h3>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-black text-slate-900 dark:text-white">$0</span>
                <span className="text-xs text-slate-500 font-semibold">/ forever</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Ideal for trying out EduSource resources and browsing termly lesson plans.
              </p>

              <div className="space-y-2.5 pt-4 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500" /> 5 Free PDF Downloads / Month</div>
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500" /> Basic Search & Filter Access</div>
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500" /> Watermarked Document Previews</div>
                <div className="flex items-center gap-2 text-slate-400"><Check className="w-4 h-4 text-slate-400" /> No Editable DOCX/PPTX Formats</div>
                <div className="flex items-center gap-2 text-slate-400"><Check className="w-4 h-4 text-slate-400" /> Limited Archive Access</div>
              </div>
            </div>

            <button className="w-full py-3 rounded-2xl bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-xs hover:bg-slate-300 transition-colors">
              Get Started Free
            </button>
          </div>

          {/* PRO TEACHER (GOLD HIGHLIGHT) */}
          <div className="p-8 rounded-3xl bg-slate-900 text-white border-2 border-amber-400 shadow-2xl relative flex flex-col justify-between space-y-6 scale-105 z-10">
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-md">
              <Sparkles className="w-3.5 h-3.5 fill-slate-950" /> Most Popular Teacher Choice
            </div>

            <div className="space-y-4 pt-2">
              <span className="text-xs font-extrabold text-amber-400 uppercase tracking-wider">Pro Educator</span>
              <h3 className="text-2xl font-black text-white">Pro Teacher Pass</h3>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-black text-amber-400">{isAnnual ? "$7.50" : "$9.00"}</span>
                <span className="text-xs text-slate-300 font-semibold">/ month</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Full access to all verified files, editable documents, and termly schemes.
              </p>

              <div className="space-y-2.5 pt-4 text-xs font-semibold text-slate-200">
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-amber-400" /> <strong className="text-white">Unlimited</strong> High-Speed Downloads</div>
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-amber-400" /> Editable DOCX, PPTX & Excel Files</div>
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-amber-400" /> Full Class & Term Resource Bundles</div>
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-amber-400" /> Clean, Watermark-Free Printouts</div>
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-amber-400" /> Priority 24/7 Teacher Support</div>
              </div>
            </div>

            <button className="w-full py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20 transition-all">
              Start 14-Day Free Pro Trial
            </button>
          </div>

          {/* SCHOOL & DISTRICT */}
          <div className="p-8 rounded-3xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <span className="text-xs font-extrabold text-sky-600 uppercase tracking-wider">Institutional</span>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white">School & District</h3>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-black text-slate-900 dark:text-white">{isAnnual ? "$49" : "$59"}</span>
                <span className="text-xs text-slate-500 font-semibold">/ teacher / year</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Custom licenses for whole schools, departments, and regional school districts.
              </p>

              <div className="space-y-2.5 pt-4 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-sky-500" /> Multi-Teacher Bulk Licenses</div>
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-sky-500" /> Custom School Curriculum Mapping</div>
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-sky-500" /> School Head Dashboard & Reporting</div>
                <div className="flex items-center gap-2"><Check className="w-4 h-4 text-sky-500" /> Shared School Resource Library</div>
              </div>
            </div>

            <button className="w-full py-3 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-xs hover:opacity-90 transition-opacity">
              Contact School Sales
            </button>
          </div>

        </div>

      </div>
    </section>
  );
};
