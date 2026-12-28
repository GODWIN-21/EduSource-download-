import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AcademicTerm,
  AdminClassItem,
  GradeLevel,
  ResourceItem,
} from "../types";
import { SUBJECTS } from "../data/subjects";
import {
  getInitialAvatarDataUrl,
  getResourceCoverDataUrl,
  uploadFileToSupabaseBucket,
} from "../utils/resourceFile";
import {
  AlertCircle,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Download,
  ExternalLink,
  Edit3,
  Eye,
  FileText,
  FileUp,
  Layers,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Sprout,
  Trees,
  Users,
  Waves,
  X,
} from "lucide-react";

interface AdminLessonNoteStudioProps {
  authToken: string | null;
  classes: AdminClassItem[];
  resources: ResourceItem[];
  onUploadResource: (newResource: ResourceItem) => Promise<{ ok: boolean; error?: string }> | void;
  onAddSubjectToClass: (classId: string, subjectName: string) => void;
  showToast: (message: string) => void;
}

interface GeoAreaOption {
  id: string;
  label: string;
  shortHint: string;
  avoidHint: string;
  icon: React.FC<{ className?: string }>;
}

interface NaccaStrandItem {
  name: string;
  subStrands: string[];
}

interface NaccaCurriculumMeta {
  id: string;
  curriculumType?: "kg" | "primary" | "jhs";
  levels?: string[];
  subjectOptions?: string[];
  subject: string;
  title: string;
  shortTitle: string;
  filename: string;
  publicPath: string;
  periodsPerWeek: string;
  defaultDuration: string;
  totalPages: number;
  extractedChars: number;
  avgCharsPerPage: number;
  textPages: number;
  levelPageCounts: Record<string, number>;
  lowTextWarning: boolean;
  indicatorCount: number;
  sampleIndicators: string[];
  strandsByLevel: Record<string, NaccaStrandItem[]>;
  specialNote?: string;
}

interface NaccaPreviewData {
  id: string;
  subject: string;
  citation: string;
  matchedPages: number[];
  matchedIndicators: string[];
  previewText: string;
  specialNote?: string;
}

const GEO_AREA_OPTIONS: GeoAreaOption[] = [
  {
    id: "rural",
    label: "Rural Community",
    shortHint: "Local natural objects, outdoor space, chalkboard & peer tasks",
    avoidHint: "No projectors, internet, elevators, or store-bought kits assumed",
    icon: Trees,
  },
  {
    id: "urban",
    label: "Urban / City Area",
    shortHint: "Shops, paved roads, transport, everyday packaging & role-play",
    avoidHint: "Does not assume learners own farms, livestock, or canoes",
    icon: Building2,
  },
  {
    id: "peri-urban",
    label: "Peri-Urban / Semi-Urban",
    shortHint: "Local markets, artisan workshops, transport stops & mixed homes",
    avoidHint: "Balanced access; no mandatory laptops or home Wi-Fi",
    icon: MapPin,
  },
  {
    id: "coastal",
    label: "Coastal / Fishing",
    shortHint: "Sand, shells, breezes, fish markets & dry safe demonstrations",
    avoidHint: "No inland-only examples or unsupervised shoreline tasks",
    icon: Waves,
  },
  {
    id: "farming",
    label: "Farming / Agricultural",
    shortHint: "Seeds, soil samples, seasons, crops & local market sorting",
    avoidHint: "No office/factory assumptions or hazardous farm tools",
    icon: Sprout,
  },
  {
    id: "low-resource",
    label: "Low-Resource / Multi-Grade",
    shortHint: "Pebbles, bottle tops, slate, chants & peer-tutoring pairs",
    avoidHint: "No photocopies for every learner, electricity, or screens",
    icon: Users,
  },
];

const TERMS: AcademicTerm[] = ["Term 1", "Term 2", "Term 3"];
const GRADE_LEVELS: GradeLevel[] = [
  "Kindergarten",
  "Grade 1-3 (Primary)",
  "Grade 4-6 (Upper Primary)",
  "Grade 7-9 (Junior High)",
  "Grade 10-12 (Senior High)",
  "All Grades",
];
const ACCEPTED_DOC_EXTS = [".pdf", ".docx", ".txt", ".md", ".csv"];
const MAX_DOC_BYTES = 8 * 1024 * 1024;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function LessonNotePreview({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const nodes: React.ReactNode[] = [];
  let listItems: string[] = [];
  let listType: "ul" | "ol" | null = null;

  const flushList = (keySuffix: number) => {
    if (!listType || listItems.length === 0) return;
    if (listType === "ul") {
      nodes.push(
        <ul
          key={`ul-${keySuffix}`}
          className="list-disc pl-5 space-y-1.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed"
        >
          {listItems.map((item, i) => (
            <li key={i}>{renderInlineBold(item)}</li>
          ))}
        </ul>
      );
    } else {
      nodes.push(
        <ol
          key={`ol-${keySuffix}`}
          className="list-decimal pl-5 space-y-1.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed"
        >
          {listItems.map((item, i) => (
            <li key={i}>{renderInlineBold(item)}</li>
          ))}
        </ol>
      );
    }
    listItems = [];
    listType = null;
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList(idx);
      return;
    }

    if (/^---+$/.test(trimmed)) {
      flushList(idx);
      nodes.push(<hr key={`hr-${idx}`} className="border-slate-200 dark:border-slate-800 my-2" />);
      return;
    }

    if (trimmed.startsWith("# ")) {
      flushList(idx);
      nodes.push(
        <h2 key={`h1-${idx}`} className="text-base font-bold text-slate-900 dark:text-white pt-1">
          {renderInlineBold(trimmed.slice(2).trim())}
        </h2>
      );
      return;
    }

    if (trimmed.startsWith("## ")) {
      flushList(idx);
      nodes.push(
        <h3
          key={`h2-${idx}`}
          className="text-sm font-bold text-purple-700 dark:text-purple-300 pt-3 border-t border-slate-100 dark:border-slate-800/80 first:border-t-0 first:pt-0"
        >
          {renderInlineBold(trimmed.slice(3).trim())}
        </h3>
      );
      return;
    }

    if (trimmed.startsWith("### ")) {
      flushList(idx);
      nodes.push(
        <h4 key={`h3-${idx}`} className="text-xs font-bold text-slate-900 dark:text-slate-100 pt-1.5">
          {renderInlineBold(trimmed.slice(4).trim())}
        </h4>
      );
      return;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      if (listType !== "ul") {
        flushList(idx);
        listType = "ul";
      }
      listItems.push(trimmed.replace(/^[-*]\s+/, ""));
      return;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      if (listType !== "ol") {
        flushList(idx);
        listType = "ol";
      }
      listItems.push(trimmed.replace(/^\d+\.\s+/, ""));
      return;
    }

    flushList(idx);
    nodes.push(
      <p key={`p-${idx}`} className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
        {renderInlineBold(trimmed)}
      </p>
    );
  });

  flushList(lines.length);
  return <div className="space-y-2">{nodes}</div>;
}

function buildWordCompatibleDocHtml(title: string, markdown: string, metaLine: string): string {
  const escapedTitle = escapeHtml(title);
  const escapedMeta = escapeHtml(metaLine);
  const bodyHtml = markdown
    .split(/\r?\n/)
    .map((rawLine) => {
      const escaped = escapeHtml(rawLine.trim()).replace(
        /\*\*([^*]+)\*\*/g,
        "<strong>$1</strong>"
      );
      if (!escaped) return "";
      if (rawLine.trim().startsWith("## ")) {
        return `<h2 style="color:#4c1d95;border-bottom:1px solid #ddd;padding-bottom:4px;margin-top:18px;font-size:14pt;">${escapeHtml(
          rawLine.trim().slice(3)
        )}</h2>`;
      }
      if (rawLine.trim().startsWith("### ")) {
        return `<h3 style="color:#0f172a;margin-top:12px;font-size:12pt;">${escapeHtml(
          rawLine.trim().slice(4)
        )}</h3>`;
      }
      if (rawLine.trim().startsWith("# ")) {
        return `<h1 style="color:#0f172a;font-size:16pt;">${escapeHtml(rawLine.trim().slice(2))}</h1>`;
      }
      if (/^[-*]\s+/.test(rawLine.trim())) {
        return `<p style="margin:3px 0 3px 18px;font-size:10.5pt;">&bull; ${escaped.replace(
          /^[-*]\s+/,
          ""
        )}</p>`;
      }
      return `<p style="margin:5px 0;font-size:10.5pt;line-height:1.45;">${escaped}</p>`;
    })
    .filter(Boolean)
    .join("\n");

  return [
    "<!DOCTYPE html>",
    '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">',
    '<head><meta charset="utf-8"><title>' + escapedTitle + "</title></head>",
    '<body style="font-family:Calibri,Arial,sans-serif;color:#1e293b;margin:24px;">',
    `<h1 style="color:#0f172a;margin-bottom:4px;font-size:18pt;">${escapedTitle}</h1>`,
    `<p style="color:#475569;font-size:10pt;margin-top:0;margin-bottom:16px;">${escapedMeta}</p>`,
    bodyHtml,
    "</body></html>",
  ].join("\n");
}

export const AdminLessonNoteStudio: React.FC<AdminLessonNoteStudioProps> = ({
  authToken,
  classes,
  resources,
  onUploadResource,
  onAddSubjectToClass,
  showToast,
}) => {
  // Server-side OpenAI configuration status (never stores or prompts for API key)
  const [apiStatus, setApiStatus] = useState<{
    loading: boolean;
    configured: boolean;
    model: string;
    error: string | null;
  }>({ loading: true, configured: false, model: "gpt-4o-mini", error: null });

  // Form State
  const [geoArea, setGeoArea] = useState<string>("rural");
  const [communityContext, setCommunityContext] = useState<string>("");
  const [selectedClassId, setSelectedClassId] = useState<string>(classes[0]?.id || "");
  const [grade, setGrade] = useState<GradeLevel>("Grade 4-6 (Upper Primary)");
  const [term, setTerm] = useState<AcademicTerm>(classes[0]?.term || "Term 1");
  const [subject, setSubject] = useState<string>(classes[0]?.subjects[0] || SUBJECTS[0].name);
  const [isCreatingSubject, setIsCreatingSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [weekLabel, setWeekLabel] = useState("Week 1");
  const [topic, setTopic] = useState("");
  const [duration, setDuration] = useState("60 minutes");
  const [classSize, setClassSize] = useState("35-45 learners");
  const [specificFocus, setSpecificFocus] = useState("");

  // Source Reference Mode & Built-in NaCCA Curriculum
  const [sourceMode, setSourceMode] = useState<"nacca" | "custom">("nacca");
  const [curricula, setCurricula] = useState<NaccaCurriculumMeta[]>([]);
  const [curriculaLoading, setCurriculaLoading] = useState(false);
  const [curriculaError, setCurriculaError] = useState<string | null>(null);
  const [selectedCurriculumId, setSelectedCurriculumId] = useState<string>("");
  const [curriculumLevel, setCurriculumLevel] = useState<string>("B7");
  const [selectedPrimarySubject, setSelectedPrimarySubject] = useState<string>("");
  const [selectedStrand, setSelectedStrand] = useState<string>("");
  const [selectedSubStrand, setSelectedSubStrand] = useState<string>("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<NaccaPreviewData | null>(null);

  // Source Reference Document / Text
  const [uploadedFile, setUploadedFile] = useState<{
    name: string;
    size: number;
    mimeType: string;
    base64Data: string;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [sourceText, setSourceText] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Generation State
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [lessonNote, setLessonNote] = useState<string>("");
  const [lastMeta, setLastMeta] = useState<{
    model: string;
    geoAreaLabel: string;
    sourceSummary: string;
    generatedAt: string;
    curriculumCitation?: string;
    matchedPages?: number[];
    matchedIndicators?: string[];
  } | null>(null);
  const [viewMode, setViewMode] = useState<"preview" | "edit">("preview");
  const [copied, setCopied] = useState(false);

  // Publish to Library Modal
  const [isPublishOpen, setIsPublishOpen] = useState(false);
  const [publishTitle, setPublishTitle] = useState("");
  const [publishDescription, setPublishDescription] = useState("");
  const [publishAuthor, setPublishAuthor] = useState("EduSource Curriculum Team");
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  const selectedClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) || null,
    [classes, selectedClassId]
  );

  const subjectOptions = useMemo(() => {
    const names = new Set<string>();
    if (selectedClass) {
      selectedClass.subjects.forEach((s) => names.add(s));
    }
    classes.forEach((c) => c.subjects.forEach((s) => names.add(s)));
    resources.forEach((r) => {
      if (r.subject) names.add(r.subject);
    });
    SUBJECTS.forEach((s) => names.add(s.name));
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [classes, resources, selectedClass]);

  const activeGeoOption = useMemo(
    () => GEO_AREA_OPTIONS.find((opt) => opt.id === geoArea) || GEO_AREA_OPTIONS[0],
    [geoArea]
  );

  const checkApiStatus = useCallback(async () => {
    if (!authToken) {
      setApiStatus({
        loading: false,
        configured: false,
        model: "gpt-4o-mini",
        error: "Sign in as Admin to check OpenAI configuration status.",
      });
      return;
    }
    setApiStatus((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await fetch("/api/admin/lesson-note-status", {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Could not verify OpenAI status.");
      }
      setApiStatus({
        loading: false,
        configured: Boolean(data?.configured),
        model: typeof data?.model === "string" ? data.model : "gpt-4o-mini",
        error: null,
      });
    } catch (err: any) {
      setApiStatus({
        loading: false,
        configured: false,
        model: "gpt-4o-mini",
        error: err?.message || "Failed to check OpenAI status.",
      });
    }
  }, [authToken]);

  useEffect(() => {
    checkApiStatus();
  }, [checkApiStatus]);

  const fetchCurricula = useCallback(async () => {
    if (!authToken) return;
    setCurriculaLoading(true);
    setCurriculaError(null);
    try {
      const res = await fetch("/api/admin/curricula", {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to load NaCCA curricula.");
      }
      const list: NaccaCurriculumMeta[] = Array.isArray(data?.curricula)
        ? data.curricula
        : [];
      setCurricula(list);
      if (list.length > 0) {
        setSelectedCurriculumId((prev) => {
          if (prev && list.some((item) => item.id === prev)) return prev;
          return list[0].id;
        });
      }
    } catch (err) {
      setCurriculaError(
        err instanceof Error ? err.message : "Could not load built-in curricula."
      );
    } finally {
      setCurriculaLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    fetchCurricula();
  }, [fetchCurricula]);

  const activeCurriculum = useMemo(
    () => curricula.find((c) => c.id === selectedCurriculumId) || null,
    [curricula, selectedCurriculumId]
  );

  const effectiveLevels = useMemo<string[]>(() => {
    if (activeCurriculum?.levels && activeCurriculum.levels.length > 0) {
      return activeCurriculum.levels;
    }
    return ["B7", "B8", "B9"];
  }, [activeCurriculum]);

  const primarySubjectPacks = useMemo<string[]>(() => {
    if (activeCurriculum?.curriculumType !== "primary") return [];
    return activeCurriculum.subjectOptions || [];
  }, [activeCurriculum]);

  const mapLevelToGrade = useCallback((lvl: string): GradeLevel => {
    if (lvl === "KG1" || lvl === "KG2") return "Kindergarten";
    if (lvl === "B1" || lvl === "B2" || lvl === "B3") return "Grade 1-3 (Primary)";
    if (lvl === "B4" || lvl === "B5" || lvl === "B6") return "Grade 4-6 (Upper Primary)";
    return "Grade 7-9 (Junior High)";
  }, []);

  const formatLevelLabel = useCallback((lvl: string): string => {
    if (lvl === "KG1") return "KG 1";
    if (lvl === "KG2") return "KG 2";
    if (lvl === "B1") return "B1 (P1)";
    if (lvl === "B2") return "B2 (P2)";
    if (lvl === "B3") return "B3 (P3)";
    if (lvl === "B4") return "B4 (P4)";
    if (lvl === "B5") return "B5 (P5)";
    if (lvl === "B6") return "B6 (P6)";
    if (lvl === "B7") return "B7 (JHS 1)";
    if (lvl === "B8") return "B8 (JHS 2)";
    if (lvl === "B9") return "B9 (JHS 3)";
    return lvl;
  }, []);

  useEffect(() => {
    if (!activeCurriculum) return;
    if (!effectiveLevels.includes(curriculumLevel)) {
      const nextLvl = effectiveLevels[0] || "B7";
      setCurriculumLevel(nextLvl);
      setGrade(mapLevelToGrade(nextLvl));
    }
    if (
      activeCurriculum.curriculumType === "primary" &&
      primarySubjectPacks.length > 0 &&
      !primarySubjectPacks.includes(selectedPrimarySubject)
    ) {
      setSelectedPrimarySubject(primarySubjectPacks[0]);
      setSubject(primarySubjectPacks[0]);
    }
  }, [
    activeCurriculum,
    curriculumLevel,
    effectiveLevels,
    mapLevelToGrade,
    primarySubjectPacks,
    selectedPrimarySubject,
  ]);

  const availableStrands = useMemo<NaccaStrandItem[]>(() => {
    if (!activeCurriculum) return [];
    const rawStrands = activeCurriculum.strandsByLevel?.[curriculumLevel] || [];
    if (
      activeCurriculum.curriculumType === "primary" &&
      selectedPrimarySubject
    ) {
      const prefix = `${selectedPrimarySubject} —`;
      return rawStrands.filter((s) => s.name.startsWith(prefix));
    }
    return rawStrands;
  }, [activeCurriculum, curriculumLevel, selectedPrimarySubject]);

  const availableSubStrands = useMemo<string[]>(() => {
    if (!selectedStrand) return [];
    const strandObj = availableStrands.find((s) => s.name === selectedStrand);
    return strandObj?.subStrands || [];
  }, [availableStrands, selectedStrand]);

  const handleSelectCurriculum = useCallback(
    (nextId: string) => {
      setSelectedCurriculumId(nextId);
      setSelectedStrand("");
      setSelectedSubStrand("");
      setPreviewData(null);
      setPreviewError(null);
      const found = curricula.find((c) => c.id === nextId);
      if (found) {
        const nextLevels =
          found.levels && found.levels.length > 0 ? found.levels : ["B7", "B8", "B9"];
        const nextLevel = nextLevels[0];
        setCurriculumLevel(nextLevel);
        setGrade(mapLevelToGrade(nextLevel));

        if (
          found.curriculumType === "primary" &&
          found.subjectOptions &&
          found.subjectOptions.length > 0
        ) {
          setSelectedPrimarySubject(found.subjectOptions[0]);
          setSubject(found.subjectOptions[0]);
        } else {
          setSelectedPrimarySubject("");
          setSubject(found.subject);
        }

        if (found.defaultDuration) {
          setDuration(found.defaultDuration);
        }
      }
    },
    [curricula, mapLevelToGrade]
  );

  const handlePrimarySubjectChange = useCallback((nextSubject: string) => {
    setSelectedPrimarySubject(nextSubject);
    if (nextSubject) {
      setSubject(nextSubject);
    }
    setSelectedStrand("");
    setSelectedSubStrand("");
    setPreviewData(null);
    setPreviewError(null);
  }, []);

  const handleLevelChange = useCallback(
    (nextLevel: string) => {
      setCurriculumLevel(nextLevel);
      setGrade(mapLevelToGrade(nextLevel));
      setSelectedStrand("");
      setSelectedSubStrand("");
      setPreviewData(null);
      setPreviewError(null);
    },
    [mapLevelToGrade]
  );

  const handleTogglePreview = useCallback(async () => {
    if (previewOpen) {
      setPreviewOpen(false);
      return;
    }
    if (!selectedCurriculumId || !authToken) return;
    setPreviewOpen(true);
    setPreviewLoading(true);
    setPreviewError(null);
    try {
      const params = new URLSearchParams({
        level: curriculumLevel,
        strand: selectedStrand,
        subStrand: selectedSubStrand,
        topic: topic.trim(),
        specificFocus: specificFocus.trim(),
      });
      if (activeCurriculum?.curriculumType === "primary" && selectedPrimarySubject) {
        params.set("subject", selectedPrimarySubject);
      }
      const res = await fetch(
        `/api/admin/curricula/${encodeURIComponent(selectedCurriculumId)}/preview?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${authToken}` },
        }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to load curriculum extract.");
      }
      setPreviewData(data as NaccaPreviewData);
    } catch (err) {
      setPreviewError(
        err instanceof Error ? err.message : "Could not preview curriculum extract."
      );
      setPreviewData(null);
    } finally {
      setPreviewLoading(false);
    }
  }, [
    activeCurriculum,
    authToken,
    curriculumLevel,
    previewOpen,
    selectedCurriculumId,
    selectedPrimarySubject,
    selectedStrand,
    selectedSubStrand,
    specificFocus,
    topic,
  ]);

  const handleClassChange = (nextClassId: string) => {
    setSelectedClassId(nextClassId);
    const found = classes.find((c) => c.id === nextClassId);
    if (found) {
      setTerm(found.term);
      if (found.subjects.length > 0 && !isCreatingSubject) {
        setSubject(found.subjects[0]);
      }
    }
  };

  const processReferenceFile = (file: File | null) => {
    setGenerateError(null);
    if (!file) {
      setUploadedFile(null);
      return;
    }

    const lower = file.name.toLowerCase();
    const validExt = ACCEPTED_DOC_EXTS.some((ext) => lower.endsWith(ext));
    if (!validExt) {
      setGenerateError("Unsupported file type. Please upload a PDF, DOCX, TXT, MD, or CSV document.");
      return;
    }
    if (file.size > MAX_DOC_BYTES) {
      setGenerateError("Reference document must be 8 MB or smaller.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) {
        setGenerateError("Could not read the selected file. Please try again.");
        return;
      }
      setUploadedFile({
        name: file.name,
        size: file.size,
        mimeType: file.type || "application/octet-stream",
        base64Data: result,
      });
    };
    reader.onerror = () => {
      setGenerateError("Failed to read the uploaded file.");
    };
    reader.readAsDataURL(file);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) {
      setGenerateError("Please sign in as an Administrator to generate lesson notes.");
      return;
    }

    const resolvedSubject = (isCreatingSubject ? newSubjectName : subject).trim();
    if (!resolvedSubject) {
      setGenerateError("Please select or enter a subject name.");
      return;
    }

    if (sourceMode === "nacca") {
      if (!selectedCurriculumId) {
        setGenerateError(
          "Please select one of the built-in NaCCA (KG–JHS) curriculum documents first."
        );
        return;
      }
    } else if (!uploadedFile && !sourceText.trim()) {
      setGenerateError(
        "Please upload a reference document (PDF, DOCX, TXT, MD, CSV) or paste source notes first."
      );
      return;
    }

    setGenerateError(null);
    setIsGenerating(true);

    try {
      const res = await fetch("/api/admin/generate-lesson-note", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          curriculumId: sourceMode === "nacca" ? selectedCurriculumId : "",
          curriculumLevel: sourceMode === "nacca" ? curriculumLevel : "",
          strand: sourceMode === "nacca" ? selectedStrand : "",
          subStrand: sourceMode === "nacca" ? selectedSubStrand : "",
          geoArea,
          communityContext: communityContext.trim(),
          subject: resolvedSubject,
          grade,
          className: selectedClass?.name || "",
          term,
          weekLabel: weekLabel.trim(),
          topic: topic.trim(),
          duration: duration.trim(),
          classSize: classSize.trim(),
          specificFocus: specificFocus.trim(),
          sourceText: sourceText.trim(),
          document: uploadedFile
            ? {
                name: uploadedFile.name,
                mimeType: uploadedFile.mimeType,
                base64Data: uploadedFile.base64Data,
              }
            : null,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (data?.missingApiKey) {
          setApiStatus((prev) => ({ ...prev, configured: false }));
        }
        throw new Error(data?.error || "Could not generate the lesson note. Please try again.");
      }

      setLessonNote(data.lessonNote || "");
      setLastMeta({
        model: data.model || apiStatus.model,
        geoAreaLabel: data.geoAreaLabel || activeGeoOption.label,
        sourceSummary:
          data.sourceSummary ||
          (sourceMode === "nacca"
            ? activeCurriculum?.shortTitle || "NaCCA CCP Curriculum"
            : uploadedFile?.name || "Pasted source notes"),
        generatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        curriculumCitation: data.curriculumCitation || undefined,
        matchedPages: Array.isArray(data.matchedPages) ? data.matchedPages : undefined,
        matchedIndicators: Array.isArray(data.matchedIndicators) ? data.matchedIndicators : undefined,
      });
      setViewMode("preview");
      showToast(`Generated ${activeGeoOption.label} lesson note.`);
    } catch (err: any) {
      setGenerateError(err?.message || "Generation failed. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = async () => {
    if (!lessonNote) return;
    try {
      await navigator.clipboard.writeText(lessonNote);
      setCopied(true);
      showToast("Lesson note copied to clipboard.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast("Could not copy automatically. Switch to Edit Text to select and copy.");
    }
  };

  const getExportBaseName = () => {
    const resolvedSubject = (isCreatingSubject ? newSubjectName : subject).trim() || "lesson";
    const topicPart = topic.trim() || weekLabel.trim() || "note";
    const raw = `${resolvedSubject}-${activeGeoOption.id}-${topicPart}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    return raw.slice(0, 64) || "edusource-lesson-note";
  };

  const handleDownloadTxt = () => {
    if (!lessonNote) return;
    const blob = new Blob([lessonNote], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${getExportBaseName()}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast("Downloaded lesson note (.txt).");
  };

  const handleDownloadDoc = () => {
    if (!lessonNote) return;
    const resolvedSubject = (isCreatingSubject ? newSubjectName : subject).trim() || "Subject";
    const title = topic.trim()
      ? `${resolvedSubject}: ${topic.trim()}`
      : `${resolvedSubject} Lesson Note (${weekLabel.trim() || term})`;
    const meta = `${selectedClass?.name || grade} · ${term} · Tailored for ${activeGeoOption.label}`;
    const docHtml = buildWordCompatibleDocHtml(title, lessonNote, meta);
    const blob = new Blob(["\ufeff", docHtml], {
      type: "application/msword;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${getExportBaseName()}.doc`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast("Downloaded Word-ready lesson note (.doc).");
  };

  const openPublishModal = () => {
    const resolvedSubject = (isCreatingSubject ? newSubjectName : subject).trim() || "Lesson";
    const defaultTitle = topic.trim()
      ? `${resolvedSubject} – ${topic.trim()} (${activeGeoOption.label})`
      : `${resolvedSubject} ${weekLabel.trim() || term} Lesson Note (${activeGeoOption.label})`;
    setPublishTitle(defaultTitle);
    setPublishDescription(
      `Practical, learner-centered ${resolvedSubject} lesson note tailored for ${activeGeoOption.label.toLowerCase()} learners (${selectedClass?.name || grade}, ${term}).${
        lastMeta?.curriculumCitation ? ` Grounded in ${lastMeta.curriculumCitation}.` : ""
      }`
    );
    setPublishError(null);
    setIsPublishOpen(true);
  };

  const handlePublishResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonNote.trim() || !publishTitle.trim() || isPublishing) return;

    const resolvedSubject = (isCreatingSubject ? newSubjectName : subject).trim();
    if (!resolvedSubject) {
      setPublishError("Please provide a subject before publishing.");
      return;
    }

    setPublishError(null);
    setIsPublishing(true);

    try {
      const meta = `${selectedClass?.name || grade} · ${term} · Tailored for ${activeGeoOption.label}`;
      const docHtml = buildWordCompatibleDocHtml(publishTitle.trim(), lessonNote, meta);
      const docBlob = new Blob(["\ufeff", docHtml], { type: "application/msword" });
      const file = new File([docBlob], `${getExportBaseName()}.doc`, {
        type: "application/msword",
      });

      const uploaded = await uploadFileToSupabaseBucket(file, "resources", authToken);

      const newResource: ResourceItem = {
        id: `admin-ai-lesson-${Date.now()}`,
        title: publishTitle.trim(),
        description: publishDescription.trim(),
        subject: resolvedSubject,
        grade,
        category: "Lesson Plans",
        classId: selectedClass?.id,
        className: selectedClass?.name,
        term: selectedClass ? term : undefined,
        fileType: "DOCX",
        fileSize: uploaded.fileSize,
        fileName: uploaded.fileName,
        fileDataUrl: uploaded.url,
        storagePath: uploaded.path,
        frontPageSubtitle: `Tailored for ${activeGeoOption.label} · Learner-Centered Activities`,
        frontPageAccent: "purple",
        pageCount: Math.max(2, Math.ceil(lessonNote.length / 1800)),
        rating: 5.0,
        ratingCount: 1,
        downloadCount: 0,
        status: "published",
        uploadedByRole: "admin",
        author: {
          name: publishAuthor.trim() || "EduSource Curriculum Team",
          role: "System Admin",
          avatar: getInitialAvatarDataUrl(publishAuthor.trim() || "EduSource", "#7C3AED"),
          verified: true,
        },
        thumbnail: getResourceCoverDataUrl(
          "Lesson Plans",
          resolvedSubject,
          publishTitle.trim(),
          selectedClass?.name || "",
          selectedClass ? term : "",
          "purple"
        ),
        tags: [
          "Lesson Plans",
          resolvedSubject,
          activeGeoOption.label,
          ...(selectedClass ? [selectedClass.name, term] : [grade]),
          "Learner-Centered",
        ],
        createdAt: new Date().toISOString().split("T")[0],
      };

      const result = await onUploadResource(newResource);
      if (result && !result.ok) {
        throw new Error(result.error || "Could not publish resource to library.");
      }

      if (
        selectedClass &&
        !selectedClass.subjects.some((s) => s.toLowerCase() === resolvedSubject.toLowerCase())
      ) {
        onAddSubjectToClass(selectedClass.id, resolvedSubject);
      }

      setIsPublishOpen(false);
      showToast(`Published "${publishTitle.trim()}" to the Resource Library.`);
    } catch (err: any) {
      setPublishError(
        err?.message ||
          "Could not publish to storage right now. You can still download the .doc or .txt file directly."
      );
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Studio Header & Server API Status */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              AI Lesson Note Studio (ChatGPT)
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
            Upload your curriculum document or paste scheme notes, pick the target geographical
            area, and generate simple, practical, learner-centered lesson notes suited to learners&apos;
            real surroundings.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {apiStatus.loading ? (
            <div className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Checking API...
            </div>
          ) : apiStatus.configured ? (
            <div className="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Ready · {apiStatus.model}</span>
            </div>
          ) : (
            <div className="px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs font-semibold text-amber-800 dark:text-amber-200 flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>OpenAI key needed</span>
            </div>
          )}

          <button
            type="button"
            onClick={checkApiStatus}
            disabled={apiStatus.loading}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
            title="Refresh API status"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${apiStatus.loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Missing API Key Setup Guidance (no key input field in UI) */}
      {!apiStatus.loading && !apiStatus.configured && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/80 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs text-amber-900 dark:text-amber-200">
            <p className="font-bold">Add your ChatGPT API key to activate lesson generation</p>
            <p className="leading-relaxed text-amber-800 dark:text-amber-300">
              For security, API keys are never typed into the page. Open{" "}
              <strong>Settings &rarr; Secrets</strong> in AI Studio, add{" "}
              <code className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/60 font-mono text-[11px]">
                OPENAI_API_KEY
              </code>{" "}
              (and optionally{" "}
              <code className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/60 font-mono text-[11px]">
                OPENAI_MODEL
              </code>
              , defaulting to <code className="font-mono text-[11px]">gpt-4o-mini</code>), then click
              the refresh icon above.
            </p>
            {apiStatus.error && (
              <p className="text-[11px] font-medium text-rose-700 dark:text-rose-300 pt-0.5">
                {apiStatus.error}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Main 2-Column Studio Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Input Form & Reference Document */}
        <form
          onSubmit={handleGenerate}
          className="xl:col-span-5 space-y-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6"
        >
          {/* Step 1: Geographical Area Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                1. Target Geographical Area
              </label>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Adapts examples &amp; TLMs
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {GEO_AREA_OPTIONS.map((option) => {
                const Icon = option.icon;
                const isSelected = geoArea === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setGeoArea(option.id)}
                    id={`lesson-geo-${option.id}`}
                    className={`p-3 rounded-xl border text-left transition-colors space-y-1 ${
                      isSelected
                        ? "border-purple-600 bg-purple-50 dark:bg-purple-950/40 dark:border-purple-500"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-purple-300 dark:hover:border-purple-700"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isSelected
                            ? "text-purple-700 dark:text-purple-300"
                            : "text-slate-500 dark:text-slate-400"
                        }`}
                      />
                      <span
                        className={`text-xs font-bold ${
                          isSelected
                            ? "text-purple-900 dark:text-purple-100"
                            : "text-slate-800 dark:text-slate-200"
                        }`}
                      >
                        {option.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                      {option.shortHint}
                    </p>
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 px-1">
              <strong className="text-slate-700 dark:text-slate-300">Guardrail:</strong>{" "}
              {activeGeoOption.avoidHint}.
            </p>

            <input
              type="text"
              value={communityContext}
              onChange={(e) => setCommunityContext(e.target.value)}
              placeholder="Optional local note (e.g. No electricity, cocoa-growing town, bilingual Twi/English)"
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {/* Step 2: Curriculum Source (Built-in NaCCA or Custom Upload / Paste) */}
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              2. Reference Curriculum or Source Notes
            </label>

            {/* Source Mode Switcher */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setSourceMode("nacca")}
                className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] font-bold transition-colors ${
                  sourceMode === "nacca"
                    ? "bg-white dark:bg-slate-900 text-purple-700 dark:text-purple-300 shadow-sm border border-purple-200 dark:border-purple-800"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Database className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Built-in NaCCA (KG–JHS)</span>
              </button>
              <button
                type="button"
                onClick={() => setSourceMode("custom")}
                className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] font-bold transition-colors ${
                  sourceMode === "custom"
                    ? "bg-white dark:bg-slate-900 text-purple-700 dark:text-purple-300 shadow-sm border border-purple-200 dark:border-purple-800"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <FileUp className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Upload Custom / Paste</span>
              </button>
            </div>

            {sourceMode === "nacca" ? (
              <div className="space-y-3">
                {curriculaLoading ? (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <Loader2 className="w-4 h-4 animate-spin text-purple-600 dark:text-purple-400 shrink-0" />
                    Loading official NaCCA (KG–JHS) curricula...
                  </div>
                ) : curriculaError ? (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 space-y-2">
                    <p className="text-xs font-medium text-rose-700 dark:text-rose-300">
                      {curriculaError}
                    </p>
                    <button
                      type="button"
                      onClick={() => void fetchCurricula()}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition-colors"
                    >
                      Retry
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Curriculum Document Selector */}
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        Official NaCCA Curriculum Document ({curricula.length} indexed)
                      </label>
                      <select
                        value={selectedCurriculumId}
                        onChange={(e) => handleSelectCurriculum(e.target.value)}
                        className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      >
                        {curricula.length === 0 && (
                          <option value="">No curricula available</option>
                        )}
                        {[
                          {
                            label: "Kindergarten (KG1–KG2)",
                            items: curricula.filter((c) => c.curriculumType === "kg"),
                          },
                          {
                            label: "Primary — Lower Primary (B1–B3)",
                            items: curricula.filter(
                              (c) =>
                                c.curriculumType === "primary" &&
                                Array.isArray(c.levels) &&
                                c.levels.length > 0 &&
                                c.levels.every((lvl) => ["B1", "B2", "B3"].includes(lvl))
                            ),
                          },
                          {
                            label: "Primary — Upper Primary (B4–B6)",
                            items: curricula.filter(
                              (c) =>
                                c.curriculumType === "primary" &&
                                Array.isArray(c.levels) &&
                                c.levels.length > 0 &&
                                c.levels.every((lvl) => ["B4", "B5", "B6"].includes(lvl))
                            ),
                          },
                          {
                            label: "Primary — Full (B1–B6) & Resource Pack",
                            items: curricula.filter(
                              (c) =>
                                c.curriculumType === "primary" &&
                                !(
                                  Array.isArray(c.levels) &&
                                  c.levels.length > 0 &&
                                  (c.levels.every((lvl) => ["B1", "B2", "B3"].includes(lvl)) ||
                                    c.levels.every((lvl) => ["B4", "B5", "B6"].includes(lvl)))
                                )
                            ),
                          },
                          {
                            label: "Junior High School — CCP (B7–B9)",
                            items: curricula.filter(
                              (c) => c.curriculumType !== "kg" && c.curriculumType !== "primary"
                            ),
                          },
                        ]
                          .filter((group) => group.items.length > 0)
                          .map((group) => (
                            <optgroup key={group.label} label={group.label}>
                              {group.items.map((item) => (
                                <option key={item.id} value={item.id}>
                                  {item.shortTitle} ({item.totalPages}p · {item.indicatorCount} indicators)
                                </option>
                              ))}
                            </optgroup>
                          ))}
                      </select>
                    </div>

                    {/* Primary Subject Pack Selector */}
                    {activeCurriculum?.curriculumType === "primary" &&
                      primarySubjectPacks.length > 0 && (
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                            Primary Subject Pack ({primarySubjectPacks.length} subjects)
                          </label>
                          <select
                            value={selectedPrimarySubject}
                            onChange={(e) => handlePrimarySubjectChange(e.target.value)}
                            className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                          >
                            {primarySubjectPacks.map((subj) => (
                              <option key={subj} value={subj}>
                                {subj}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                    {/* Level Switcher */}
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        Curriculum Level
                      </label>
                      <div
                        className={`grid gap-1.5 ${
                          effectiveLevels.length === 2 ? "grid-cols-2" : "grid-cols-3"
                        }`}
                      >
                        {effectiveLevels.map((lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => handleLevelChange(lvl)}
                            className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors ${
                              curriculumLevel === lvl
                                ? "bg-purple-600 text-white border-purple-600"
                                : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-purple-400"
                            }`}
                          >
                            {formatLevelLabel(lvl)}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Strand & Sub-strand */}
                    <div className="grid grid-cols-1 gap-2">
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          Strand
                        </label>
                        <select
                          value={selectedStrand}
                          onChange={(e) => {
                            setSelectedStrand(e.target.value);
                            setSelectedSubStrand("");
                          }}
                          className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        >
                          <option value="">All strands (auto-match topic)</option>
                          {availableStrands.map((st) => (
                            <option key={st.name} value={st.name}>
                              {st.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          Sub-strand
                        </label>
                        <select
                          value={selectedSubStrand}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSelectedSubStrand(val);
                            if (val && !topic.trim()) {
                              setTopic(val);
                            }
                          }}
                          disabled={!selectedStrand || availableSubStrands.length === 0}
                          className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-60"
                        >
                          <option value="">All sub-strands</option>
                          {availableSubStrands.map((sub) => (
                            <option key={sub} value={sub}>
                              {sub}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Metadata & Official PDF Link */}
                    {activeCurriculum && (
                      <div className="p-2.5 rounded-xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-[11px] text-slate-700 dark:text-slate-300 font-medium">
                            <span>{activeCurriculum.periodsPerWeek}</span>
                            <span className="mx-1.5 text-slate-400">·</span>
                            <span>{activeCurriculum.totalPages} pages</span>
                            <span className="mx-1.5 text-slate-400">·</span>
                            <span>{activeCurriculum.indicatorCount} indicators</span>
                          </div>
                          {activeCurriculum.publicPath.startsWith("/assets/") && (
                            <a
                              href={activeCurriculum.publicPath}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 dark:text-purple-300 hover:underline"
                            >
                              Open Official PDF
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>

                        {activeCurriculum.specialNote && (
                          <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-200">
                            {activeCurriculum.specialNote}
                          </div>
                        )}

                        {activeCurriculum.lowTextWarning && (
                          <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-200">
                            Some pages in this PDF contain scanned text or graphics; consider pasting extra excerpt notes below if needed.
                          </div>
                        )}

                        {/* Collapsible Preview Matched Extract */}
                        <div>
                          <button
                            type="button"
                            onClick={() => void handleTogglePreview()}
                            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-purple-200 dark:border-purple-800 text-[11px] font-bold text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/50 transition-colors"
                          >
                            <span>Preview Matched Extract</span>
                            {previewOpen ? (
                              <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                            )}
                          </button>

                          {previewOpen && (
                            <div className="mt-2 p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2">
                              {previewLoading ? (
                                <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  Searching indexed NaCCA PDF...
                                </div>
                              ) : previewError ? (
                                <p className="text-[11px] text-rose-600 dark:text-rose-400">
                                  {previewError}
                                </p>
                              ) : previewData ? (
                                <>
                                  <div className="text-[11px] space-y-1">
                                    <p className="font-bold text-slate-900 dark:text-white">
                                      {previewData.citation}
                                    </p>
                                    {previewData.matchedPages.length > 0 && (
                                      <p className="text-slate-500 dark:text-slate-400 font-mono text-[10px]">
                                        Pages: {previewData.matchedPages.join(", ")}
                                      </p>
                                    )}
                                    {previewData.matchedIndicators.length > 0 && (
                                      <p className="text-purple-700 dark:text-purple-300 font-mono text-[10px]">
                                        Indicators: {previewData.matchedIndicators.slice(0, 6).join(", ")}
                                      </p>
                                    )}
                                  </div>
                                  <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap break-words font-mono text-[10px] leading-relaxed text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                                    {previewData.previewText}
                                  </pre>
                                </>
                              ) : (
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                  No excerpt preview loaded yet.
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Optional Supplemental Notes */}
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        Optional extra notes or local examples (supplements the official NaCCA extract)
                      </label>
                      <textarea
                        rows={3}
                        value={sourceText}
                        onChange={(e) => setSourceText(e.target.value)}
                        placeholder="Optional: add textbook paragraph, local case study, or specific indicator text..."
                        className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.md,.csv"
                  className="hidden"
                  onChange={(e) => processReferenceFile(e.target.files?.[0] || null)}
                />

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    processReferenceFile(e.dataTransfer.files?.[0] || null);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors space-y-1 ${
                    isDragging
                      ? "border-purple-500 bg-purple-50 dark:bg-purple-950/30"
                      : "border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 hover:border-purple-400"
                  }`}
                >
                  <FileUp className="w-5 h-5 text-purple-600 dark:text-purple-400 mx-auto" />
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Click to upload or drag &amp; drop source file
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    PDF, DOCX, TXT, MD, or CSV (max 8 MB)
                  </p>
                </div>

                {uploadedFile && (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {uploadedFile.name}
                        </p>
                        <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                          {formatBytes(uploadedFile.size)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUploadedFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                      className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0"
                      aria-label="Remove uploaded document"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Or paste scheme / curriculum excerpt (can also supplement your uploaded file)
                  </label>
                  <textarea
                    rows={4}
                    value={sourceText}
                    onChange={(e) => setSourceText(e.target.value)}
                    placeholder="Paste strand, content standard, indicator, textbook notes, or learning outline here..."
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Step 3: Lesson Details */}
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              3. Lesson &amp; Classroom Details
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Link to Class (optional)
                </label>
                <select
                  value={selectedClassId}
                  onChange={(e) => handleClassChange(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                >
                  <option value="">No specific class</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name} ({cls.term})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Grade Level
                </label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value as GradeLevel)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                >
                  {GRADE_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Subject
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsCreatingSubject((prev) => !prev)}
                    className="text-[10px] font-semibold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-0.5"
                  >
                    {isCreatingSubject ? (
                      "Choose list"
                    ) : (
                      <>
                        <Plus className="w-2.5 h-2.5" /> New
                      </>
                    )}
                  </button>
                </div>
                {isCreatingSubject ? (
                  <input
                    type="text"
                    required
                    value={newSubjectName}
                    onChange={(e) => setNewSubjectName(e.target.value)}
                    placeholder="e.g. Our World Our People"
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-purple-400 dark:border-purple-600 rounded-xl text-xs text-slate-900 dark:text-white"
                  />
                ) : (
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                  >
                    {subjectOptions.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Academic Term
                </label>
                <select
                  value={term}
                  onChange={(e) => setTerm(e.target.value as AcademicTerm)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                >
                  {TERMS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Week
                </label>
                <input
                  type="text"
                  value={weekLabel}
                  onChange={(e) => setWeekLabel(e.target.value)}
                  placeholder="e.g. Week 4"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Duration
                </label>
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="e.g. 60 minutes"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Topic / Specific Indicator (optional — derived from document if blank)
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Fractions in Everyday Sharing, Sources of Clean Water"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Estimated Class Size
                </label>
                <input
                  type="text"
                  value={classSize}
                  onChange={(e) => setClassSize(e.target.value)}
                  placeholder="e.g. 40 learners"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Extra Focus (optional)
                </label>
                <input
                  type="text"
                  value={specificFocus}
                  onChange={(e) => setSpecificFocus(e.target.value)}
                  placeholder="e.g. Mixed ability pairs"
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {generateError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{generateError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isGenerating}
            id="admin-generate-lesson-note-btn"
            className="w-full py-3 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating {activeGeoOption.label} Lesson Note...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generate Learner-Centered Lesson Note
              </>
            )}
          </button>
        </form>

        {/* RIGHT COLUMN: Generated Lesson Note Workspace */}
        <div className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col min-h-[540px]">
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                Generated Lesson Note
              </h3>
              {lastMeta ? (
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {lastMeta.geoAreaLabel} &middot; {lastMeta.sourceSummary} &middot;{" "}
                    {lastMeta.generatedAt}
                  </p>
                  {lastMeta.curriculumCitation && (
                    <p
                      className="text-[10px] text-indigo-600 dark:text-indigo-400 truncate font-medium"
                      title={lastMeta.curriculumCitation}
                    >
                      {lastMeta.curriculumCitation}
                      {lastMeta.matchedIndicators && lastMeta.matchedIndicators.length > 0
                        ? ` · ${lastMeta.matchedIndicators.slice(0, 4).join(", ")}`
                        : ""}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Simple, practical, learner-centered structure with an Environment Fit Check
                </p>
              )}
            </div>

            {lessonNote && (
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="flex items-center rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode("preview")}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                      viewMode === "preview"
                        ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    <Eye className="w-3 h-3" /> Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("edit")}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                      viewMode === "edit"
                        ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    <Edit3 className="w-3 h-3" /> Edit Text
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  {copied ? "Copied" : "Copy"}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
                >
                  <Download className="w-3 h-3" /> .txt
                </button>

                <button
                  type="button"
                  onClick={handleDownloadDoc}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
                >
                  <Download className="w-3 h-3" /> .doc
                </button>

                <button
                  type="button"
                  onClick={openPublishModal}
                  className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-semibold flex items-center gap-1"
                >
                  <Send className="w-3 h-3" /> Publish
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 p-5 sm:p-6 overflow-y-auto">
            {isGenerating ? (
              <div className="h-full min-h-[380px] flex flex-col items-center justify-center text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/50 flex items-center justify-center">
                  <Loader2 className="w-6 h-6 text-purple-600 dark:text-purple-400 animate-spin" />
                </div>
                <div className="space-y-1 max-w-sm">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    Tailoring activities for {activeGeoOption.label}...
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Reading your reference material and designing simple, practical,
                    learner-centered classroom steps.
                  </p>
                </div>
              </div>
            ) : !lessonNote ? (
              <div className="h-full min-h-[380px] flex flex-col items-center justify-center text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                  <BookOpen className="w-7 h-7 text-slate-400 dark:text-slate-500" />
                </div>
                <div className="space-y-1.5 max-w-md">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Ready to draft your context-aware lesson note
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Choose a geographical environment, attach a PDF/DOCX/TXT reference document (or
                    paste notes), and click <strong>Generate Learner-Centered Lesson Note</strong>.
                    Every draft includes local TLMs, step-by-step learner activities, and an
                    Environment Fit Check.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full max-w-lg pt-2 text-left">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                    <p className="text-[11px] font-bold text-slate-900 dark:text-white">1. Grounded</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Built directly from your uploaded document
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                    <p className="text-[11px] font-bold text-slate-900 dark:text-white">2. Local Fit</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Avoids tools &amp; examples unsuitable for learners
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                    <p className="text-[11px] font-bold text-slate-900 dark:text-white">3. Practical</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Simple, hands-on, learner-centered steps
                    </p>
                  </div>
                </div>
              </div>
            ) : viewMode === "preview" ? (
              <LessonNotePreview content={lessonNote} />
            ) : (
              <textarea
                value={lessonNote}
                onChange={(e) => setLessonNote(e.target.value)}
                rows={24}
                className="w-full h-full min-h-[420px] p-3.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-800 dark:text-slate-200 leading-relaxed focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            )}
          </div>
        </div>
      </div>

      {/* Publish to EduSource Resource Library Modal */}
      {isPublishOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Publish generated lesson note to Resource Library"
        >
          <form
            onSubmit={handlePublishResource}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <span className="text-[11px] font-semibold text-purple-600 dark:text-purple-400">
                  Publish as Verified Lesson Plan
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Add Lesson Note to EduSource Library
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPublishOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Resource Title
                </label>
                <input
                  type="text"
                  required
                  value={publishTitle}
                  onChange={(e) => setPublishTitle(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Publisher Label
                </label>
                <input
                  type="text"
                  value={publishAuthor}
                  onChange={(e) => setPublishAuthor(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={publishDescription}
                  onChange={(e) => setPublishDescription(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Saves as a Word-compatible <code className="font-mono">.doc</code> under{" "}
                <strong>Lesson Plans</strong> &middot; {selectedClass?.name || grade} &middot;{" "}
                {term} &middot; {activeGeoOption.label}.
              </p>

              {publishError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 font-medium">
                  {publishError}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsPublishOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPublishing}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                {isPublishing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Publishing...
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" /> Publish Lesson Note
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
