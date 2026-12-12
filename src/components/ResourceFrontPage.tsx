import React from "react";
import { FrontPageAccent, ResourceItem } from "../types";
import { FileImage, BookOpen } from "lucide-react";
import {
  isSafeFrontPageImageUrl,
  readSafeImageDataUrl,
  uploadFileToSupabaseBucket,
} from "../utils/resourceFile";
import { useAuth } from "../context/AuthContext";

const ACCENT_STYLES: Record<
  FrontPageAccent,
  { container: string; rule: string; label: string }
> = {
  blue: {
    container: "bg-gradient-to-br from-slate-900 via-blue-950 to-blue-800 text-white",
    rule: "border-blue-400/40",
    label: "text-sky-300",
  },
  purple: {
    container: "bg-gradient-to-br from-slate-950 via-purple-950 to-indigo-900 text-white",
    rule: "border-purple-400/40",
    label: "text-purple-300",
  },
  teal: {
    container: "bg-gradient-to-br from-slate-900 via-teal-950 to-emerald-800 text-white",
    rule: "border-teal-400/40",
    label: "text-teal-300",
  },
  amber: {
    container: "bg-gradient-to-br from-stone-950 via-amber-950 to-amber-800 text-white",
    rule: "border-amber-400/40",
    label: "text-amber-300",
  },
  slate: {
    container: "bg-gradient-to-br from-slate-950 via-slate-900 to-slate-700 text-white",
    rule: "border-slate-500/40",
    label: "text-slate-300",
  },
};

interface ResourceFrontPageProps {
  title: string;
  category: string;
  subject: string;
  grade: string;
  className?: string;
  term?: string;
  subtitle?: string;
  school?: string;
  authorName?: string;
  accent?: FrontPageAccent;
  frontPageImageUrl?: string;
  compact?: boolean;
}

export const ResourceFrontPage: React.FC<ResourceFrontPageProps> = ({
  title,
  category,
  subject,
  grade,
  className,
  term,
  subtitle,
  school,
  authorName,
  accent = "blue",
  frontPageImageUrl,
  compact = false,
}) => {
  if (isSafeFrontPageImageUrl(frontPageImageUrl)) {
    return (
      <div
        className={`relative w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-900 ${
          compact ? "h-36" : "aspect-[16/10]"
        }`}
      >
        <img
          src={frontPageImageUrl}
          alt={`${title || "Resource"} front page`}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent flex flex-col justify-end p-3.5 text-white">
          <div className="text-[10px] font-semibold text-sky-300 truncate">
            {[category, className, term].filter(Boolean).join(" · ")}
          </div>
          <div className="text-sm font-bold leading-snug line-clamp-1">
            {title || "Untitled Resource"}
          </div>
        </div>
      </div>
    );
  }

  const theme = ACCENT_STYLES[accent] || ACCENT_STYLES.blue;

  return (
    <div
      className={`relative w-full rounded-xl overflow-hidden border border-slate-800/40 ${theme.container} ${
        compact ? "p-4 h-36" : "p-6 aspect-[16/10]"
      } flex flex-col justify-between`}
    >
      <div className={`border-b pb-2 flex items-center justify-between gap-2 ${theme.rule}`}>
        <div className="flex items-center gap-1.5 min-w-0">
          <BookOpen className={`w-3.5 h-3.5 shrink-0 ${theme.label}`} />
          <span className={`text-[10px] font-semibold truncate ${theme.label}`}>
            {school?.trim() || "EduSource Front Page"}
          </span>
        </div>
        <span className="text-[10px] font-mono text-white/75 shrink-0">
          {[className, term].filter(Boolean).join(" · ") || grade}
        </span>
      </div>

      <div className="space-y-1 my-auto py-1">
        <div className={`text-[10px] font-semibold ${theme.label}`}>
          {category} · {subject}
        </div>
        <h4 className={`${compact ? "text-sm" : "text-lg sm:text-xl"} font-bold leading-tight line-clamp-2`}>
          {title.trim() || "Resource Title"}
        </h4>
        {!compact && subtitle?.trim() && (
          <p className="text-xs text-white/80 line-clamp-2">{subtitle}</p>
        )}
      </div>

      <div className={`border-t pt-2 flex items-center justify-between text-[10px] text-white/75 ${theme.rule}`}>
        <span className="truncate">{authorName?.trim() || "Educator"}</span>
        <span className="font-mono shrink-0">{grade}</span>
      </div>
    </div>
  );
};

export function resourceToFrontPageProps(res: ResourceItem): ResourceFrontPageProps {
  return {
    title: res.title,
    category: res.category,
    subject: res.subject,
    grade: res.grade,
    className: res.className,
    term: res.term,
    subtitle: res.frontPageSubtitle,
    school: res.frontPageSchool,
    authorName: res.author?.name,
    accent: res.frontPageAccent || "blue",
    frontPageImageUrl: res.frontPageImageUrl,
  };
}

interface FrontPageEditorProps {
  title: string;
  category: string;
  subject: string;
  grade: string;
  className?: string;
  term?: string;
  authorName?: string;
  frontPageSubtitle: string;
  setFrontPageSubtitle: (v: string) => void;
  frontPageSchool: string;
  setFrontPageSchool: (v: string) => void;
  frontPageAccent: FrontPageAccent;
  setFrontPageAccent: (v: FrontPageAccent) => void;
  frontPageImageUrl: string;
  setFrontPageImageUrl: (v: string) => void;
}

export const FrontPageEditor: React.FC<FrontPageEditorProps> = ({
  title,
  category,
  subject,
  grade,
  className,
  term,
  authorName,
  frontPageSubtitle,
  setFrontPageSubtitle,
  frontPageSchool,
  setFrontPageSchool,
  frontPageAccent,
  setFrontPageAccent,
  frontPageImageUrl,
  setFrontPageImageUrl,
}) => {
  const { authToken } = useAuth();
  const [imageError, setImageError] = React.useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = React.useState(false);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    setImageError(null);
    if (!file) return;

    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    const allowedExts = new Set(["png", "jpg", "jpeg", "webp"]);
    if (!allowedExts.has(ext) || !file.type.startsWith("image/")) {
      setImageError("Please choose a PNG, JPG, or WEBP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setImageError("Cover image must be under 5 MB.");
      return;
    }

    if (authToken) {
      setIsUploadingImage(true);
      try {
        const uploaded = await uploadFileToSupabaseBucket(file, "covers", authToken);
        setFrontPageImageUrl(uploaded.url);
      } catch (err: any) {
        setImageError(err?.message || "Failed to upload cover image to bucket.");
      } finally {
        setIsUploadingImage(false);
      }
      return;
    }

    const dataUrl = await readSafeImageDataUrl(file);
    if (!dataUrl) {
      setImageError("Please choose a PNG, JPG, or WEBP image under 2 MB.");
      return;
    }
    setFrontPageImageUrl(dataUrl);
  };

  const accents: { id: FrontPageAccent; label: string; dot: string }[] = [
    { id: "blue", label: "Blue", dot: "bg-blue-600" },
    { id: "purple", label: "Purple", dot: "bg-purple-600" },
    { id: "teal", label: "Teal", dot: "bg-teal-600" },
    { id: "amber", label: "Amber", dot: "bg-amber-600" },
    { id: "slate", label: "Slate", dot: "bg-slate-700" },
  ];

  return (
    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
          Resource Front Page
        </span>
        {frontPageImageUrl && (
          <button
            type="button"
            onClick={() => setFrontPageImageUrl("")}
            className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline"
          >
            Remove Cover Image
          </button>
        )}
      </div>

      {/* Live Front Page Preview */}
      <ResourceFrontPage
        title={title}
        category={category}
        subject={subject}
        grade={grade}
        className={className}
        term={term}
        subtitle={frontPageSubtitle}
        school={frontPageSchool}
        authorName={authorName}
        accent={frontPageAccent}
        frontPageImageUrl={frontPageImageUrl}
        compact
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Front Page Header / School
          </label>
          <input
            type="text"
            value={frontPageSchool}
            onChange={(e) => setFrontPageSchool(e.target.value)}
            placeholder="e.g. St. Thomas Academy"
            className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Front Page Subtitle
          </label>
          <input
            type="text"
            value={frontPageSubtitle}
            onChange={(e) => setFrontPageSubtitle(e.target.value)}
            placeholder="e.g. Term 1 Weekly Syllabus Guide"
            className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mr-1">
            Cover Theme:
          </span>
          {accents.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setFrontPageAccent(a.id)}
              title={a.label}
              className={`w-5 h-5 rounded-md ${a.dot} transition-transform ${
                frontPageAccent === a.id ? "ring-2 ring-offset-2 ring-slate-900 dark:ring-white scale-110" : "opacity-75 hover:opacity-100"
              }`}
            />
          ))}
        </div>

        <label className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer inline-flex items-center gap-1.5">
          <FileImage className="w-3.5 h-3.5 text-blue-600" />
          <span>
            {isUploadingImage
              ? "Uploading cover..."
              : frontPageImageUrl
              ? "Change Front Page Image"
              : "Upload Front Page Image"}
          </span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={isUploadingImage}
            onChange={handleImageUpload}
            className="hidden"
          />
        </label>
      </div>

      {imageError && (
        <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">{imageError}</p>
      )}
    </div>
  );
};
