import React from "react";
import { GraduationCap } from "lucide-react";
import { PageView } from "../types";
import { useAuth } from "../context/AuthContext";
import heroTeacherImg from "../assets/images/hero_teacher_classroom_1796574477792.jpg";
import workbooksDeskImg from "../assets/images/showcase_workbooks_desk_1796574478230.jpg";
import studentsLearningImg from "../assets/images/showcase_students_learning_1796574478083.jpg";
import schoolLibraryImg from "../assets/images/showcase_school_library_1796574478141.jpg";
import ctaTeacherImg from "../assets/images/cta_teacher_mentoring_1796574478920.jpg";

interface FooterProps {
  setCurrentPage: (page: PageView) => void;
}

export const Footer: React.FC<FooterProps> = ({ setCurrentPage }) => {
  const { user, isAdminVerified, openAuthModal } = useAuth();

  const galleryImages = [
    { src: heroTeacherImg, alt: "Teacher preparing lesson notes" },
    { src: workbooksDeskImg, alt: "Printed school workbooks and binders" },
    { src: studentsLearningImg, alt: "Students in morning class" },
    { src: schoolLibraryImg, alt: "School library bookshelves" },
    { src: ctaTeacherImg, alt: "Educators reviewing curriculum" },
    { src: workbooksDeskImg, alt: "Term planning materials" },
  ];

  return (
    <footer className="relative bg-[#050D1E] text-slate-300 pt-14 pb-8 border-t border-white/[0.08] overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 edu-dot-pattern opacity-20 pointer-events-none" />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-10 border-b border-white/[0.08]">
          {/* Col 1: Brand */}
          <div className="lg:col-span-4 space-y-3">
            <button
              type="button"
              onClick={() => setCurrentPage("home")}
              aria-label="EduSource Home"
              className="inline-flex items-center gap-2.5 group focus:outline-none cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center group-hover:bg-white/15 group-hover:scale-105 transition-all">
                <GraduationCap className="w-5 h-5 text-amber-400" />
              </div>
              <span className="text-xl font-extrabold tracking-tight text-white">
                EduSource<span className="text-amber-500">.</span>
              </span>
            </button>
            <p className="text-xs text-slate-400 leading-relaxed max-w-xs">
              Empowering educators with verified Schemes of Work, Lesson Plans, Assessments, Workbooks, Teaching Videos, and Revision Guides arranged by class and term.
            </p>
          </div>

          {/* Col 2: Quick Links */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Quick Links</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <button onClick={() => setCurrentPage("home")} className="hover:text-white transition-colors">
                  Home
                </button>
              </li>
              <li>
                <button onClick={() => setCurrentPage("about")} className="hover:text-white transition-colors">
                  About Us
                </button>
              </li>
              <li>
                <button onClick={() => setCurrentPage("services")} className="hover:text-white transition-colors">
                  Services
                </button>
              </li>
              <li>
                <button onClick={() => setCurrentPage("blog")} className="hover:text-white transition-colors">
                  Journal
                </button>
              </li>
              <li>
                <button onClick={() => setCurrentPage("contact")} className="hover:text-white transition-colors">
                  Contact Us
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Resources & Portals */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Portals & Catalog</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <button onClick={() => setCurrentPage("resources")} className="hover:text-white transition-colors">
                  Resource Library
                </button>
              </li>
              <li>
                <button onClick={() => setCurrentPage("subjects")} className="hover:text-white transition-colors">
                  Subject Catalog
                </button>
              </li>
              {user?.role === "teacher" && (
                <li>
                  <button
                    onClick={() => setCurrentPage("teacher-dashboard")}
                    className="hover:text-white transition-colors"
                  >
                    Teacher Page
                  </button>
                </li>
              )}
              {isAdminVerified && (
                <li>
                  <button
                    onClick={() => setCurrentPage("admin-dashboard")}
                    className="hover:text-white transition-colors"
                  >
                    Admin Page
                  </button>
                </li>
              )}
              {!user && (
                <li>
                  <button
                    onClick={() => openAuthModal()}
                    className="hover:text-white transition-colors"
                  >
                    Sign In
                  </button>
                </li>
              )}
            </ul>
          </div>

          {/* Col 4: Gallery Strip matching reference */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Gallery</h4>
            <div className="grid grid-cols-3 gap-2">
              {galleryImages.map((img, i) => (
                <div
                  key={i}
                  className="aspect-[4/3] rounded-md overflow-hidden border border-slate-700/70 bg-slate-800"
                >
                  <img
                    src={img.src}
                    alt={img.alt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p>© {new Date().getFullYear()} EduSource. All Rights Reserved.</p>
          <p>Organized Curriculum Materials for Schools & Teachers</p>
        </div>
      </div>
    </footer>
  );
};
