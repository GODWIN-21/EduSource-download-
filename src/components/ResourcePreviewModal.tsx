import React, { useEffect, useState } from "react";
import { ResourceItem, ResourceReview } from "../types";
import { useAuth } from "../context/AuthContext";
import { ResourceFrontPage, resourceToFrontPageProps } from "./ResourceFrontPage";
import {
  X,
  Star,
  Download,
  CheckCircle2,
  Bookmark,
  FileText,
  Loader2,
  MessageSquare,
  Eye,
  AlertCircle,
} from "lucide-react";

interface ResourcePreviewModalProps {
  resource: ResourceItem | null;
  onClose: () => void;
  onDownload: (resource: ResourceItem) => void;
  onResourceUpdated?: (updated: ResourceItem) => void;
}

export const ResourcePreviewModal: React.FC<ResourcePreviewModalProps> = ({
  resource,
  onClose,
  onDownload,
  onResourceUpdated,
}) => {
  const { user, authToken, favorites, toggleFavorite, openAuthModal } = useAuth();
  const [activeTab, setActiveTab] = useState<"overview" | "preview" | "reviews">("overview");

  // Live file preview state
  const [previewStatus, setPreviewStatus] = useState<"idle" | "loading" | "ready" | "unsupported" | "error">("idle");
  const [previewKind, setPreviewKind] = useState<"pdf" | "image" | "video" | "text" | "none">("none");
  const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);
  const [previewText, setPreviewText] = useState<string>("");

  // Reviews state
  const [reviews, setReviews] = useState<ResourceReview[]>([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);
  const [ratingInput, setRatingInput] = useState<number>(5);
  const [commentInput, setCommentInput] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    setActiveTab("overview");
    setReviewFeedback(null);
    setCommentInput("");
    setRatingInput(5);
  }, [resource?.id]);

  // Load real reviews when modal opens or switches to reviews tab
  useEffect(() => {
    if (!resource) {
      setReviews([]);
      return;
    }

    let active = true;
    const loadReviews = async () => {
      setIsLoadingReviews(true);
      try {
        const headers: Record<string, string> = {};
        if (authToken) headers["Authorization"] = `Bearer ${authToken}`;
        const resp = await fetch(`/api/resources/${encodeURIComponent(resource.id)}/reviews`, { headers });
        const data = await resp.json().catch(() => null);
        if (active && resp.ok && Array.isArray(data?.reviews)) {
          setReviews(data.reviews);
        }
      } catch {
        // Keep empty list silently
      } finally {
        if (active) setIsLoadingReviews(false);
      }
    };
    void loadReviews();
    return () => {
      active = false;
    };
  }, [resource?.id, authToken]);

  // Load real inline file preview when user selects Live File Preview tab
  useEffect(() => {
    if (!resource || activeTab !== "preview") return;

    let active = true;
    let createdUrl: string | null = null;

    const loadPreview = async () => {
      setPreviewStatus("loading");
      setPreviewKind("none");
      setPreviewText("");
      setPreviewBlobUrl(null);

      try {
        const headers: Record<string, string> = {};
        if (authToken) headers["Authorization"] = `Bearer ${authToken}`;

        const resp = await fetch(
          `/api/resources/${encodeURIComponent(resource.id)}/file?inline=1`,
          { headers }
        );
        if (!resp.ok) {
          if (active) setPreviewStatus("error");
          return;
        }

        const contentType = (resp.headers.get("content-type") || "").toLowerCase();
        const blob = await resp.blob();
        if (!active) return;

        if (contentType.includes("pdf") || resource.fileType === "PDF") {
          createdUrl = URL.createObjectURL(blob);
          setPreviewBlobUrl(createdUrl);
          setPreviewKind("pdf");
          setPreviewStatus("ready");
        } else if (contentType.startsWith("image/")) {
          createdUrl = URL.createObjectURL(blob);
          setPreviewBlobUrl(createdUrl);
          setPreviewKind("image");
          setPreviewStatus("ready");
        } else if (contentType.startsWith("video/") || resource.fileType === "MP4") {
          createdUrl = URL.createObjectURL(blob);
          setPreviewBlobUrl(createdUrl);
          setPreviewKind("video");
          setPreviewStatus("ready");
        } else if (contentType.startsWith("text/")) {
          const text = await blob.text();
          if (!active) return;
          setPreviewText(text);
          setPreviewKind("text");
          setPreviewStatus("ready");
        } else {
          setPreviewKind("none");
          setPreviewStatus("unsupported");
        }
      } catch {
        if (active) setPreviewStatus("error");
      }
    };

    void loadPreview();

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [resource?.id, activeTab, authToken]);

  if (!resource) return null;

  const isFav = favorites.includes(resource.id);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken || isSubmittingReview) return;

    setIsSubmittingReview(true);
    setReviewFeedback(null);
    try {
      const resp = await fetch(
        `/api/resources/${encodeURIComponent(resource.id)}/reviews`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            rating: ratingInput,
            comment: commentInput.trim(),
          }),
        }
      );
      const data = await resp.json().catch(() => null);
      if (!resp.ok) {
        setReviewFeedback({
          type: "error",
          text: data?.error || "Could not submit your review right now.",
        });
      } else {
        if (Array.isArray(data?.reviews)) {
          setReviews(data.reviews);
        }
        if (data?.resource && onResourceUpdated) {
          onResourceUpdated(data.resource);
        }
        setCommentInput("");
        setReviewFeedback({
          type: "success",
          text: "Your rating and review have been saved.",
        });
      }
    } catch {
      setReviewFeedback({
        type: "error",
        text: "Network error while saving review.",
      });
    } finally {
      setIsSubmittingReview(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`${resource.title} preview`}
    >
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col">
        {/* Top Header — Zero-pill clean metadata */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">
            <span className="font-bold text-[#000080] dark:text-sky-400">
              {resource.category}
            </span>
            <span aria-hidden="true">·</span>
            {resource.className && (
              <>
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {resource.className} ({resource.term || "Term 1"})
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>{resource.subject}</span>
            <span aria-hidden="true">·</span>
            <span>{resource.grade}</span>
          </div>

          <button
            onClick={onClose}
            id="modal-close-btn"
            aria-label="Close preview"
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          <ResourceFrontPage {...resourceToFrontPageProps(resource)} />

          {/* Title & Author Header */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-8 space-y-3">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white leading-tight [text-wrap:balance]">
                {resource.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {resource.description}
              </p>

              {resource.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs text-slate-500 dark:text-slate-400">
                  {resource.tags.map((tag, idx) => (
                    <React.Fragment key={tag}>
                      {idx > 0 && <span aria-hidden="true">·</span>}
                      <span>{tag}</span>
                    </React.Fragment>
                  ))}
                </div>
              )}
            </div>

            {/* Right Meta Summary */}
            <div className="md:col-span-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 space-y-3">
              <div className="flex items-center gap-3 pb-3 border-b border-slate-200 dark:border-slate-700">
                <img
                  src={resource.author.avatar}
                  alt={resource.author.name}
                  className="w-10 h-10 rounded-full object-cover ring-2 ring-[#000080]/20"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1 truncate">
                    <span className="truncate">{resource.author.name}</span>
                    {resource.author.verified && (
                      <CheckCircle2 className="w-4 h-4 text-[#000080] dark:text-sky-400 shrink-0" />
                    )}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{resource.author.role}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block text-[11px] font-semibold">Format</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                    {resource.fileType} ({resource.fileSize})
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px] font-semibold">Downloads</span>
                  <span className="font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200">
                    {resource.downloadCount.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px] font-semibold">Subject</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 truncate block">
                    {resource.subject}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px] font-semibold">Published</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                    {resource.createdAt}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="border-b border-slate-200 dark:border-slate-800 flex items-center gap-6 text-xs sm:text-sm font-bold">
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className={`pb-3 border-b-2 transition-colors whitespace-nowrap ${
                activeTab === "overview"
                  ? "border-[#000080] text-[#000080] dark:border-sky-400 dark:text-sky-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              Details & Summary
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("preview")}
              className={`pb-3 border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === "preview"
                  ? "border-[#000080] text-[#000080] dark:border-sky-400 dark:text-sky-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>File Preview</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("reviews")}
              className={`pb-3 border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === "reviews"
                  ? "border-[#000080] text-[#000080] dark:border-sky-400 dark:text-sky-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Reviews ({reviews.length || resource.ratingCount})</span>
            </button>
          </div>

          {/* Tab 1: Overview */}
          {activeTab === "overview" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                  Classroom Placement
                </h4>
                <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
                  <div>
                    <span className="text-slate-400">Service Model:</span>{" "}
                    <strong className="text-slate-900 dark:text-white">{resource.category}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Subject:</span>{" "}
                    <strong className="text-slate-900 dark:text-white">{resource.subject}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Class & Term:</span>{" "}
                    <strong className="text-slate-900 dark:text-white">
                      {resource.className
                        ? `${resource.className} · ${resource.term || "Term 1"}`
                        : resource.grade}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                  Attached File
                </h4>
                <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
                  <div className="truncate">
                    <span className="text-slate-400">Filename:</span>{" "}
                    <strong className="font-mono text-slate-900 dark:text-white">
                      {resource.fileName || "Front Page Summary (.txt)"}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Storage:</span>{" "}
                    <strong className="text-slate-900 dark:text-white">
                      {resource.storagePath ? "Supabase Storage Bucket" : "Curriculum Summary"}
                    </strong>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => setActiveTab("preview")}
                      className="text-[#000080] dark:text-sky-400 font-semibold hover:underline inline-flex items-center gap-1 pt-0.5"
                    >
                      <Eye className="w-3.5 h-3.5" /> Open live file preview
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Live File Preview */}
          {activeTab === "preview" && (
            <div className="space-y-3">
              {previewStatus === "loading" && (
                <div className="h-64 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 className="w-6 h-6 animate-spin text-[#000080] dark:text-sky-400" />
                  <span>Loading file preview from storage...</span>
                </div>
              )}

              {previewStatus === "ready" && previewKind === "pdf" && previewBlobUrl && (
                <iframe
                  src={previewBlobUrl}
                  title={`${resource.title} PDF preview`}
                  className="w-full h-[460px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white"
                />
              )}

              {previewStatus === "ready" && previewKind === "image" && previewBlobUrl && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-4 flex justify-center">
                  <img
                    src={previewBlobUrl}
                    alt={resource.title}
                    className="max-h-[420px] rounded-lg object-contain"
                  />
                </div>
              )}

              {previewStatus === "ready" && previewKind === "video" && previewBlobUrl && (
                <video
                  controls
                  src={previewBlobUrl}
                  className="w-full max-h-[420px] rounded-xl bg-black border border-slate-800"
                />
              )}

              {previewStatus === "ready" && previewKind === "text" && (
                <pre className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-800 dark:text-slate-200 whitespace-pre-wrap max-h-96 overflow-y-auto leading-relaxed">
                  {previewText}
                </pre>
              )}

              {previewStatus === "unsupported" && (
                <div className="p-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 text-center space-y-3">
                  <FileText className="w-9 h-9 text-[#000080] dark:text-sky-400 mx-auto" />
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {resource.fileName || resource.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {resource.fileType} files ({resource.fileSize}) open directly in Word, PowerPoint, or your desktop archive tool after downloading.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDownload(resource)}
                    className="px-5 py-2.5 rounded-xl bg-[#000080] hover:bg-[#000066] text-white text-xs font-semibold inline-flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" /> Download {resource.fileType} File
                  </button>
                </div>
              )}

              {previewStatus === "error" && (
                <div className="p-6 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-center space-y-2">
                  <AlertCircle className="w-6 h-6 text-rose-600 dark:text-rose-400 mx-auto" />
                  <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                    Unable to render an inline preview for this file. You can still download it directly below.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Teacher Reviews */}
          {activeTab === "reviews" && (
            <div className="space-y-5">
              {/* Rating Summary */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#F2F2FF] dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#000080] text-white flex items-center justify-center shrink-0">
                    <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
                  </div>
                  <div>
                    <p className="text-lg font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                      {resource.rating.toFixed(1)} / 5.0
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {reviews.length > 0
                        ? `Based on ${reviews.length} educator ${reviews.length === 1 ? "review" : "reviews"}`
                        : "Be the first educator to rate this resource"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Submit Review Form */}
              {user && authToken ? (
                <form
                  onSubmit={handleReviewSubmit}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Rate this resource
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((starVal) => (
                        <button
                          key={starVal}
                          type="button"
                          onClick={() => setRatingInput(starVal)}
                          aria-label={`Rate ${starVal} stars`}
                          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              starVal <= ratingInput
                                ? "fill-amber-400 text-amber-400"
                                : "text-slate-300 dark:text-slate-600"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    maxLength={600}
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                    placeholder="Share how this resource worked in your classroom (optional)..."
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#000080]"
                  />

                  {reviewFeedback && (
                    <p
                      className={`text-xs font-medium ${
                        reviewFeedback.type === "error"
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      {reviewFeedback.text}
                    </p>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isSubmittingReview}
                      className="px-4 py-2 rounded-lg bg-[#000080] hover:bg-[#000066] disabled:opacity-60 text-white text-xs font-semibold transition-colors"
                    >
                      {isSubmittingReview ? "Saving..." : "Submit Review"}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between gap-3">
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Sign in as a Teacher or Admin to leave a rating and classroom feedback.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      openAuthModal();
                    }}
                    className="px-3.5 py-2 rounded-lg bg-[#000080] hover:bg-[#000066] text-white text-xs font-semibold shrink-0"
                  >
                    Sign In
                  </button>
                </div>
              )}

              {/* Review List */}
              {isLoadingReviews ? (
                <div className="space-y-2.5">
                  {[1, 2].map((n) => (
                    <div
                      key={n}
                      className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse"
                    />
                  ))}
                </div>
              ) : reviews.length > 0 ? (
                <div className="space-y-3">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {rev.userName}
                          </span>
                          <span aria-hidden="true" className="text-slate-400">·</span>
                          <span className="text-slate-500 dark:text-slate-400 capitalize">
                            {rev.userRole}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3.5 h-3.5 ${
                                i < rev.rating
                                  ? "fill-amber-400 text-amber-400"
                                  : "text-slate-300 dark:text-slate-700"
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      {rev.comment && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {rev.comment}
                        </p>
                      )}
                      <p className="text-[11px] font-mono text-slate-400">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-4">
                  No written feedback yet.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Modal Bottom Actions */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => toggleFavorite(resource.id)}
            id="modal-favorite-toggle-btn"
            className={`w-full sm:w-auto px-4 py-2.5 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 transition-colors ${
              isFav
                ? "bg-[#F5820D] text-white border-[#F5820D]"
                : "bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-600 hover:bg-slate-100"
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isFav ? "fill-white" : ""}`} />
            <span>{isFav ? "Saved in Favorites" : "Save to Favorites"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onDownload(resource);
              onClose();
            }}
            id="modal-primary-download-btn"
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#000080] hover:bg-[#000066] text-white font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" /> Download {resource.fileType} ({resource.fileSize})
          </button>
        </div>
      </div>
    </div>
  );
};
