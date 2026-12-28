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
  currentPage: PageView;
  setCurrentPage: (page: PageView) => void;
  onOpenAuth?: (mode: "login" | "register") => void;
}

export const Footer: React.FC<FooterProps> = ({
  currentPage,
  setCurrentPage,
  onOpenAuth,
}) => {
  const { user, isAdminVerified, openAuthModal } = useAuth();

  const navigate = (page: PageView) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSignIn = () => {
    if (onOpenAuth) onOpenAuth("login");
    else openAuthModal();
  };

  const linkClass = (page: PageView) =>
    `inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
      currentPage === page
        ? "text-amber-400 font-semibold"
        : "text-slate-400 hover:text-white"
    }`;

  const quickLinks: { label: string; page: PageView }[] = [
    { label: "Home", page: "home" },
    { label: "About Us", page: "about" },
    { label: "Services", page: "services" },
    { label: "Journal", page: "blog" },
    { label: "Contact Us", page: "contact" },
  ];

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
              onClick={() => navigate("home")}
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
            <ul className="space-y-2 text-xs">
              {quickLinks.map((item) => (
                <li key={item.page}>
                  <button
                    type="button"
                    id={`footer-link-${item.page}`}
                    aria-current={currentPage === item.page ? "page" : undefined}
                    onClick={() => navigate(item.page)}
                    className={linkClass(item.page)}
                  >
                    <span>{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Resources & Portals */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Portals &amp; Catalog</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <button
                  type="button"
                  id="footer-link-resources"
                  aria-current={currentPage === "resources" ? "page" : undefined}
                  onClick={() => navigate("resources")}
                  className={linkClass("resources")}
                >
                  Resource Library
                </button>
              </li>
              <li>
                <button
                  type="button"
                  id="footer-link-subjects"
                  aria-current={currentPage === "subjects" ? "page" : undefined}
                  onClick={() => navigate("subjects")}
                  className={linkClass("subjects")}
                >
                  Subject Catalog
                </button>
              </li>
              {user?.role === "teacher" && (
                <li>
                  <button
                    type="button"
                    id="footer-link-teacher-dashboard"
                    aria-current={currentPage === "teacher-dashboard" ? "page" : undefined}
                    onClick={() => navigate("teacher-dashboard")}
                    className={linkClass("teacher-dashboard")}
                  >
                    Teacher Page
                  </button>
                </li>
              )}
              {isAdminVerified && (
                <li>
                  <button
                    type="button"
                    id="footer-link-admin-dashboard"
                    aria-current={currentPage === "admin-dashboard" ? "page" : undefined}
                    onClick={() => navigate("admin-dashboard")}
                    className={linkClass("admin-dashboard")}
                  >
                    Admin Page
                  </button>
                </li>
              )}
              {!user && (
                <li>
                  <button
                    type="button"
                    id="footer-link-sign-in"
                    onClick={handleSignIn}
                    className="text-slate-400 hover:text-white transition-colors cursor-pointer"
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
