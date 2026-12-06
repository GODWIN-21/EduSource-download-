import React from "react";
import { BookOpen, Calendar, User, ArrowRight } from "lucide-react";

export const BlogSection: React.FC = () => {
  const articles = [
    {
      id: "1",
      title: "Structuring Weekly Schemes of Work for Consistent Classroom Pacing",
      excerpt: "Practical methods for breaking termly syllabi into manageable weekly milestones, topic guides, and formative checkpoints.",
      author: "Dr. Kwesi Mensah",
      date: "May 12, 2026",
      readTime: "5 min read",
      category: "Lesson Planning",
    },
    {
      id: "2",
      title: "Designing Effective Assessments & Rubrics for the Academic Year",
      excerpt: "A clear framework for building balanced mid-term quizzes, exam papers, and transparent student marking schemes.",
      author: "Sarah Jenkins, M.Ed",
      date: "May 08, 2026",
      readTime: "7 min read",
      category: "Curriculum Design",
    },
    {
      id: "3",
      title: "10 Interactive Warm-Up Activities to Boost Engagement in Science",
      excerpt: "Transform morning classroom routines with rapid 5-minute inquiry exercises for Primary and Junior High students.",
      author: "Michael Sterling",
      date: "April 29, 2026",
      readTime: "4 min read",
      category: "Classroom Tips",
    },
  ];

  return (
    <div className="py-20 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        <div className="text-center space-y-2">
          <span className="text-xs font-extrabold uppercase tracking-widest text-blue-600 dark:text-sky-400">
            Teacher Hub & Insights
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
            EduSource Journal & Pedagogy Blog
          </h1>
          <p className="text-slate-500 text-sm max-w-lg mx-auto">
            Practical insights, teaching guides, and curriculum planning strategies written by classroom educators.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {articles.map((art) => (
            <div
              key={art.id}
              className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md hover:shadow-xl transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <span className="px-3 py-1 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-sky-300">
                  {art.category}
                </span>

                <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                  {art.title}
                </h3>

                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-3 leading-relaxed">
                  {art.excerpt}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <span>{art.author}</span>
                <span>{art.readTime}</span>
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
};
