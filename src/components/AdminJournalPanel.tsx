import React, { useState } from "react";
import { JournalPost } from "../types";
import { sanitizeClientMediaUrl, uploadFileToSupabaseBucket } from "../utils/resourceFile";
import {
  Newspaper,
  Plus,
  Image as ImageIcon,
  Video,
  Eye,
  Edit3,
  Trash2,
  X,
  Upload,
  CheckCircle2,
  FileEdit,
  PlayCircle,
} from "lucide-react";

const JOURNAL_CATEGORIES = [
  "Classroom Tips",
  "Lesson Planning",
  "Curriculum Design",
  "Assessments",
  "STEM & Labs",
  "EdTech & Video",
];

export interface JournalDraftInput {
  title: string;
  excerpt: string;
  content: string;
  category: string;
  coverImageUrl?: string;
  videoUrl?: string;
  galleryImages: string[];
  authorName: string;
  readTime: string;
  status: "published" | "draft";
}

interface AdminJournalPanelProps {
  posts: JournalPost[];
  authToken: string | null;
  onCreatePost: (input: JournalDraftInput) => Promise<{ ok: boolean; error?: string }>;
  onUpdatePost: (
    id: string,
    updates: Partial<JournalPost>
  ) => Promise<{ ok: boolean; error?: string }>;
  onRequestDeletePost: (post: JournalPost) => void;
  onPreviewPost: (post: JournalPost) => void;
  onNotify: (msg: string) => void;
}

export const AdminJournalPanel: React.FC<AdminJournalPanelProps> = ({
  posts,
  authToken,
  onCreatePost,
  onUpdatePost,
  onRequestDeletePost,
  onPreviewPost,
  onNotify,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(JOURNAL_CATEGORIES[0]);
  const [authorName, setAuthorName] = useState("System Admin");
  const [readTime, setReadTime] = useState("");
  const [status, setStatus] = useState<"published" | "draft">("published");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [galleryUrlInput, setGalleryUrlInput] = useState("");

  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setCategory(JOURNAL_CATEGORIES[0]);
    setAuthorName("System Admin");
    setReadTime("");
    setStatus("published");
    setExcerpt("");
    setContent("");
    setCoverImageUrl("");
    setVideoUrl("");
    setGalleryImages([]);
    setGalleryUrlInput("");
    setFormError(null);
  };

  const loadPostIntoEditor = (post: JournalPost) => {
    setEditingId(post.id);
    setTitle(post.title);
    setCategory(post.category);
    setAuthorName(post.authorName);
    setReadTime(post.readTime);
    setStatus(post.status);
    setExcerpt(post.excerpt);
    setContent(post.content);
    setCoverImageUrl(post.coverImageUrl || "");
    setVideoUrl(post.videoUrl || "");
    setGalleryImages(post.galleryImages || []);
    setFormError(null);
  };

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setFormError(null);
    setUploadingCover(true);
    try {
      const uploaded = await uploadFileToSupabaseBucket(file, "journal", authToken);
      setCoverImageUrl(uploaded.url);
      onNotify("Uploaded cover image to storage bucket.");
    } catch (err: any) {
      setFormError(err?.message || "Failed to upload cover image.");
    } finally {
      setUploadingCover(false);
    }
  };

  const handleUploadVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setFormError(null);
    setUploadingVideo(true);
    try {
      const uploaded = await uploadFileToSupabaseBucket(file, "journal", authToken);
      setVideoUrl(uploaded.url);
      onNotify(`Uploaded video "${uploaded.fileName}" (${uploaded.fileSize}).`);
    } catch (err: any) {
      setFormError(err?.message || "Failed to upload video file.");
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleUploadGalleryFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = "";
    if (files.length === 0) return;
    setFormError(null);
    setUploadingGallery(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files.slice(0, 6)) {
        const uploaded = await uploadFileToSupabaseBucket(file, "journal", authToken);
        uploadedUrls.push(uploaded.url);
      }
      setGalleryImages((prev) => Array.from(new Set([...prev, ...uploadedUrls])).slice(0, 12));
      onNotify(`Added ${uploadedUrls.length} gallery photo${uploadedUrls.length === 1 ? "" : "s"}.`);
    } catch (err: any) {
      setFormError(err?.message || "Failed to upload gallery photos.");
    } finally {
      setUploadingGallery(false);
    }
  };

  const handleAddGalleryUrl = () => {
    const safe = sanitizeClientMediaUrl(galleryUrlInput);
    if (!safe) {
      setFormError("Please enter a valid http:// or https:// image URL.");
      return;
    }
    setFormError(null);
    setGalleryImages((prev) => Array.from(new Set([...prev, safe])).slice(0, 12));
    setGalleryUrlInput("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim() || isSaving) return;
    setFormError(null);
    setIsSaving(true);

    const payload: JournalDraftInput = {
      title: title.trim(),
      excerpt: excerpt.trim(),
      content: content.trim(),
      category: category.trim() || "Classroom Tips",
      coverImageUrl: coverImageUrl.trim() || undefined,
      videoUrl: videoUrl.trim() || undefined,
      galleryImages,
      authorName: authorName.trim() || "System Admin",
      readTime: readTime.trim(),
      status,
    };

    const result = editingId
      ? await onUpdatePost(editingId, {
          ...payload,
          coverImageUrl: payload.coverImageUrl || "",
          videoUrl: payload.videoUrl || "",
        })
      : await onCreatePost(payload);

    setIsSaving(false);
    if (!result.ok) {
      setFormError(result.error || "Unable to save journal article.");
      return;
    }

    onNotify(
      editingId
        ? `Updated journal article "${payload.title}".`
        : payload.status === "published"
        ? `Published journal article "${payload.title}".`
        : `Saved draft "${payload.title}".`
    );
    resetForm();
  };

  const safeCoverPreview = sanitizeClientMediaUrl(coverImageUrl);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Create / Edit Journal Article Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-5 text-xs"
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-semibold">
              <Newspaper className="w-4 h-4" />
              <span>{editingId ? "Edit Journal Article" : "Write New Journal Article"}</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Attach cover photos, multiple gallery images, and MP4/WEBM or YouTube/Vimeo videos.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1 sm:col-span-2">
            <label className="font-semibold text-slate-700 dark:text-slate-300">
              Article Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Using Visual Labs & Short Video Demos in Junior High Science"
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 dark:text-slate-300">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium text-slate-900 dark:text-white"
            >
              {JOURNAL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 dark:text-slate-300">Publish Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as "published" | "draft")}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium text-slate-900 dark:text-white"
            >
              <option value="published">Published (Live on Journal &amp; Home)</option>
              <option value="draft">Draft (Admin Only)</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 dark:text-slate-300">Author Name</label>
            <input
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="System Admin"
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 dark:text-slate-300">
              Read Time (Optional)
            </label>
            <input
              type="text"
              value={readTime}
              onChange={(e) => setReadTime(e.target.value)}
              placeholder="Auto-calculated if blank (e.g. 5 min read)"
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
            />
          </div>
        </div>

        {/* Cover Image Section */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              <span>Cover Photo</span>
            </label>
            <label className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-semibold cursor-pointer inline-flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploadingCover ? "Uploading..." : "Upload Image"}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleUploadCover}
                disabled={uploadingCover}
                className="hidden"
              />
            </label>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={coverImageUrl}
              onChange={(e) => setCoverImageUrl(e.target.value)}
              placeholder="Or paste an https:// cover image URL..."
              className="flex-1 p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
            {coverImageUrl && (
              <button
                type="button"
                onClick={() => setCoverImageUrl("")}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                title="Clear cover image"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {safeCoverPreview && (
            <div className="h-32 w-full rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100">
              <img
                src={safeCoverPreview}
                alt="Cover preview"
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>

        {/* Video Section */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Video className="w-4 h-4 text-[#F5820D]" />
              <span>Featured Video (Optional)</span>
            </label>
            <label className="px-3 py-1.5 rounded-lg bg-[#000080] hover:bg-[#000066] text-white font-semibold cursor-pointer inline-flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploadingVideo ? "Uploading..." : "Upload MP4 / WEBM"}</span>
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                onChange={handleUploadVideo}
                disabled={uploadingVideo}
                className="hidden"
              />
            </label>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="Paste YouTube, Vimeo, or direct .mp4/.webm URL..."
              className="flex-1 p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
            {videoUrl && (
              <button
                type="button"
                onClick={() => setVideoUrl("")}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                title="Clear video"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {videoUrl && (
            <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <PlayCircle className="w-3.5 h-3.5" />
              Video attached and ready to play inside the article reader.
            </p>
          )}
        </div>

        {/* Gallery Images Section */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>Article Gallery Photos ({galleryImages.length}/12)</span>
            </label>
            <label className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold cursor-pointer inline-flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploadingGallery ? "Uploading..." : "Add Photos"}</span>
              <input
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp"
                onChange={handleUploadGalleryFiles}
                disabled={uploadingGallery}
                className="hidden"
              />
            </label>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={galleryUrlInput}
              onChange={(e) => setGalleryUrlInput(e.target.value)}
              placeholder="Or add gallery photo https:// URL..."
              className="flex-1 p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={handleAddGalleryUrl}
              className="px-3 py-2 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-white font-semibold"
            >
              Add URL
            </button>
          </div>

          {galleryImages.length > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-1">
              {galleryImages.map((imgUrl, idx) => (
                <div
                  key={`${imgUrl}-${idx}`}
                  className="relative aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100"
                >
                  <img
                    src={imgUrl}
                    alt={`Gallery ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setGalleryImages((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="absolute top-1 right-1 p-1 rounded-full bg-slate-950/80 text-white hover:bg-rose-600"
                    title="Remove photo"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-1">
          <label className="font-semibold text-slate-700 dark:text-slate-300">
            Short Summary / Excerpt
          </label>
          <textarea
            rows={2}
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="Optional 1–2 sentence preview shown on Journal cards..."
            className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
          />
        </div>

        <div className="space-y-1">
          <label className="font-semibold text-slate-700 dark:text-slate-300">
            Article Body Content *
          </label>
          <textarea
            rows={7}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write the full article here. Separate paragraphs with a blank line..."
            className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white leading-relaxed"
          />
        </div>

        {formError && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-xl text-rose-700 dark:text-rose-300 text-xs font-medium">
            {formError}
          </div>
        )}

        <button
          type="submit"
          disabled={isSaving || uploadingCover || uploadingVideo || uploadingGallery}
          className="w-full py-3 bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
        >
          {editingId ? (
            <>
              <FileEdit className="w-4 h-4" />
              <span>{isSaving ? "Saving Changes..." : "Save Article Updates"}</span>
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              <span>
                {isSaving
                  ? "Publishing..."
                  : status === "published"
                  ? "Publish Journal Article"
                  : "Save Journal Draft"}
              </span>
            </>
          )}
        </button>
      </form>

      {/* Right: Existing Journal Articles */}
      <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Published &amp; Draft Articles ({posts.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Published posts appear on Home and the Journal page.
            </p>
          </div>
        </div>

        {posts.length > 0 ? (
          <div className="space-y-3">
            {posts.map((post) => {
              const safeCover = sanitizeClientMediaUrl(post.coverImageUrl);
              return (
                <div
                  key={post.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 space-y-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-16 h-14 rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-800 shrink-0">
                      {safeCover ? (
                        <img
                          src={safeCover}
                          alt={post.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-[#000080] flex items-center justify-center text-white">
                          <Newspaper className="w-5 h-5" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-purple-600 dark:text-purple-400 truncate">
                          {post.category}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded font-semibold shrink-0 ${
                            post.status === "published"
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                          }`}
                        >
                          {post.status === "published" ? "Published" : "Draft"}
                        </span>
                      </div>
                      <h3 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2">
                        {post.title}
                      </h3>
                      <p className="text-[11px] font-mono text-slate-400">
                        {post.createdAt} · {post.viewCount} views
                        {post.videoUrl ? " · Video" : ""}
                        {post.galleryImages?.length ? ` · +${post.galleryImages.length} photos` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-1.5 pt-2 border-t border-slate-200/70 dark:border-slate-700/70 text-[11px]">
                    <button
                      type="button"
                      onClick={() => onPreviewPost(post)}
                      className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold flex items-center gap-1"
                    >
                      <Eye className="w-3 h-3" /> Read
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const nextStatus = post.status === "published" ? "draft" : "published";
                        const res = await onUpdatePost(post.id, { status: nextStatus });
                        if (res.ok) {
                          onNotify(
                            nextStatus === "published"
                              ? `Published "${post.title}".`
                              : `Moved "${post.title}" to Drafts.`
                          );
                        }
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                      {post.status === "published" ? "Unpublish" : "Publish"}
                    </button>
                    <button
                      type="button"
                      onClick={() => loadPostIntoEditor(post)}
                      className="px-2.5 py-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 font-semibold flex items-center gap-1"
                    >
                      <Edit3 className="w-3 h-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDeletePost(post)}
                      className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400"
                      title="Delete article"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
            <Newspaper className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              0 Custom Journal Articles Yet
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Write your first article on the left with a cover image, photo gallery, or teaching video.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
