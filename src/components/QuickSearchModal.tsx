import React, { useEffect, useRef, useState } from "react";
import { AdminClassItem, JournalPost, ResourceItem } from "../types";
import { SUBJECTS } from "../data/subjects";
import { Search, X, FileText, GraduationCap, BookOpen, ArrowRight, Newspaper } from "lucide-react";

interface QuickSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  resources: ResourceItem[];
  classes: AdminClassItem[];
  journalPosts?: JournalPost[];
  onSelectResource: (res: ResourceItem) => void;
  onSelectClass: (classItem: AdminClassItem) => void;
  onSelectSubject: (subjectName: string) => void;
  onSelectJournalPost?: (post: JournalPost) => void;
}

export const QuickSearchModal: React.FC<QuickSearchModalProps> = ({
  isOpen,
  onClose,
  resources,
  classes,
  journalPosts = [],
  onSelectResource,
  onSelectClass,
  onSelectSubject,
  onSelectJournalPost,
}) => {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();

  const matchingResources = resources
    .filter((res) => {
      if (!q) return true;
      return (
        res.title.toLowerCase().includes(q) ||
        res.subject.toLowerCase().includes(q) ||
        res.category.toLowerCase().includes(q) ||
        (res.className && res.className.toLowerCase().includes(q)) ||
        (res.term && res.term.toLowerCase().includes(q))
      );
    })
    .slice(0, 6);

  const matchingClasses = classes
    .filter((cls) => {
      if (!q) return true;
      return (
        cls.name.toLowerCase().includes(q) ||
        cls.term.toLowerCase().includes(q) ||
        cls.subjects.some((s) => s.toLowerCase().includes(q))
      );
    })
    .slice(0, 4);

  const matchingSubjects = SUBJECTS.filter((subj) => {
    if (!q) return false;
    return subj.name.toLowerCase().includes(q) || subj.code.toLowerCase().includes(q);
  }).slice(0, 4);

  const matchingJournal = journalPosts
    .filter((post) => post.status === "published")
    .filter((post) => {
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q)
      );
    })
    .slice(0, 4);

  const hasAny =
    matchingResources.length > 0 ||
    matchingClasses.length > 0 ||
    matchingSubjects.length > 0 ||
    matchingJournal.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-slate-950/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Quick search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <Search className="w-4 h-4 text-[#000080] dark:text-sky-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search curriculum resources, classes, terms, or subjects..."
            id="quick-search-input"
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] font-mono text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Esc
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {!hasAny ? (
            <div className="p-10 text-center space-y-1.5">
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                No matching materials found
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Try another keyword, subject, or class name.
              </p>
            </div>
          ) : (
            <>
              {matchingResources.length > 0 && (
                <div className="p-3 space-y-1">
                  <p className="px-2 py-1 text-[11px] font-bold text-slate-400">
                    Published Resources
                  </p>
                  {matchingResources.map((res) => (
                    <button
                      key={res.id}
                      type="button"
                      onClick={() => {
                        onSelectResource(res);
                        onClose();
                      }}
                      className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-[#F2F2FF] dark:hover:bg-slate-800 flex items-center justify-between gap-3 transition-colors group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="w-4 h-4 text-[#000080] dark:text-sky-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {res.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {res.category} · {res.subject}
                            {res.className ? ` · ${res.className} (${res.term || "Term 1"})` : ""}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400 shrink-0 flex items-center gap-1">
                        {res.fileType}
                        <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {matchingClasses.length > 0 && (
                <div className="p-3 space-y-1">
                  <p className="px-2 py-1 text-[11px] font-bold text-slate-400">
                    Classes & Terms
                  </p>
                  {matchingClasses.map((cls) => (
                    <button
                      key={cls.id}
                      type="button"
                      onClick={() => {
                        onSelectClass(cls);
                        onClose();
                      }}
                      className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-[#F2F2FF] dark:hover:bg-slate-800 flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <GraduationCap className="w-4 h-4 text-[#000080] dark:text-sky-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {cls.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {cls.term} · {cls.subjects.length}{" "}
                            {cls.subjects.length === 1 ? "subject" : "subjects"}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </button>
                  ))}
                </div>
              )}

              {matchingSubjects.length > 0 && (
                <div className="p-3 space-y-1">
                  <p className="px-2 py-1 text-[11px] font-bold text-slate-400">
                    Subjects
                  </p>
                  {matchingSubjects.map((subj) => (
                    <button
                      key={subj.id}
                      type="button"
                      onClick={() => {
                        onSelectSubject(subj.name);
                        onClose();
                      }}
                      className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-[#F2F2FF] dark:hover:bg-slate-800 flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <BookOpen className="w-4 h-4 text-[#F5820D] shrink-0" />
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {subj.name}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400 shrink-0">
                        {subj.code}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {matchingJournal.length > 0 && onSelectJournalPost && (
                <div className="p-3 space-y-1">
                  <p className="px-2 py-1 text-[11px] font-bold text-slate-400">
                    Journal Articles
                  </p>
                  {matchingJournal.map((post) => (
                    <button
                      key={post.id}
                      type="button"
                      onClick={() => {
                        onSelectJournalPost(post);
                        onClose();
                      }}
                      className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-[#F2F2FF] dark:hover:bg-slate-800 flex items-center justify-between gap-3 transition-colors group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Newspaper className="w-4 h-4 text-[#000080] dark:text-sky-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {post.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {post.category} · {post.readTime}
                            {post.videoUrl ? " · Video" : ""}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
