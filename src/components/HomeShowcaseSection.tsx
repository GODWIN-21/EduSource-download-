import React, { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { JournalPost, PageView, ResourceCategory, ResourceItem } from "../types";
import { CATEGORIES } from "../data/categories";
import { SUBJECTS } from "../data/subjects";
import { STARTER_JOURNAL_POSTS } from "../data/journalStarterPosts";
import { sanitizeClientMediaUrl } from "../utils/resourceFile";
import { ResourceFrontPage, resourceToFrontPageProps } from "./ResourceFrontPage";
import { AnimatedCounter, Reveal, SpotlightCard } from "./MotionEffects";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Download,
  FileEdit,
  FileText,
  FolderKanban,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Mail,
  MapPin,
  Phone,
  PlayCircle,
  Send,
  ShieldCheck,
  Smartphone,
  Users,
  Video,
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

type LevelHubKey = "kg" | "primary" | "jhs" | "shs";
type PortalTabKey = "teachers" | "admins";

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

const LEVEL_HUBS: Record<
  LevelHubKey,
  {
    label: string;
    range: string;
    title: string;
    description: string;
    subjects: string[];
    highlights: string[];
    image: string;
  }
> = {
  kg: {
    label: "KG & Early Years",
    range: "KG 1 – KG 2",
    title: "Play-based foundational literacy, numeracy, and classroom routines.",
    description:
      "Weekly circle-time outlines, phonics starters, visual flashcards, and hands-on activity guides prepared for early childhood educators.",
    subjects: ["English Language", "Mathematics", "Creative Arts"],
    highlights: ["Weekly theme maps", "Printable visual prompts", "Parent-ready checklists"],
    image: studentsLearningImg,
  },
  primary: {
    label: "Primary",
    range: "Basic 1 – Basic 6",
    title: "Structured weekly lesson notes, exercises, and formative checks.",
    description:
      "Aligned across Term 1, Term 2, and Term 3 with clean schemes of work, guided practice workbooks, and topic tests ready for printing.",
    subjects: ["Mathematics", "English Language", "Integrated Science", "Creative Arts"],
    highlights: ["Schemes of work (Wks 1–12)", "Daily step-by-step plans", "Marking schemes included"],
    image: workbooksDeskImg,
  },
  jhs: {
    label: "JHS / BECE",
    range: "Basic 7 – Basic 9",
    title: "Targeted curriculum packs built for classroom mastery and BECE readiness.",
    description:
      "Comprehensive teaching notes, worked assessments, mock examination packs, and revision summaries structured cleanly by strand and term.",
    subjects: ["Mathematics", "Integrated Science", "English Language", "Social Studies"],
    highlights: ["BECE mock paper sets", "Detailed examiner rubrics", "Term revision guides"],
    image: schoolLibraryImg,
  },
  shs: {
    label: "SHS / WASSCE",
    range: "SHS 1 – SHS 3",
    title: "Semester plans, concept guides, and structured exam preparation.",
    description:
      "In-depth lesson plans, quantitative problem sets, essay frameworks, and past-paper walkthroughs tailored for senior secondary teachers.",
    subjects: ["Mathematics", "English Language", "Integrated Science", "Social Studies"],
    highlights: ["Semester pacing guides", "Worked WASSCE solutions", "Video walkthrough support"],
    image: heroTeacherImg,
  },
};

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Select Class & Term",
    summary: "Filter resources cleanly across Term 1, Term 2, or Term 3 and pick the class level you teach.",
    detail:
      "Every file published by Admin is tagged with its exact class, academic term, subject, and curriculum model so you find what fits this week without digging through folders.",
    badge: "Organized Structure",
    image: workbooksDeskImg,
  },
  {
    num: "02",
    title: "Browse Verified Packs",
    summary: "Review schemes, lesson plans, assessments, and workbooks approved before publishing.",
    detail:
      "Only Admin-verified resources appear in the public and Teacher catalogs, complete with file format details, download counts, and educator reviews.",
    badge: "Quality Checked",
    image: studentsLearningImg,
  },
  {
    num: "03",
    title: "Preview Front Pages",
    summary: "Inspect the custom document cover page and apply your own editable school header template.",
    detail:
      "Every uploaded resource carries a clean front page preview. Inside the Teacher Dashboard, you can customize and export printable school headers as crisp PNG images.",
    badge: "Print-Ready Covers",
    image: ctaTeacherImg,
  },
  {
    num: "04",
    title: "Download & Track Weekly",
    summary: "Save files for slow-internet days and manage your 12-week checklist and term calendar.",
    detail:
      "Install EduSource on your phone or desktop for fast offline-friendly access to your catalog metadata, saved resources, lesson checklists, and term events.",
    badge: "Weekly Workspace",
    image: schoolLibraryImg,
  },
];

export const HomeShowcaseSection: React.FC<HomeShowcaseSectionProps> = ({
  setCurrentPage,
  resources,
  journalPosts: incomingJournalPosts = [],
  classesCount,
  onSelectCategory,
  onSelectSubject,
  onSelectJournalPost,
}) => {
  const prefersReduced = useReducedMotion();
  const [levelHub, setLevelHub] = useState<LevelHubKey>("primary");
  const [portalTab, setPortalTab] = useState<PortalTabKey>("teachers");
  const [activeStep, setActiveStep] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [newsletterDone, setNewsletterDone] = useState(false);
  const [newsletterError, setNewsletterError] = useState<string | null>(null);

  const totalDownloads = resources.reduce((sum, r) => sum + r.downloadCount, 0);
  const currentHub = LEVEL_HUBS[levelHub];
  const currentStep = WORKFLOW_STEPS[activeStep];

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

  const starterPackCards: {
    category: ResourceCategory;
    title: string;
    subtitle: string;
    image: string;
    accent: string;
  }[] = [
    {
      category: "Scheme of Work",
      title: "Termly Schemes of Work",
      subtitle: "Weeks 1–12 curriculum pacing maps",
      image: workbooksDeskImg,
      accent: "text-sky-600 dark:text-sky-400",
    },
    {
      category: "Lesson Plans",
      title: "Classroom Lesson Plans",
      subtitle: "Structured daily teaching guides",
      image: heroTeacherImg,
      accent: "text-amber-600 dark:text-amber-400",
    },
    {
      category: "Assessments",
      title: "Tests & Assessment Packs",
      subtitle: "Quizzes, exams & marking schemes",
      image: studentsLearningImg,
      accent: "text-emerald-600 dark:text-emerald-400",
    },
    {
      category: "Workbooks",
      title: "Printable Student Workbooks",
      subtitle: "Guided classroom practice exercises",
      image: schoolLibraryImg,
      accent: "text-blue-600 dark:text-blue-400",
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
      badgeColor: "bg-[#0B2347]",
      title: "Term 1 Schemes & Opening Lesson Notes",
      meta: "Weeks 1–12 · Foundational Class Packs",
      image: workbooksDeskImg,
    },
    {
      badgeCode: "T2",
      badgeSub: "TERM",
      badgeColor: "bg-amber-500 text-[#061226]",
      title: "Term 2 Mid-Year Assessments & Workbooks",
      meta: "Weeks 1–12 · Formative Checks & Practice",
      image: studentsLearningImg,
    },
    {
      badgeCode: "T3",
      badgeSub: "TERM",
      badgeColor: "bg-sky-600",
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
      a: "Sign in as a Teacher to open the Teacher Page, where all Admin-published resources appear organized with front pages ready to preview or download—plus weekly checklists, a term calendar, and header templates.",
    },
    {
      q: "Can I use EduSource when school internet is slow?",
      a: "Yes. Install EduSource from the header on your phone or desktop. It caches the app shell, catalog listings, and your teacher planning workspace so saved tools remain reachable offline.",
    },
    {
      q: "How are classes, terms, and subjects organized?",
      a: "Admins create classes, choose Term 1, Term 2, or Term 3 for each class, assign subjects, and publish materials directly into each class folder.",
    },
    {
      q: "How do Admin and Teacher logins work?",
      a: "Both Admins and Teachers use the same Sign In screen—your account credentials automatically unlock either the Admin Console or the Teacher Dashboard.",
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
    <div className="bg-[#F8FAFC] dark:bg-[#050C1A] text-slate-900 dark:text-slate-100">
      {/* BAND 1: FLOATING LIVE METRICS BAR */}
      <div className="relative z-20 -mt-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal y={14}>
          <div className="rounded-2xl bg-white dark:bg-[#0B172C] border border-slate-200/90 dark:border-slate-800 shadow-xl shadow-slate-900/5 dark:shadow-black/30 p-6 sm:p-7 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white leading-none">
                  <AnimatedCounter value={resources.length} />
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Published Resources
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white leading-none">
                  <AnimatedCounter value={classesCount} />
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Managed Classes
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white leading-none">
                  <AnimatedCounter value={SUBJECTS.length} />
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Curriculum Subjects
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white leading-none">
                  <AnimatedCounter value={totalDownloads} />
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Total Downloads
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>

      {/* BAND 2: INTERACTIVE CURRICULUM LEVEL HUB SELECTOR */}
      <section className="py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">
                Curriculum Hubs
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
                Pick your teaching level and jump straight in
              </h2>
            </div>

            {/* Sliding Level Selector */}
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 self-start md:self-auto">
              {(Object.keys(LEVEL_HUBS) as LevelHubKey[]).map((key) => {
                const active = levelHub === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setLevelHub(key)}
                    className={`relative px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? "text-white"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="level-hub-pill"
                        transition={{ type: "spring", stiffness: 360, damping: 32 }}
                        className="absolute inset-0 bg-[#0B2347] dark:bg-sky-600 rounded-lg shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{LEVEL_HUBS[key].label}</span>
                  </button>
                );
              })}
            </div>
          </Reveal>

          <AnimatePresence mode="wait">
            <motion.div
              key={levelHub}
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
              className="rounded-2xl bg-white dark:bg-[#0B172C] border border-slate-200/90 dark:border-slate-800 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-xs"
            >
              <div className="lg:col-span-7 p-6 sm:p-9 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-sky-600 dark:text-sky-400">
                      {currentHub.label}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{currentHub.range}</span>
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-snug">
                    {currentHub.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                    {currentHub.description}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    {currentHub.highlights.map((item) => (
                      <div
                        key={item}
                        className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                    {currentHub.subjects.map((subj) => (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => onSelectSubject(subj)}
                        className="font-semibold text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-400 transition-colors cursor-pointer underline underline-offset-4 decoration-slate-300 dark:decoration-slate-700 hover:decoration-sky-500"
                      >
                        {subj}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setCurrentPage("resources")}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B2347] hover:bg-[#081A36] dark:bg-sky-600 dark:hover:bg-sky-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Browse Library</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <img
                  src={currentHub.image}
                  alt={currentHub.label}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#061226]/75 via-[#061226]/15 to-transparent"
                />
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between text-white">
                  <div>
                    <p className="text-xs text-sky-200 font-medium">{currentHub.range}</p>
                    <p className="text-base font-bold">{currentHub.label} Collection</p>
                  </div>
                  <span className="font-mono text-xs text-white/90 tabular-nums">
                    {resources.length} items
                  </span>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* BAND 3: FEATURED RESOURCES WITH SPOTLIGHT HOVER CARDS */}
      <section className="py-16 bg-white dark:bg-[#071022] border-y border-slate-200/70 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                Library Highlights
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Featured Resources
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-lg">
                Verified teaching packs arranged by class, academic term, and curriculum model.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCurrentPage("resources")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B2347] dark:text-sky-400 hover:underline self-start sm:self-auto cursor-pointer whitespace-nowrap"
            >
              <span>View All Resources</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </Reveal>

          {resources.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {resources.slice(0, 4).map((res, idx) => (
                <Reveal key={res.id} delay={idx * 0.05}>
                  <SpotlightCard
                    onClick={() => setCurrentPage("resources")}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") setCurrentPage("resources");
                    }}
                    className="h-full cursor-pointer rounded-2xl bg-[#F8FAFC] dark:bg-[#0B172C] border border-slate-200 dark:border-slate-800 hover:border-sky-400/70 dark:hover:border-sky-500/60 shadow-xs hover:shadow-lg flex flex-col justify-between transition-all"
                  >
                    <div className="p-3 pb-0">
                      <ResourceFrontPage {...resourceToFrontPageProps(res)} compact />
                    </div>
                    <div className="p-4 space-y-2">
                      <p className="text-xs text-sky-600 dark:text-sky-400 font-semibold">
                        {res.category}
                      </p>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                        {res.title}
                      </h3>
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-2.5 border-t border-slate-200/70 dark:border-slate-800">
                        <span className="truncate">
                          {res.className ? `${res.className} · ${res.term || "Term 1"}` : res.subject}
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-200">
                          {res.fileType}
                        </span>
                      </div>
                    </div>
                  </SpotlightCard>
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {starterPackCards.map((card, idx) => {
                const count = resources.filter((r) => r.category === card.category).length;
                return (
                  <Reveal key={card.category} delay={idx * 0.05}>
                    <SpotlightCard
                      onClick={() => onSelectCategory(card.category)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") onSelectCategory(card.category);
                      }}
                      className="h-full cursor-pointer text-left rounded-2xl bg-[#F8FAFC] dark:bg-[#0B172C] border border-slate-200 dark:border-slate-800 hover:border-sky-400/70 dark:hover:border-sky-500/60 shadow-xs hover:shadow-lg flex flex-col justify-between group transition-all"
                    >
                      <div className="relative aspect-[4/3] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <img
                          src={card.image}
                          alt={card.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          loading="lazy"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent opacity-70"
                        />
                      </div>
                      <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                        <div>
                          <p className={`text-[11px] font-semibold ${card.accent}`}>
                            {card.category}
                          </p>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                            {card.title}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                            {card.subtitle}
                          </p>
                        </div>
                        <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between text-xs">
                          <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                            {count} published
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-[#0B2347] dark:text-sky-400">
                            Open <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    </SpotlightCard>
                  </Reveal>
                );
              })}
            </div>
          )}

          {/* Compact Resource Categories Row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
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
                  className="text-left p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B172C] border border-slate-200/80 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-500 hover:-translate-y-0.5 transition-all flex items-center gap-3 cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400 flex items-center justify-center shrink-0">
                    {getCategoryIcon(cat.iconName)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {cat.title}
                    </p>
                    <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {count} items
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* BAND 4: AUDIENCE SPLIT BENTO (TEACHERS vs ADMINISTRATORS) */}
      <section className="py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">
                Built for Both Roles
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight [text-wrap:balance]">
                One platform, dedicated workspaces
              </h2>
            </div>

            <div className="inline-flex items-center p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 self-start md:self-auto">
              {(
                [
                  { id: "teachers", label: "Teacher Workspace" },
                  { id: "admins", label: "Admin Console" },
                ] as const
              ).map((tab) => {
                const active = portalTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPortalTab(tab.id)}
                    className={`relative px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? "text-white"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="portal-split-pill"
                        transition={{ type: "spring", stiffness: 360, damping: 32 }}
                        className="absolute inset-0 bg-[#0B2347] dark:bg-sky-600 rounded-lg"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </Reveal>

          <AnimatePresence mode="wait">
            {portalTab === "teachers" ? (
              <motion.div
                key="teachers-bento"
                initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch"
              >
                <SpotlightCard className="md:col-span-7 rounded-2xl bg-[#0B2347] text-white p-7 sm:p-8 flex flex-col justify-between gap-6 border border-white/10">
                  <div className="space-y-3">
                    <LayoutDashboard className="w-7 h-7 text-amber-400" />
                    <h3 className="font-display text-2xl font-extrabold leading-tight">
                      Return every week with checklists, term calendar & school headers
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed max-w-lg">
                      Beyond downloading schemes once a term, teachers track weekly lesson progress, view dated term events, and export clean school header templates straight from the dashboard.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/10 text-xs">
                    <div>
                      <p className="font-bold text-white">12-Week Checklist</p>
                      <p className="text-slate-300 mt-0.5">Linked to real resources</p>
                    </div>
                    <div>
                      <p className="font-bold text-white">Term Calendar</p>
                      <p className="text-slate-300 mt-0.5">Auto-computed dates</p>
                    </div>
                    <div>
                      <p className="font-bold text-white">Header Templates</p>
                      <p className="text-slate-300 mt-0.5">Logo upload & PNG export</p>
                    </div>
                  </div>
                </SpotlightCard>

                <div className="md:col-span-5 grid grid-cols-1 gap-5">
                  <SpotlightCard className="rounded-2xl bg-white dark:bg-[#0B172C] border border-slate-200 dark:border-slate-800 p-6 flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                      <Smartphone className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        Installable & Offline-Ready
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mt-1">
                        Install EduSource on your phone or desktop and reach saved catalog metadata even when school connectivity drops.
                      </p>
                    </div>
                  </SpotlightCard>

                  <SpotlightCard className="rounded-2xl bg-white dark:bg-[#0B172C] border border-slate-200 dark:border-slate-800 p-6 flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                      <Download className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        Verified Instant Downloads
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mt-1">
                        Every resource is reviewed by Admin, carries a dedicated front page, and keeps a personal history of your downloads.
                      </p>
                    </div>
                  </SpotlightCard>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="admins-bento"
                initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch"
              >
                <SpotlightCard className="md:col-span-7 rounded-2xl bg-[#0B2347] text-white p-7 sm:p-8 flex flex-col justify-between gap-6 border border-white/10">
                  <div className="space-y-3">
                    <ShieldCheck className="w-7 h-7 text-sky-400" />
                    <h3 className="font-display text-2xl font-extrabold leading-tight">
                      Full visibility into subscribers, inquiries, teachers & downloads
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed max-w-lg">
                      Manage classes, terms, and subjects from one secure console—export newsletter subscribers to CSV, respond to contact messages, and track your most-downloaded resources.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/10 text-xs">
                    <div>
                      <p className="font-bold text-white">Overview & KPIs</p>
                      <p className="text-slate-300 mt-0.5">Top downloaded resources</p>
                    </div>
                    <div>
                      <p className="font-bold text-white">Subscribers CSV</p>
                      <p className="text-slate-300 mt-0.5">Safe one-click export</p>
                    </div>
                    <div>
                      <p className="font-bold text-white">Messages Inbox</p>
                      <p className="text-slate-300 mt-0.5">Status tracking & triage</p>
                    </div>
                  </div>
                </SpotlightCard>

                <div className="md:col-span-5 grid grid-cols-1 gap-5">
                  <SpotlightCard className="rounded-2xl bg-white dark:bg-[#0B172C] border border-slate-200 dark:border-slate-800 p-6 flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <FolderKanban className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        Class, Term & Subject Control
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mt-1">
                        Create classes, assign Term 1–3, add custom subjects on the fly during upload, and keep everything cleanly categorized.
                      </p>
                    </div>
                  </SpotlightCard>

                  <SpotlightCard className="rounded-2xl bg-white dark:bg-[#0B172C] border border-slate-200 dark:border-slate-800 p-6 flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <FileEdit className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        Journal Publishing with Media
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mt-1">
                        Publish curriculum updates and classroom guides with rich cover images and embedded video walkthroughs.
                      </p>
                    </div>
                  </SpotlightCard>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* BAND 5: INTERACTIVE 4-STEP "HOW IT WORKS" */}
      <section className="py-16 bg-white dark:bg-[#071022] border-y border-slate-200/70 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <Reveal className="text-center max-w-xl mx-auto space-y-2">
            <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">
              How It Works
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              From topic lookup to classroom ready
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-6 space-y-3">
              {WORKFLOW_STEPS.map((step, idx) => {
                const active = activeStep === idx;
                return (
                  <button
                    key={step.num}
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    className={`w-full text-left p-5 rounded-2xl border transition-all duration-200 cursor-pointer ${
                      active
                        ? "bg-[#F0F7FF] dark:bg-sky-950/35 border-sky-400 dark:border-sky-500/70 shadow-sm"
                        : "bg-[#F8FAFC] dark:bg-[#0B172C] border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <span
                        className={`font-mono text-sm font-bold shrink-0 mt-0.5 ${
                          active
                            ? "text-sky-600 dark:text-sky-400"
                            : "text-slate-400 dark:text-slate-500"
                        }`}
                      >
                        {step.num}.
                      </span>
                      <div className="space-y-1">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {step.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          {step.summary}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentStep.num}
                  initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.26, ease: EASE_OUT_EXPO }}
                  className="h-full rounded-2xl bg-[#0B2347] text-white overflow-hidden border border-slate-800 flex flex-col justify-between shadow-lg"
                >
                  <div className="relative h-56 sm:h-64 w-full bg-slate-800 overflow-hidden">
                    <img
                      src={currentStep.image}
                      alt={currentStep.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#0B2347] via-[#0B2347]/30 to-transparent"
                    />
                    <p className="absolute bottom-4 left-6 text-xs font-mono text-amber-300">
                      Step {currentStep.num} · {currentStep.badge}
                    </p>
                  </div>
                  <div className="p-6 sm:p-7 space-y-4">
                    <h3 className="font-display text-xl font-bold text-white">
                      {currentStep.title}
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {currentStep.detail}
                    </p>
                    {/* Animated Step Progress Bar */}
                    <div className="pt-2 space-y-2">
                      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                        <motion.div
                          className="h-full bg-gradient-to-r from-sky-400 to-amber-400 rounded-full"
                          initial={false}
                          animate={{ width: `${((activeStep + 1) / WORKFLOW_STEPS.length) * 100}%` }}
                          transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                        <span>Progress</span>
                        <span>
                          {activeStep + 1} / {WORKFLOW_STEPS.length}
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 6: CORE SUBJECTS & ACADEMIC TERM PACKS */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <Reveal className="lg:col-span-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
                  Core Subjects
                </h2>
                <button
                  type="button"
                  onClick={() => setCurrentPage("subjects")}
                  className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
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
                      className="text-center rounded-2xl bg-white dark:bg-[#0B172C] border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-500 hover:-translate-y-1 transition-all overflow-hidden group cursor-pointer shadow-xs"
                    >
                      <div className="aspect-[4/3] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <img
                          src={subj.image}
                          alt={subj.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          loading="lazy"
                        />
                      </div>
                      <div className="p-3 space-y-1">
                        <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {subj.name}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {subj.code}
                        </p>
                        <p className="text-[11px] font-mono tabular-nums font-semibold text-sky-600 dark:text-sky-400">
                          {subjCount} items
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Reveal>

            <Reveal delay={0.08} className="lg:col-span-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
                  Academic Term Packs
                </h2>
                <button
                  type="button"
                  onClick={() => setCurrentPage("services")}
                  className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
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
                    className="w-full text-left p-3.5 rounded-2xl bg-white dark:bg-[#0B172C] border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-500 hover:-translate-y-0.5 transition-all flex items-center justify-between gap-3 cursor-pointer shadow-xs"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-12 h-12 rounded-xl ${row.badgeColor} flex flex-col items-center justify-center shrink-0 text-white`}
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
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                          {row.meta}
                        </p>
                      </div>
                    </div>
                    <div className="w-20 h-12 rounded-lg overflow-hidden shrink-0 hidden sm:block bg-slate-100 dark:bg-slate-800">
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
            </Reveal>
          </div>
        </div>
      </section>

      {/* BAND 7: JOURNAL + ANIMATED FAQ */}
      <section className="py-16 bg-white dark:bg-[#071022] border-t border-slate-200/70 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Journal Posts */}
            <Reveal className="lg:col-span-7 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
                  From Our Journal
                </h2>
                <button
                  type="button"
                  onClick={() => setCurrentPage("blog")}
                  className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  View All
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {displayJournalPosts.map((post) => {
                  const safeCover = sanitizeClientMediaUrl(post.coverImageUrl);
                  return (
                    <SpotlightCard
                      key={post.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        if (onSelectJournalPost) {
                          onSelectJournalPost(post);
                        } else {
                          setCurrentPage("blog");
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          if (onSelectJournalPost) onSelectJournalPost(post);
                          else setCurrentPage("blog");
                        }
                      }}
                      className="cursor-pointer rounded-2xl bg-[#F8FAFC] dark:bg-[#0B172C] border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-500 flex flex-col justify-between transition-all"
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
                          <div className="w-full h-full bg-gradient-to-br from-[#0B2347] to-slate-900 flex items-center justify-center text-white/80">
                            <BookOpen className="w-6 h-6" />
                          </div>
                        )}
                        {post.videoUrl && (
                          <span className="absolute bottom-2 right-2 p-1 rounded-md bg-slate-950/80 text-white">
                            <PlayCircle className="w-3.5 h-3.5 text-amber-400" />
                          </span>
                        )}
                      </div>
                      <div className="p-3.5 space-y-1.5 flex-1 flex flex-col justify-between">
                        <div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="font-semibold text-sky-600 dark:text-sky-400">
                              {post.category}
                            </span>
                            <span aria-hidden="true" className="mx-1.5">·</span>
                            <span className="font-mono">{post.createdAt}</span>
                          </p>
                          <h3 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2 mt-1 leading-snug">
                            {post.title}
                          </h3>
                        </div>
                      </div>
                    </SpotlightCard>
                  );
                })}
              </div>
            </Reveal>

            {/* Animated FAQ Accordion */}
            <Reveal delay={0.08} className="lg:col-span-5 space-y-5">
              <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
                Frequently Asked Questions
              </h2>

              <div className="space-y-2.5">
                {faqs.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={item.q}
                      className="rounded-2xl bg-[#F8FAFC] dark:bg-[#0B172C] border border-slate-200 dark:border-slate-800 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 text-xs font-bold text-slate-900 dark:text-white cursor-pointer"
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                            isOpen ? "rotate-180 text-sky-500" : ""
                          }`}
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={prefersReduced ? false : { opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={prefersReduced ? undefined : { opacity: 0, height: 0 }}
                            transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                            className="overflow-hidden"
                          >
                            <p className="px-4 pb-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                              {item.a}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </Reveal>
          </div>

          {/* Aurora Newsletter CTA Banner */}
          <Reveal>
            <div className="relative rounded-3xl bg-[#061226] text-white p-7 sm:p-10 overflow-hidden border border-white/10 shadow-xl">
              <div aria-hidden="true" className="absolute inset-0 edu-dot-pattern opacity-40" />
              <div
                aria-hidden="true"
                className="absolute -top-20 -right-16 w-72 h-72 rounded-full bg-sky-500/25 blur-[90px] pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute -bottom-24 left-12 w-64 h-64 rounded-full bg-amber-500/15 blur-[90px] pointer-events-none"
              />

              <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-2 max-w-xl">
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight">
                    Get notified when new term packs go live
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300">
                    Join teachers receiving updates on freshly published schemes, assessments, and revision guides.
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
                      className="flex-1 px-4 py-3 rounded-xl bg-white/95 text-slate-900 placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                    />
                    <button
                      type="submit"
                      disabled={isSubscribing}
                      className="relative overflow-hidden edu-shimmer-bar px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-70 text-[#061226] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    >
                      {isSubscribing ? (
                        <span>Subscribing...</span>
                      ) : newsletterDone ? (
                        <>
                          <Check className="w-4 h-4" /> Subscribed
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" /> Subscribe
                        </>
                      )}
                    </button>
                  </form>
                  {newsletterError && (
                    <p className="text-xs font-medium text-amber-200">{newsletterError}</p>
                  )}
                </div>
              </div>
            </div>
          </Reveal>

          {/* Quiet Contact Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-4xl mx-auto text-xs pt-2">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-slate-800 text-sky-700 dark:text-sky-400 flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">Call Us</p>
                <p className="text-slate-500 dark:text-slate-400 font-mono">+1 (800) 555-4321</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-slate-800 text-sky-700 dark:text-sky-400 flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">Email Us</p>
                <p className="text-slate-500 dark:text-slate-400">support@edusource.org</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-slate-800 text-sky-700 dark:text-sky-400 flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">Visit Us</p>
                <p className="text-slate-500 dark:text-slate-400">Education Center, Accra & SF</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
