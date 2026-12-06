import React from "react";
import { Users, FileText, Award, ShieldCheck } from "lucide-react";

interface StatsSectionProps {
  resourceCount?: number;
}

export const StatsSection: React.FC<StatsSectionProps> = ({ resourceCount = 0 }) => {
  return (
    <section className="bg-[#2563EB] text-white py-4 px-4 sm:px-8 lg:px-12 shadow-inner">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-8 sm:gap-12">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-blue-200" />
            <div>
              <span className="text-base sm:text-lg font-extrabold tracking-tight">Active</span>
              <span className="text-[10px] sm:text-xs uppercase opacity-80 font-semibold tracking-wider block -mt-1">
                Teachers Portal
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-blue-200" />
            <div>
              <span className="text-base sm:text-lg font-extrabold tracking-tight">{resourceCount}</span>
              <span className="text-[10px] sm:text-xs uppercase opacity-80 font-semibold tracking-wider block -mt-1">
                Vetted Resources
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-blue-200" />
            <div>
              <span className="text-base sm:text-lg font-extrabold tracking-tight">100%</span>
              <span className="text-[10px] sm:text-xs uppercase opacity-80 font-semibold tracking-wider block -mt-1">
                Verified System
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[10px] sm:text-xs font-bold tracking-widest opacity-90 uppercase bg-blue-700/50 px-3.5 py-1.5 rounded-full border border-blue-400/30">
          <ShieldCheck className="w-4 h-4 text-emerald-300" />
          <span>Curriculum Approved</span>
        </div>
      </div>
    </section>
  );
};

