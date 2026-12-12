import React, { useState } from "react";
import { JournalPost, PageView, ResourceCategory, ResourceItem } from "../types";
import { CATEGORIES } from "../data/categories";
import { SUBJECTS } from "../data/subjects";
import { STARTER_JOURNAL_POSTS } from "../data/journalStarterPosts";
import { sanitizeClientMediaUrl } from "../utils/resourceFile";
import { ResourceFrontPage, resourceToFrontPageProps } from "./ResourceFrontPage";
import {
  Calendar,
  BookOpen,
  CheckCircle2,
  FileText,
  Video,
  Layers,
  ShieldCheck,
  FolderKanban,
  FileEdit,
  Download,
  Users,
  GraduationCap,
  Phone,
  Mail,
  MapPin,
  ChevronDown,
  Send,
  Check,
  Quote,
  PlayCircle,
} from "lucide-react";
import heroTeacherImg from "../assets/images/hero_teacher_classroom_1796574477792.jpg";
import workbooksDeskImg from "../assets/images/showcase_workbooks_desk_1796574478230.jpg";
import studentsLearningImg from "../assets/images/showcase_students_learning_1796574478083.jpg";
import schoolLibraryImg from "../assets/images/showcase_school_library_1796574478141.jpg";
import ctaTeacherImg from "../assets/images/cta_teacher_mentoring_1796574478920.jpg";

interface HomeShowcaseSectionProps {
  setCurrentPage: (page: PageView) => void;
  resources: ResourceItem[];
  journalPosts?: JournalPost[];
  classesCount: number;
  onSelectCategory: (category: ResourceCategory) => void;
  onSelectSubject: (subjectName: string) => void;
  onSelectJournalPost?: (post: JournalPost) => void;
}

export const HomeShowcaseSection: React.FC<HomeShowcaseSectionProps> = ({
  setCurrentPage,
  resources,
  journalPosts: incomingJournalPosts = [],
  classesCount,
  onSelectCategory,
  onSelectSubject,
  onSelectJournalPost,
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [newsletterDone, setNewsletterDone] = useState(false);
  const [newsletterError, setNewsletterError] = useState<string | null>(null);

  const totalDownloads = resources.reduce((sum, r) => sum + r.downloadCount, 0);

  const getCategoryIcon = (iconName: string) => {
    switch (iconName) {
      case "Calendar":
        return <Calendar className="w-4 h-4" />;
      case "BookOpen":
        return <BookOpen className="w-4 h-4" />;
      case "CheckCircle2":
        return <CheckCircle2 className="w-4 h-4" />;
      case "FileText":
        return <FileText className="w-4 h-4" />;
      case "Video":
        return <Video className="w-4 h-4" />;
      case "Layers":
        return <Layers className="w-4 h-4" />;
      default:
        return <BookOpen className="w-4 h-4" />;
    }
  };

  // Fallback featured cards when 0 resources are published yet
  const starterPackCards: {
    category: ResourceCategory;
    title: string;
    subtitle: string;
    image: string;
    badgeBg: string;
  }[] = [
    {
      category: "Scheme of Work",
      title: "Termly Schemes of Work",
      subtitle: "Weeks 1–12 Curriculum Maps",
      image: workbooksDeskImg,
      badgeBg: "bg-[#000080]",
    },
    {
      category: "Lesson Plans",
      title: "Classroom Lesson Plans",
      subtitle: "Structured Daily Guides",
      image: heroTeacherImg,
      badgeBg: "bg-[#F5820D]",
    },
    {
      category: "Assessments",
      title: "Tests & Assessment Packs",
      subtitle: "Quizzes & Marking Schemes",
      image: studentsLearningImg,
      badgeBg: "bg-[#000099]",
    },
    {
      category: "Workbooks",
      title: "Printable Student Workbooks",
      subtitle: "Guided Practice Exercises",
      image: schoolLibraryImg,
      badgeBg: "bg-[#0F766E]",
    },
  ];

  const featuredSubjects = [
    { name: "Mathematics", code: "Core · MATH", image: studentsLearningImg },
    { name: "English Language", code: "Core · ENG", image: workbooksDeskImg },
    { name: "Integrated Science", code: "Core · SCI", image: schoolLibraryImg },
    { name: "Creative Arts", code: "Core · ART", image: heroTeacherImg },
  ];

  const termScheduleRows = [
    {
      badgeCode: "T1",
      badgeSub: "TERM",
      badgeColor: "bg-[#000080]",
      title: "Term 1 Schemes & Opening Lesson Notes",
      meta: "Weeks 1–12 · Foundational Class Packs",
      image: workbooksDeskImg,
    },
    {
      badgeCode: "T2",
      badgeSub: "TERM",
      badgeColor: "bg-[#F5820D]",
      title: "Term 2 Mid-Year Assessments & Workbooks",
      meta: "Weeks 1–12 · Formative Checks & Practice",
      image: studentsLearningImg,
    },
    {
      badgeCode: "T3",
      badgeSub: "TERM",
      badgeColor: "bg-[#000080]",
      title: "Term 3 Revision Guides & Exam Prep",
      meta: "Weeks 1–12 · Past Papers & Summaries",
      image: schoolLibraryImg,
    },
  ];

  const publishedJournalPosts = incomingJournalPosts.filter((p) => p.status === "published");
  const displayJournalPosts = (
    publishedJournalPosts.length > 0 ? publishedJournalPosts : STARTER_JOURNAL_POSTS
  ).slice(0, 3);

  const faqs = [
    {
      q: "How do teachers access uploaded resources?",
      a: "Sign in as a Teacher to open the Teacher Page, where all resources published by Admin appear organized with their front pages ready to preview or download.",
    },
    {
      q: "How are classes, terms, and subjects organized?",
      a: "Admins create classes, select Term 1, Term 2, or Term 3 for each class, assign subjects, and upload materials directly into each class.",
    },
    {
      q: "Why do resource counters start at 0?",
      a: "All library and category counters accurately reflect live materials and remain at 0 until Admin publishes or approves resources.",
    },
    {
      q: "How do Admin and Teacher logins work?",
      a: "Both Admins and Teachers sign in from the same Sign In screen—your credentials automatically open either the Admin Page or the Teacher Page.",
    },
  ];

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newsletterEmail.trim();
    if (!trimmed || isSubscribing) return;
    setIsSubscribing(true);
    setNewsletterError(null);
    try {
      const resp = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });
      const data = await resp.json().catch(() => null);
      if (!resp.ok) {
        setNewsletterError(data?.error || "Unable to subscribe right now.");
      } else {
        setNewsletterDone(true);
        setNewsletterEmail("");
        setTimeout(() => setNewsletterDone(false), 4000);
      }
    } catch {
      setNewsletterError("Network error while subscribing.");
    } finally {
      setIsSubscribing(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-950">
      {/* BAND 1: FEATURED RESOURCES (4-Card Row) */}
      <section className="py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center max-w-xl mx-auto space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Featured Resources
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Discover verified teaching materials organized across classes, terms, and core curriculum models.
            </p>
          </div>

          {resources.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {resources.slice(0, 4).map((res) => (
                <div
                  key={res.id}
                  onClick={() => setCurrentPage("resources")}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") setCurrentPage("resources");
                  }}
                  className="cursor-pointer rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md transition-shadow overflow-hidden flex flex-col justify-between"
                >
                  <div className="p-3 pb-0">
                    <ResourceFrontPage {...resourceToFrontPageProps(res)} compact />
                  </div>
                  <div className="p-4 space-y-2">
                    <p className="text-[11px] font-semibold text-[#000080] dark:text-sky-400">
                      {res.category}
                    </p>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                      {res.title}
                    </h3>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <span className="truncate">
                        {res.className ? `${res.className} · ${res.term || "Term 1"}` : res.subject}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-200">
                        {res.fileType}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {starterPackCards.map((card) => {
                const count = resources.filter((r) => r.category === card.category).length;
                return (
                  <button
                    key={card.category}
                    type="button"
                    onClick={() => onSelectCategory(card.category)}
                    className="text-left rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md transition-shadow overflow-hidden flex flex-col justify-between group"
                  >
                    <div className="relative h-40 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <img
                        src={card.image}
                        alt={card.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        loading="lazy"
                      />
                      <span
                        className={`absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded text-[10px] font-bold text-white ${card.badgeBg}`}
                      >
                        {card.category}
                      </span>
                    </div>
                    <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-[#000080] dark:group-hover:text-sky-400 transition-colors">
                          {card.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          {card.subtitle}
                        </p>
                      </div>
                      <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                        <span className="font-bold font-mono tabular-nums text-[#000080] dark:text-sky-400">
                          {count} Uploaded
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          Open Model
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex justify-center pt-1">
            <button
              onClick={() => setCurrentPage("resources")}
              className="px-6 py-2.5 rounded-lg bg-[#000080] hover:bg-[#000066] text-white text-xs font-semibold transition-colors"
            >
              View All Resources
            </button>
          </div>
        </div>
      </section>

      {/* BAND 2: RESOURCE CATEGORIES (LEFT) + WHY CHOOSE US & PORTRAIT (RIGHT) */}
      <section className="py-12 bg-[#F8FAFC] dark:bg-slate-900/40 border-y border-slate-200/70 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left: Resource Categories 2x3 Grid */}
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Resource Categories
                </h2>
                <button
                  onClick={() => setCurrentPage("services")}
                  className="text-xs font-semibold text-[#000080] dark:text-sky-400 hover:underline"
                >
                  View All
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {CATEGORIES.map((cat) => {
                  const count = resources.filter(
                    (r) => r.category === cat.id || r.category === cat.title
                  ).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => onSelectCategory(cat.id)}
                      id={`category-card-${cat.id.toLowerCase().replace(/\s+/g, "-")}`}
                      className="text-left p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#000080] dark:hover:border-sky-400 transition-colors flex items-center gap-3"
                    >
                      <div className="w-9 h-9 rounded-lg bg-[#ECECFF] dark:bg-blue-950/60 text-[#000080] dark:text-sky-400 flex items-center justify-center shrink-0">
                        {getCategoryIcon(cat.iconName)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {cat.title}
                        </p>
                        <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {count} {count === 1 ? "Item" : "Items"}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Why Choose Us + Framed Portrait */}
            <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-7 space-y-4">
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Why Choose Us
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#ECECFF] dark:bg-blue-950/70 text-[#000080] dark:text-sky-400 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                        Admin Verified
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">
                        Every resource is checked by Admin before teachers view it.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#ECECFF] dark:bg-blue-950/70 text-[#000080] dark:text-sky-400 flex items-center justify-center shrink-0">
                      <FolderKanban className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                        Class & Term Structure
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">
                        Organized neatly across Term 1, Term 2, and Term 3.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#ECECFF] dark:bg-blue-950/70 text-[#000080] dark:text-sky-400 flex items-center justify-center shrink-0">
                      <FileEdit className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                        Front Page Covers
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">
                        Every uploaded file carries a clean custom front page.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#ECECFF] dark:bg-blue-950/70 text-[#000080] dark:text-sky-400 flex items-center justify-center shrink-0">
                      <Download className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                        Instant Downloads
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">
                        Preview and download classroom files in seconds.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="md:col-span-5 relative flex justify-center">
                <div className="relative w-56 sm:w-full max-w-[240px]">
                  <div className="aspect-[4/5] rounded-2xl overflow-hidden border-2 border-white dark:border-slate-800 shadow-lg bg-slate-200 dark:bg-slate-800">
                    <img
                      src={ctaTeacherImg}
                      alt="Educators reviewing printed curriculum binder"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 shadow-md absolute -bottom-3 -right-2 text-center">
                    <p className="text-sm font-extrabold font-mono text-[#000080] dark:text-sky-400">
                      Term 1–3
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      Class Organized
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* BAND 3: ROYAL BLUE 4-METRIC BAR */}
          <div className="rounded-2xl bg-[#000080] text-white py-6 px-6 sm:px-10 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex items-center gap-3">
              <FileText className="w-7 h-7 text-sky-300 shrink-0" />
              <div>
                <p className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums leading-none">
                  {resources.length}
                </p>
                <p className="text-xs text-slate-300 mt-1">Published Resources</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <GraduationCap className="w-7 h-7 text-sky-300 shrink-0" />
              <div>
                <p className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums leading-none">
                  {classesCount}
                </p>
                <p className="text-xs text-slate-300 mt-1">Managed Classes</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <BookOpen className="w-7 h-7 text-sky-300 shrink-0" />
              <div>
                <p className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums leading-none">
                  {SUBJECTS.length}
                </p>
                <p className="text-xs text-slate-300 mt-1">Curriculum Subjects</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Users className="w-7 h-7 text-sky-300 shrink-0" />
              <div>
                <p className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums leading-none">
                  {totalDownloads}
                </p>
                <p className="text-xs text-slate-300 mt-1">Total Downloads</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 4: CORE SUBJECTS (LEFT) + ACADEMIC TERM SCHEDULE (RIGHT) */}
      <section className="py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Left: 4 Core Subjects with Real Pictures */}
            <div className="lg:col-span-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Core Subjects
                </h2>
                <button
                  onClick={() => setCurrentPage("subjects")}
                  className="text-xs font-semibold text-[#000080] dark:text-sky-400 hover:underline"
                >
                  View All
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                {featuredSubjects.map((subj) => {
                  const subjCount = resources.filter(
                    (r) => r.subject.toLowerCase() === subj.name.toLowerCase()
                  ).length;
                  const idSlug = subj.name.toLowerCase().replace(/\s+/g, "-");

                  return (
                    <button
                      key={subj.name}
                      type="button"
                      id={`subject-card-${idSlug}`}
                      onClick={() => onSelectSubject(subj.name)}
                      className="text-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#000080] overflow-hidden transition-colors group"
                    >
                      <div className="aspect-[4/3] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <img
                          src={subj.image}
                          alt={subj.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          loading="lazy"
                        />
                      </div>
                      <div className="p-2.5 space-y-1">
                        <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {subj.name}
                        </h3>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          {subj.code}
                        </p>
                        <p className="text-[11px] font-mono tabular-nums font-semibold text-[#000080] dark:text-sky-400">
                          <span>{subjCount}</span> Resources
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Academic Term Schedule */}
            <div className="lg:col-span-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Academic Term Packs
                </h2>
                <button
                  onClick={() => setCurrentPage("services")}
                  className="text-xs font-semibold text-[#000080] dark:text-sky-400 hover:underline"
                >
                  View All
                </button>
              </div>

              <div className="space-y-3">
                {termScheduleRows.map((row) => (
                  <button
                    key={row.badgeCode}
                    type="button"
                    onClick={() => setCurrentPage("services")}
                    className="w-full text-left p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#000080] transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-12 h-12 rounded-lg ${row.badgeColor} text-white flex flex-col items-center justify-center shrink-0`}
                      >
                        <span className="text-sm font-extrabold leading-none">
                          {row.badgeCode}
                        </span>
                        <span className="text-[9px] font-semibold opacity-85 mt-0.5">
                          {row.badgeSub}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                          {row.title}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                          {row.meta}
                        </p>
                      </div>
                    </div>

                    <div className="w-20 h-12 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0 hidden sm:block">
                      <img
                        src={row.image}
                        alt={row.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 5: 3-COLUMN BOTTOM GRID (OVERVIEW | JOURNAL | FAQ) */}
      <section className="py-12 bg-[#F8FAFC] dark:bg-slate-900/40 border-t border-slate-200/70 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Col 1: Teacher Portal Overview */}
            <div className="lg:col-span-4 space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Built for Teachers
              </h2>
              <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                <Quote className="w-6 h-6 text-slate-300 dark:text-blue-800" />
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Admin organizes each class by term and subject, attaches a dedicated front page to every upload, and publishes straight to the Teacher Page for classroom use.
                </p>
                <div className="flex items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <img
                    src={heroTeacherImg}
                    alt="Classroom teacher"
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-full object-cover"
                    loading="lazy"
                  />
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      Teacher Resource Portal
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Admin-Published Materials Only
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Col 2: From Our Journal */}
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  From Our Journal
                </h2>
                <button
                  onClick={() => setCurrentPage("blog")}
                  className="text-xs font-semibold text-[#000080] dark:text-sky-400 hover:underline"
                >
                  View All
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {displayJournalPosts.map((post, idx) => {
                  const safeCover = sanitizeClientMediaUrl(post.coverImageUrl);
                  const badgeColor =
                    idx % 3 === 0 ? "bg-[#000080]" : idx % 3 === 1 ? "bg-[#F5820D]" : "bg-teal-600";

                  return (
                    <button
                      key={post.id}
                      type="button"
                      onClick={() => {
                        if (onSelectJournalPost) {
                          onSelectJournalPost(post);
                        } else {
                          setCurrentPage("blog");
                        }
                      }}
                      className="text-left rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden hover:border-[#000080] transition-colors flex flex-col"
                    >
                      <div className="relative aspect-[4/3] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        {safeCover ? (
                          <img
                            src={safeCover}
                            alt={post.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-[#000080] to-slate-900 flex items-center justify-center text-white/80">
                            <BookOpen className="w-6 h-6" />
                          </div>
                        )}
                        {post.videoUrl && (
                          <span className="absolute bottom-1.5 right-1.5 p-1 rounded bg-slate-950/80 text-white">
                            <PlayCircle className="w-3 h-3 text-[#F5820D]" />
                          </span>
                        )}
                      </div>
                      <div className="p-2.5 space-y-1 flex-1 flex flex-col justify-between">
                        <div>
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold text-white ${badgeColor}`}
                          >
                            {post.category}
                          </span>
                          <h3 className="text-[11px] font-bold text-slate-900 dark:text-white line-clamp-2 mt-1 leading-snug">
                            {post.title}
                          </h3>
                        </div>
                        <p className="text-[10px] font-mono text-slate-400">{post.createdAt}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Col 3: Frequently Asked Questions */}
            <div className="lg:col-span-4 space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Frequently Asked Questions
              </h2>

              <div className="space-y-2.5">
                {faqs.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={item.q}
                      className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full px-4 py-3 text-left flex items-center justify-between gap-2 text-xs font-bold text-slate-900 dark:text-white"
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-3 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* BAND 6: NEWSLETTER BAR + 3 CONTACT INFO ITEMS */}
          <div className="space-y-8 pt-2">
            <div className="rounded-2xl bg-[#000080] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-1">
                <h2 className="text-lg sm:text-xl font-extrabold">
                  Stay Updated With EduSource
                </h2>
                <p className="text-xs text-slate-300">
                  Receive notifications when new class schemes and term packs are published.
                </p>
              </div>

              <div className="flex-1 max-w-lg space-y-2">
                <form
                  onSubmit={handleNewsletter}
                  className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
                >
                  <input
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => {
                      setNewsletterEmail(e.target.value);
                      if (newsletterError) setNewsletterError(null);
                    }}
                    placeholder="Enter your school email address"
                    className="flex-1 px-4 py-2.5 rounded-lg bg-white text-slate-900 placeholder-slate-400 text-xs focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={isSubscribing}
                    className="px-5 py-2.5 rounded-lg bg-[#F5820D] hover:bg-[#D97208] disabled:opacity-70 text-white font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                  >
                    {isSubscribing ? (
                      <span>Subscribing...</span>
                    ) : newsletterDone ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Subscribed
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" /> Subscribe
                      </>
                    )}
                  </button>
                </form>
                {newsletterError && (
                  <p className="text-[11px] font-medium text-amber-200">{newsletterError}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-4xl mx-auto text-xs">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#ECECFF] dark:bg-slate-800 text-[#000080] dark:text-sky-400 flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">Call Us</p>
                  <p className="text-slate-500 dark:text-slate-400 font-mono">+1 (800) 555-4321</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#ECECFF] dark:bg-slate-800 text-[#000080] dark:text-sky-400 flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">Email Us</p>
                  <p className="text-slate-500 dark:text-slate-400">support@edusource.org</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#ECECFF] dark:bg-slate-800 text-[#000080] dark:text-sky-400 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">Visit Us</p>
                  <p className="text-slate-500 dark:text-slate-400">Education Center, Accra & SF</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
