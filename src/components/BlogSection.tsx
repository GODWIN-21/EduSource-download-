import React, { useMemo, useState } from "react";
import { JournalPost } from "../types";
import { STARTER_JOURNAL_POSTS } from "../data/journalStarterPosts";
import { sanitizeClientMediaUrl } from "../utils/resourceFile";
import {
  BookOpen,
  Search,
  PlayCircle,
  Image as ImageIcon,
  Eye,
  Clock,
  ArrowRight,
} from "lucide-react";

interface BlogSectionProps {
  posts: JournalPost[];
  isLoading?: boolean;
  onSelectPost: (post: JournalPost) => void;
}

export const BlogSection: React.FC<BlogSectionProps> = ({
  posts,
  isLoading = false,
  onSelectPost,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const publishedDbPosts = useMemo(
    () => posts.filter((p) => p.status === "published"),
    [posts]
  );

  const usingStarterFallback = publishedDbPosts.length === 0;
  const displayPool = usingStarterFallback ? STARTER_JOURNAL_POSTS : publishedDbPosts;

  const categories = useMemo(() => {
    const unique = Array.from(new Set(displayPool.map((p) => p.category).filter(Boolean)));
    return ["All", ...unique];
  }, [displayPool]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return displayPool.filter((art) => {
      const matchesCat = selectedCategory === "All" || art.category === selectedCategory;
      const matchesSearch =
        !q ||
        art.title.toLowerCase().includes(q) ||
        art.excerpt.toLowerCase().includes(q) ||
        art.content.toLowerCase().includes(q) ||
        art.authorName.toLowerCase().includes(q) ||
        art.category.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [displayPool, selectedCategory, searchQuery]);

  return (
    <div className="py-16 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <div className="text-center space-y-2.5 max-w-2xl mx-auto">
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#000080] dark:text-sky-400">
            Teacher Hub & Media Journal
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            EduSource Journal & Pedagogy Hub
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            Illustrated classroom guides, curriculum walkthroughs, and instructional videos published for educators.
          </p>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  selectedCategory === cat
                    ? "bg-[#000080] text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search articles, topics, authors..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#000080]"
            />
          </div>
        </div>

        {usingStarterFallback && !isLoading && (
          <div className="px-4 py-3 rounded-xl bg-[#ECECFF]/60 dark:bg-blue-950/30 border border-[#000080]/15 dark:border-sky-800/40 text-xs text-slate-700 dark:text-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>
              Showing featured starter teaching guides. Admins can publish custom articles with uploaded photos &amp; videos from the Admin Control Center.
            </span>
            <span className="font-mono font-semibold text-[#000080] dark:text-sky-400 shrink-0">
              {STARTER_JOURNAL_POSTS.length} Starter Guides
            </span>
          </div>
        )}

        {/* Article Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="h-80 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              />
            ))}
          </div>
        ) : filteredPosts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {filteredPosts.map((art) => {
              const safeCover = sanitizeClientMediaUrl(art.coverImageUrl);
              const hasVideo = Boolean(art.videoUrl);
              const galleryCount = art.galleryImages?.length || 0;

              return (
                <article
                  key={art.id}
                  onClick={() => onSelectPost(art)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectPost(art);
                    }
                  }}
                  className="cursor-pointer rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-xl hover:border-[#000080]/50 dark:hover:border-sky-400/50 transition-all overflow-hidden flex flex-col justify-between group"
                >
                  <div>
                    {/* Cover Photo */}
                    <div className="relative h-48 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      {safeCover ? (
                        <img
                          src={safeCover}
                          alt={art.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#000080] to-slate-900 flex items-center justify-center text-white/80">
                          <BookOpen className="w-10 h-10" />
                        </div>
                      )}

                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md text-[10px] font-bold bg-[#000080] text-white shadow-xs">
                        {art.category}
                      </span>

                      {(hasVideo || galleryCount > 0) && (
                        <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
                          {hasVideo && (
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-950/80 text-white text-[10px] font-semibold">
                              <PlayCircle className="w-3 h-3 text-[#F5820D]" />
                              Video
                            </span>
                          )}
                          {galleryCount > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-950/80 text-white text-[10px] font-semibold font-mono tabular-nums">
                              <ImageIcon className="w-3 h-3 text-sky-300" />
                              +{galleryCount}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Text Preview */}
                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center gap-2 text-[11px] text-slate-400">
                        <span className="font-mono">{art.createdAt}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {art.readTime}
                        </span>
                      </div>

                      <h2 className="text-base font-bold text-slate-900 dark:text-white leading-snug group-hover:text-[#000080] dark:group-hover:text-sky-400 transition-colors">
                        {art.title}
                      </h2>

                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-3 leading-relaxed">
                        {art.excerpt}
                      </p>
                    </div>
                  </div>

                  {/* Footer Meta */}
                  <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                        {art.authorName}
                      </p>
                      {!art.id.startsWith("starter-") && (
                        <p className="text-[11px] font-mono tabular-nums text-slate-400 inline-flex items-center gap-1">
                          <Eye className="w-3 h-3" /> {art.viewCount} views
                        </p>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 font-bold text-[#000080] dark:text-sky-400 shrink-0">
                      Read <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 space-y-3">
            <BookOpen className="w-9 h-9 text-slate-400 mx-auto" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              No matching articles found
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Try clearing your search filter or choosing another category.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("All");
              }}
              className="px-4 py-2 rounded-lg bg-[#0B2347] dark:bg-sky-600 text-white text-xs font-semibold cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
