import { FileType, FrontPageAccent, ResourceCategory, ResourceItem } from "../types";

export function detectFileType(file: File | null, category: ResourceCategory): FileType {
  if (file) {
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext === "docx" || ext === "doc") return "DOCX";
    if (ext === "pptx" || ext === "ppt") return "PPTX";
    if (ext === "zip" || ext === "rar") return "ZIP";
    if (ext === "mp4" || ext === "mov" || ext === "avi") return "MP4";
    if (ext === "pdf") return "PDF";
  }
  if (category === "AI Teaching Tools") return "AI Prompt";
  if (category === "Teaching Videos") return "MP4";
  return "PDF";
}

export function readFileAsDataUrl(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    // Keep localStorage within browser quota (~2MB max per inline file)
    if (file.size > 2 * 1024 * 1024) {
      resolve(undefined);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      resolve(typeof reader.result === "string" ? reader.result : undefined);
    };
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(file);
  });
}

export function readSafeImageDataUrl(file: File): Promise<string | undefined> {
  if (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024) {
    return Promise.resolve(undefined);
  }
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      // Restrict to raster/safe image data URLs (avoid svg script vectors if untrusted)
      if (
        result.startsWith("data:image/png;base64,") ||
        result.startsWith("data:image/jpeg;base64,") ||
        result.startsWith("data:image/jpg;base64,") ||
        result.startsWith("data:image/webp;base64,")
      ) {
        resolve(result);
      } else {
        resolve(undefined);
      }
    };
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(file);
  });
}

export function triggerResourceDownload(res: ResourceItem): void {
  const safeSlug = res.title.replace(/[^a-z0-9]/gi, "_").toLowerCase() || "edusource_resource";

  if (res.fileDataUrl) {
    const a = document.createElement("a");
    a.href = res.fileDataUrl;
    a.download = res.fileName || `${safeSlug}.${res.fileType.toLowerCase().replace(/\s+/g, "_")}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  }

  const content = [
    res.frontPageSchool || "EduSource Curriculum Resource",
    `========================================`,
    `FRONT PAGE SUMMARY`,
    `Title: ${res.title}`,
    res.frontPageSubtitle ? `Subtitle: ${res.frontPageSubtitle}` : null,
    res.className ? `Class: ${res.className}` : null,
    res.term ? `Term: ${res.term}` : null,
    `Category: ${res.category}`,
    `Subject: ${res.subject}`,
    `Grade Level: ${res.grade}`,
    `Curriculum: ${res.curriculum}`,
    `Author: ${res.author.name} (${res.author.role})`,
    `Created: ${res.createdAt}`,
    ``,
    `Description:`,
    res.description,
    res.sampleContent ? `\nContent Preview:\n${res.sampleContent}` : "",
  ]
    .filter((line) => line !== null)
    .join("\n");

  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${safeSlug}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function getInitialAvatarDataUrl(name: string, bgHex = "#2563EB"): string {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "ES";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" rx="24" fill="${bgHex}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="34" font-weight="700">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const FRONT_PAGE_PALETTES: Record<FrontPageAccent, { from: string; to: string; accent: string }> = {
  blue: { from: "#0F172A", to: "#1D4ED8", accent: "#93C5FD" },
  purple: { from: "#1E1B4B", to: "#6D28D9", accent: "#DDD6FE" },
  teal: { from: "#042F2E", to: "#0F766E", accent: "#99F6E4" },
  amber: { from: "#451A03", to: "#B45309", accent: "#FDE68A" },
  slate: { from: "#0F172A", to: "#334155", accent: "#CBD5E1" },
};

export function getResourceCoverDataUrl(
  category: string,
  subject: string,
  title = "",
  className = "",
  term = "",
  accent: FrontPageAccent = "blue"
): string {
  const esc = (str: string) => str.replace(/[<>&"]/g, "").slice(0, 46);
  const pal = FRONT_PAGE_PALETTES[accent] || FRONT_PAGE_PALETTES.blue;
  const safeCat = esc(category);
  const safeSubj = esc(subject);
  const safeTitle = esc(title || `${subject} ${category}`);
  const metaLine = [className, term].filter(Boolean).map(esc).join(" · ") || safeSubj;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360" viewBox="0 0 600 360"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${pal.from}"/><stop offset="100%" stop-color="${pal.to}"/></linearGradient></defs><rect width="600" height="360" fill="url(#g)"/><rect x="28" y="28" width="544" height="304" rx="14" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/><text x="48" y="72" fill="${pal.accent}" font-family="system-ui, sans-serif" font-size="14" font-weight="700">${safeCat}</text><text x="48" y="150" fill="#FFFFFF" font-family="system-ui, sans-serif" font-size="24" font-weight="800">${safeTitle}</text><text x="48" y="192" fill="${pal.accent}" font-family="system-ui, sans-serif" font-size="15" font-weight="600">${metaLine}</text><text x="48" y="304" fill="rgba(255,255,255,0.75)" font-family="system-ui, sans-serif" font-size="12" font-weight="600">${safeSubj}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Returns true strictly for resources uploaded or approved & published by Admin.
 * Teachers and public counters only reflect Admin-published items.
 */
export function isAdminPublishedResource(res: ResourceItem): boolean {
  if (res.status === "pending" || res.status === "rejected") {
    return false;
  }
  const role = res.author?.role?.toLowerCase() || "";
  const authorName = res.author?.name?.toLowerCase() || "";
  const tags = res.tags || [];
  return (
    res.status === "published" ||
    res.uploadedByRole === "admin" ||
    role.includes("admin") ||
    authorName.includes("admin") ||
    tags.includes("Official Admin") ||
    tags.includes("Admin Upload") ||
    res.id.startsWith("admin-")
  );
}
