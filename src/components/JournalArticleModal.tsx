import React, { useEffect, useState } from "react";
import { JournalPost } from "../types";
import { parseVideoEmbedUrl, sanitizeClientMediaUrl } from "../utils/resourceFile";
import {
  X,
  Calendar,
  Clock,
  User,
  Eye,
  PlayCircle,
  Image as ImageIcon,
  ZoomIn,
  BookOpen,
} from "lucide-react";

interface JournalArticleModalProps {
  post: JournalPost | null;
  onClose: () => void;
}

export const JournalArticleModal: React.FC<JournalArticleModalProps> = ({ post, onClose }) => {
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  useEffect(() => {
    setLightboxImage(null);
  }, [post?.id]);

  useEffect(() => {
    if (!post) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (lightboxImage) {
          setLightboxImage(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [post, lightboxImage, onClose]);

  if (!post) return null;

  const safeCover = sanitizeClientMediaUrl(post.coverImageUrl);
  const parsedVideo = parseVideoEmbedUrl(post.videoUrl);
  const safeGallery = (post.galleryImages || [])
    .map((u) => sanitizeClientMediaUrl(u))
    .filter((u): u is string => Boolean(u));

  const paragraphs = post.content
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={post.title}
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Top Bar */}
        <div className="sticky top-0 z-20 flex items-center justify-between gap-4 px-5 sm:px-8 py-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs font-bold text-[#000080] dark:text-sky-400">
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>{post.category}</span>
            {post.status === "draft" && (
              <span className="text-amber-600 dark:text-amber-400 font-mono">· Draft</span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close article"
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cover Image */}
        {safeCover && (
          <div className="relative h-56 sm:h-80 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <img
              src={safeCover}
              alt={post.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Article Body */}
        <article className="p-6 sm:p-10 space-y-6">
          <header className="space-y-4">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white leading-tight tracking-tight">
              {post.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400 pb-4 border-b border-slate-100 dark:border-slate-800">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                <User className="w-3.5 h-3.5 text-[#000080] dark:text-sky-400" />
                {post.authorName} · {post.authorRole}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Calendar className="w-3.5 h-3.5" />
                {post.createdAt}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {post.readTime}
              </span>
              {!post.id.startsWith("starter-") && (
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                  <Eye className="w-3.5 h-3.5" />
                  {post.viewCount} {post.viewCount === 1 ? "view" : "views"}
                </span>
              )}
            </div>
          </header>

          {/* Excerpt Highlight */}
          {post.excerpt && (
            <p className="text-sm sm:text-base font-medium text-slate-700 dark:text-slate-200 leading-relaxed bg-[#F8FAFC] dark:bg-slate-800/50 border-l-4 border-[#000080] dark:border-sky-400 px-4 py-3 rounded-r-xl">
              {post.excerpt}
            </p>
          )}

          {/* Embedded / Uploaded Video Player */}
          {parsedVideo && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#000080] dark:text-sky-400">
                <PlayCircle className="w-4 h-4" />
                <span>Featured Video Lesson</span>
              </div>
              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 aspect-video shadow-md">
                {parsedVideo.kind === "iframe" ? (
                  <iframe
                    src={parsedVideo.src}
                    title={`Video for ${post.title}`}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                ) : (
                  <video
                    src={parsedVideo.src}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-contain bg-black"
                  >
                    Your browser does not support video playback.
                  </video>
                )}
              </div>
            </div>
          )}

          {/* Main Paragraphs */}
          <div className="space-y-4 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
            {paragraphs.map((para, idx) => (
              <p key={idx} className="whitespace-pre-line">
                {para}
              </p>
            ))}
          </div>

          {/* Inline Photo Gallery */}
          {safeGallery.length > 0 && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                <ImageIcon className="w-4 h-4 text-[#F5820D]" />
                <span>Article Photo Gallery ({safeGallery.length})</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {safeGallery.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setLightboxImage(imgUrl)}
                    className="group relative aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800"
                  >
                    <img
                      src={imgUrl}
                      alt={`${post.title} illustration ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                    <span className="absolute bottom-2 right-2 p-1.5 rounded-lg bg-slate-900/75 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                      <ZoomIn className="w-3.5 h-3.5" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </article>
      </div>

      {/* Lightbox Overlay */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/90 flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxImage(null);
          }}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            aria-label="Close enlarged image"
            className="absolute top-4 right-4 p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxImage}
            alt="Enlarged article photo"
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[88vh] rounded-xl shadow-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};
