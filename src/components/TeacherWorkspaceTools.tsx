import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  AcademicTerm,
  LessonChecklistItem,
  ResourceItem,
  SchoolHeaderTemplate,
  TeacherWorkspaceData,
  TermCalendarEvent,
} from "../types";
import { readSafeImageDataUrl } from "../utils/resourceFile";
import {
  CheckSquare,
  Calendar,
  FileBadge,
  Plus,
  Trash2,
  Check,
  Download,
  Cloud,
  CloudOff,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Eye,
  X,
  Save,
  Link2,
} from "lucide-react";

const TERMS: AcademicTerm[] = ["Term 1", "Term 2", "Term 3"];
const WEEKS = Array.from({ length: 12 }, (_, i) => i + 1);

const DEFAULT_HEADER_ACCENTS = [
  { label: "Navy", value: "#000080" },
  { label: "Royal Blue", value: "#1D4ED8" },
  { label: "Emerald", value: "#047857" },
  { label: "Burgundy", value: "#881337" },
  { label: "Purple", value: "#5B21B6" },
  { label: "Slate", value: "#1E293B" },
];

const EVENT_TYPE_STYLES: Record<
  TermCalendarEvent["type"],
  { label: string; badge: string; dot: string }
> = {
  lesson: {
    label: "Lesson",
    badge: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800",
    dot: "bg-blue-500",
  },
  assessment: {
    label: "Assessment / Quiz",
    badge: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800",
    dot: "bg-purple-500",
  },
  break: {
    label: "Break / Holiday",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
    dot: "bg-emerald-500",
  },
  deadline: {
    label: "Deadline / SBA",
    badge: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800",
    dot: "bg-rose-500",
  },
  event: {
    label: "School Event",
    badge: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
    dot: "bg-amber-500",
  },
};

function getStorageKey(userId: string) {
  return `edusource_teacher_workspace_${userId}`;
}

function getDefaultTermStartDate(term: AcademicTerm): string {
  const year = new Date().getFullYear();
  if (term === "Term 1") return `${year}-09-07`;
  if (term === "Term 2") return `${year}-01-12`;
  return `${year}-04-27`;
}

function buildDefaultWorkspace(teacherName: string, schoolName: string): TeacherWorkspaceData {
  return {
    termStartDates: {
      "Term 1": getDefaultTermStartDate("Term 1"),
      "Term 2": getDefaultTermStartDate("Term 2"),
      "Term 3": getDefaultTermStartDate("Term 3"),
    },
    checklists: {
      "Term 1": [
        { id: "chk-t1-1", week: 1, title: "Review Scheme of Learning & prepare lesson plan", completed: false },
        { id: "chk-t1-2", week: 1, title: "Run baseline diagnostic exercise with learners", completed: false },
        { id: "chk-t1-3", week: 2, title: "Introduce Strand 1 core concepts & class notes", completed: false },
        { id: "chk-t1-4", week: 4, title: "Conduct Class Test 1 & record SBA scores", completed: false },
        { id: "chk-t1-5", week: 6, title: "Mid-term review & learner feedback", completed: false },
        { id: "chk-t1-6", week: 11, title: "Revision week with past questions", completed: false },
        { id: "chk-t1-7", week: 12, title: "End-of-term exam & marking scheme review", completed: false },
      ],
      "Term 2": [
        { id: "chk-t2-1", week: 1, title: "Welcome learners & recap Term 1 milestones", completed: false },
        { id: "chk-t2-2", week: 5, title: "Complete Term 2 mid-term assessment", completed: false },
        { id: "chk-t2-3", week: 12, title: "Compile Term 2 SBA sheet & terminal exams", completed: false },
      ],
      "Term 3": [
        { id: "chk-t3-1", week: 1, title: "Final term syllabus kickoff & goals", completed: false },
        { id: "chk-t3-2", week: 10, title: "Mock / promotional revision series", completed: false },
        { id: "chk-t3-3", week: 12, title: "End-of-year assessments & report sheets", completed: false },
      ],
    },
    calendarEvents: {
      "Term 1": [
        { id: "evt-t1-1", week: 1, title: "Term Reopening & Orientation", type: "event", dayLabel: "Mon" },
        { id: "evt-t1-2", week: 4, title: "First Class Quiz (SBA 1)", type: "assessment", dayLabel: "Fri" },
        { id: "evt-t1-3", week: 6, title: "Mid-Term Break", type: "break", dayLabel: "Thu–Fri" },
        { id: "evt-t1-4", week: 9, title: "Group Project Submission", type: "deadline", dayLabel: "Wed" },
        { id: "evt-t1-5", week: 12, title: "End-of-Term Examinations", type: "assessment", dayLabel: "Mon–Fri" },
      ],
      "Term 2": [
        { id: "evt-t2-1", week: 1, title: "Term 2 Resumption", type: "event", dayLabel: "Mon" },
        { id: "evt-t2-2", week: 6, title: "Mid-Term Assessment", type: "assessment", dayLabel: "Thu" },
        { id: "evt-t2-3", week: 12, title: "Term 2 Final Exams", type: "assessment", dayLabel: "Mon–Fri" },
      ],
      "Term 3": [
        { id: "evt-t3-1", week: 1, title: "Term 3 Resumption", type: "event", dayLabel: "Mon" },
        { id: "evt-t3-2", week: 8, title: "SBA Final Entry Deadline", type: "deadline", dayLabel: "Fri" },
        { id: "evt-t3-3", week: 12, title: "Promotional Examinations", type: "assessment", dayLabel: "Mon–Fri" },
      ],
    },
    headerTemplates: [
      {
        id: "tpl-default-1",
        name: "Standard Exam & Lesson Header",
        schoolName: schoolName || "Your School Name",
        motto: "Excellence Through Knowledge & Integrity",
        district: "Metro Education Directorate",
        academicYear: `${new Date().getFullYear()}/${new Date().getFullYear() + 1}`,
        term: "Term 1",
        teacherName: teacherName || "Class Teacher",
        subject: "Mathematics",
        className: "Basic 7 / JHS 1",
        accentColor: "#000080",
        updatedAt: new Date().toISOString(),
      },
    ],
  };
}

function getWeekDateRange(startIso: string, weekNumber: number): { label: string; isCurrent: boolean } {
  const start = new Date(`${startIso}T00:00:00`);
  if (Number.isNaN(start.getTime())) {
    return { label: `Week ${weekNumber}`, isCurrent: false };
  }
  const wkStart = new Date(start.getTime() + (weekNumber - 1) * 7 * 24 * 60 * 60 * 1000);
  const wkEnd = new Date(wkStart.getTime() + 4 * 24 * 60 * 60 * 1000);
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const now = new Date();
  const wkEndInclusive = new Date(wkStart.getTime() + 7 * 24 * 60 * 60 * 1000);
  return {
    label: `${fmt(wkStart)} – ${fmt(wkEnd)}`,
    isCurrent: now >= wkStart && now < wkEndInclusive,
  };
}

export function useTeacherWorkspace(
  userId: string | undefined,
  teacherName: string,
  schoolName: string,
  authToken: string | null
) {
  const [workspace, setWorkspace] = useState<TeacherWorkspaceData>(() => {
    if (userId) {
      try {
        const raw = localStorage.getItem(getStorageKey(userId));
        if (raw) {
          const parsed = JSON.parse(raw) as TeacherWorkspaceData;
          if (parsed && parsed.checklists && parsed.calendarEvents && parsed.headerTemplates) {
            return parsed;
          }
        }
      } catch {
        // fall through to defaults
      }
    }
    return buildDefaultWorkspace(teacherName, schoolName);
  });

  const [syncState, setSyncState] = useState<"synced" | "saving" | "offline">("synced");
  const saveTimerRef = useRef<number | null>(null);

  // Hydrate from server once signed in (keeping local offline cache)
  useEffect(() => {
    if (!userId || !authToken) return;
    let active = true;
    fetch("/api/me/workspace", {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active) return;
        const remote = json?.workspace as TeacherWorkspaceData | null | undefined;
        if (remote && remote.checklists && remote.calendarEvents && remote.headerTemplates) {
          setWorkspace(remote);
          try {
            localStorage.setItem(getStorageKey(userId), JSON.stringify(remote));
          } catch {
            // ignore storage quota errors
          }
        }
        setSyncState("synced");
      })
      .catch(() => {
        if (active) setSyncState("offline");
      });
    return () => {
      active = false;
    };
  }, [userId, authToken]);

  const updateWorkspace = useCallback(
    (updater: (prev: TeacherWorkspaceData) => TeacherWorkspaceData) => {
      setWorkspace((prev) => {
        const next: TeacherWorkspaceData = {
          ...updater(prev),
          updatedAt: new Date().toISOString(),
        };
        if (userId) {
          try {
            localStorage.setItem(getStorageKey(userId), JSON.stringify(next));
          } catch {
            // ignore storage quota errors
          }
        }

        if (authToken) {
          setSyncState("saving");
          if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
          saveTimerRef.current = window.setTimeout(() => {
            fetch("/api/me/workspace", {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${authToken}`,
              },
              body: JSON.stringify({ workspace: next }),
            })
              .then((res) => {
                setSyncState(res.ok ? "synced" : "offline");
              })
              .catch(() => setSyncState("offline"));
          }, 500);
        } else {
          setSyncState("offline");
        }
        return next;
      });
    },
    [userId, authToken]
  );

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  return { workspace, updateWorkspace, syncState };
}

interface WorkspaceSyncBadgeProps {
  syncState: "synced" | "saving" | "offline";
}

const WorkspaceSyncBadge: React.FC<WorkspaceSyncBadgeProps> = ({ syncState }) => {
  if (syncState === "saving") {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-600 dark:text-sky-400">
        <RefreshCw className="w-3 h-3 animate-spin" /> Saving...
      </span>
    );
  }
  if (syncState === "offline") {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
        <CloudOff className="w-3 h-3" /> Saved on device
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
      <Cloud className="w-3 h-3" /> Synced to cloud
    </span>
  );
};

// ============================================================================
// 1. LESSON-WEEK CHECKLISTS
// ============================================================================

interface ChecklistPanelProps {
  workspace: TeacherWorkspaceData;
  updateWorkspace: (updater: (prev: TeacherWorkspaceData) => TeacherWorkspaceData) => void;
  syncState: "synced" | "saving" | "offline";
  resources: ResourceItem[];
  onPreviewResource: (res: ResourceItem) => void;
  showToast: (msg: string) => void;
}

export const LessonWeekChecklistPanel: React.FC<ChecklistPanelProps> = ({
  workspace,
  updateWorkspace,
  syncState,
  resources,
  onPreviewResource,
  showToast,
}) => {
  const [selectedTerm, setSelectedTerm] = useState<AcademicTerm>("Term 1");
  const [activeWeek, setActiveWeek] = useState<number | "all">("all");
  const [newTitle, setNewTitle] = useState("");
  const [newWeek, setNewWeek] = useState(1);
  const [newNotes, setNewNotes] = useState("");
  const [newLinkedId, setNewLinkedId] = useState("");

  const termItems = workspace.checklists[selectedTerm] || [];
  const completedCount = termItems.filter((i) => i.completed).length;
  const pct = termItems.length > 0 ? Math.round((completedCount / termItems.length) * 100) : 0;

  const visibleWeeks = activeWeek === "all" ? WEEKS : [activeWeek];

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    const item: LessonChecklistItem = {
      id: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      week: newWeek,
      title: trimmed,
      notes: newNotes.trim() || undefined,
      linkedResourceId: newLinkedId || undefined,
      completed: false,
    };
    updateWorkspace((prev) => ({
      ...prev,
      checklists: {
        ...prev.checklists,
        [selectedTerm]: [...(prev.checklists[selectedTerm] || []), item],
      },
    }));
    setNewTitle("");
    setNewNotes("");
    setNewLinkedId("");
    showToast(`Added to ${selectedTerm}, Week ${newWeek}.`);
  };

  const toggleItem = (id: string) => {
    updateWorkspace((prev) => ({
      ...prev,
      checklists: {
        ...prev.checklists,
        [selectedTerm]: (prev.checklists[selectedTerm] || []).map((i) =>
          i.id === id ? { ...i, completed: !i.completed } : i
        ),
      },
    }));
  };

  const deleteItem = (id: string) => {
    updateWorkspace((prev) => ({
      ...prev,
      checklists: {
        ...prev.checklists,
        [selectedTerm]: (prev.checklists[selectedTerm] || []).filter((i) => i.id !== id),
      },
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header & Term Selector */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-[#000080] dark:text-sky-400" />
                Lesson-Week Checklist ({selectedTerm})
              </h3>
              <WorkspaceSyncBadge syncState={syncState} />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Track weekly teaching tasks across 12 weeks and link published curriculum files. Works offline too.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {TERMS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSelectedTerm(t)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  selectedTerm === t
                    ? "bg-[#000080] text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Completion Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-700 dark:text-slate-200">
              Term Progress: {completedCount} of {termItems.length} completed
            </span>
            <span className="font-mono text-[#000080] dark:text-sky-400">{pct}%</span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Quick Add Form */}
        <form
          onSubmit={handleAddItem}
          className="grid grid-cols-1 md:grid-cols-12 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800"
        >
          <select
            value={newWeek}
            onChange={(e) => setNewWeek(Number(e.target.value))}
            className="md:col-span-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
          >
            {WEEKS.map((w) => (
              <option key={w} value={w}>
                Week {w}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Add lesson task or topic milestone..."
            className="md:col-span-4 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
          />
          <select
            value={newLinkedId}
            onChange={(e) => setNewLinkedId(e.target.value)}
            className="md:col-span-3 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
          >
            <option value="">Optional: Link resource...</option>
            {resources.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="md:col-span-3 px-4 py-2.5 rounded-xl bg-[#F5820D] hover:bg-[#D97208] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Task
          </button>
          <input
            type="text"
            value={newNotes}
            onChange={(e) => setNewNotes(e.target.value)}
            placeholder="Optional note (e.g. Bring graph sheets, workbook pp. 14–18)..."
            className="md:col-span-12 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-700 dark:text-slate-200"
          />
        </form>
      </div>

      {/* Week Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveWeek("all")}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
            activeWeek === "all"
              ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
              : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
          }`}
        >
          All Weeks
        </button>
        {WEEKS.map((w) => {
          const count = termItems.filter((i) => i.week === w).length;
          return (
            <button
              key={w}
              type="button"
              onClick={() => setActiveWeek(w)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                activeWeek === w
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                  : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              W{w}
              {count > 0 ? ` (${count})` : ""}
            </button>
          );
        })}
      </div>

      {/* Weekly Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleWeeks.map((week) => {
          const items = termItems.filter((i) => i.week === week);
          const done = items.filter((i) => i.completed).length;
          const dateMeta = getWeekDateRange(workspace.termStartDates[selectedTerm], week);

          return (
            <div
              key={week}
              className={`bg-white dark:bg-slate-900 border rounded-2xl p-4 space-y-3 ${
                dateMeta.isCurrent
                  ? "border-[#000080] dark:border-sky-500 ring-1 ring-[#000080]/20"
                  : "border-slate-200 dark:border-slate-800"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                      Week {week}
                    </span>
                    {dateMeta.isCurrent && (
                      <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#000080] text-white">
                        Current
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400">{dateMeta.label}</p>
                </div>
                <span className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400">
                  {done}/{items.length} done
                </span>
              </div>

              {items.length > 0 ? (
                <div className="space-y-2">
                  {items.map((item) => {
                    const linkedRes = item.linkedResourceId
                      ? resources.find((r) => r.id === item.linkedResourceId)
                      : undefined;
                    return (
                      <div
                        key={item.id}
                        className={`p-2.5 rounded-xl border flex items-start gap-2.5 transition-colors ${
                          item.completed
                            ? "bg-emerald-50/40 dark:bg-emerald-950/15 border-emerald-200/70 dark:border-emerald-900/50"
                            : "bg-slate-50 dark:bg-slate-800/40 border-slate-100 dark:border-slate-800"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleItem(item.id)}
                          aria-label={`Toggle ${item.title}`}
                          className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                            item.completed
                              ? "bg-emerald-500 border-emerald-500 text-white"
                              : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                          }`}
                        >
                          {item.completed && <Check className="w-3 h-3" />}
                        </button>

                        <div className="min-w-0 flex-1 space-y-1">
                          <p
                            className={`text-xs font-semibold leading-snug ${
                              item.completed
                                ? "line-through text-slate-400 dark:text-slate-500"
                                : "text-slate-800 dark:text-slate-100"
                            }`}
                          >
                            {item.title}
                          </p>
                          {item.notes && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {item.notes}
                            </p>
                          )}
                          {linkedRes && (
                            <button
                              type="button"
                              onClick={() => onPreviewResource(linkedRes)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#000080] dark:text-sky-400 hover:underline"
                            >
                              <Link2 className="w-3 h-3" /> {linkedRes.title}
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => deleteItem(item.id)}
                          className="p-1 text-slate-400 hover:text-rose-500 shrink-0"
                          title="Remove task"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[11px] text-slate-400 py-2">
                  No tasks scheduled yet for Week {week}.
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 2. TERM CALENDAR VIEW
// ============================================================================

interface CalendarPanelProps {
  workspace: TeacherWorkspaceData;
  updateWorkspace: (updater: (prev: TeacherWorkspaceData) => TeacherWorkspaceData) => void;
  syncState: "synced" | "saving" | "offline";
  showToast: (msg: string) => void;
}

export const TermCalendarPanel: React.FC<CalendarPanelProps> = ({
  workspace,
  updateWorkspace,
  syncState,
  showToast,
}) => {
  const [selectedTerm, setSelectedTerm] = useState<AcademicTerm>("Term 1");
  const [newTitle, setNewTitle] = useState("");
  const [newWeek, setNewWeek] = useState(1);
  const [newType, setNewType] = useState<TermCalendarEvent["type"]>("assessment");
  const [newDayLabel, setNewDayLabel] = useState("Fri");

  const startDate = workspace.termStartDates[selectedTerm];
  const events = workspace.calendarEvents[selectedTerm] || [];

  const handleStartDateChange = (nextDate: string) => {
    updateWorkspace((prev) => ({
      ...prev,
      termStartDates: {
        ...prev.termStartDates,
        [selectedTerm]: nextDate,
      },
    }));
  };

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    const evt: TermCalendarEvent = {
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      week: newWeek,
      title: trimmed,
      type: newType,
      dayLabel: newDayLabel.trim() || undefined,
    };
    updateWorkspace((prev) => ({
      ...prev,
      calendarEvents: {
        ...prev.calendarEvents,
        [selectedTerm]: [...(prev.calendarEvents[selectedTerm] || []), evt],
      },
    }));
    setNewTitle("");
    showToast(`Event added to ${selectedTerm}, Week ${newWeek}.`);
  };

  const handleDeleteEvent = (id: string) => {
    updateWorkspace((prev) => ({
      ...prev,
      calendarEvents: {
        ...prev.calendarEvents,
        [selectedTerm]: (prev.calendarEvents[selectedTerm] || []).filter((e) => e.id !== id),
      },
    }));
  };

  const cycleTerm = (dir: -1 | 1) => {
    const idx = TERMS.indexOf(selectedTerm);
    const nextIdx = (idx + dir + TERMS.length) % TERMS.length;
    setSelectedTerm(TERMS[nextIdx]);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#000080] dark:text-sky-400" />
                Term Calendar View
              </h3>
              <WorkspaceSyncBadge syncState={syncState} />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Set your school's reopening date to generate the 12-week calendar with exams, breaks, and SBA deadlines.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => cycleTerm(-1)}
                className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
                aria-label="Previous Term"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-3 text-xs font-bold text-slate-900 dark:text-white">
                {selectedTerm}
              </span>
              <button
                type="button"
                onClick={() => cycleTerm(1)}
                className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
                aria-label="Next Term"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span>Start Date:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
              />
            </label>
          </div>
        </div>

        {/* Add Event Form */}
        <form
          onSubmit={handleAddEvent}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800"
        >
          <select
            value={newWeek}
            onChange={(e) => setNewWeek(Number(e.target.value))}
            className="lg:col-span-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
          >
            {WEEKS.map((w) => (
              <option key={w} value={w}>
                Week {w}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Event title (e.g. Science Practical Quiz)..."
            className="lg:col-span-4 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
          />
          <select
            value={newType}
            onChange={(e) => setNewType(e.target.value as TermCalendarEvent["type"])}
            className="lg:col-span-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
          >
            {Object.entries(EVENT_TYPE_STYLES).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.label}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={newDayLabel}
            onChange={(e) => setNewDayLabel(e.target.value)}
            placeholder="Day (e.g. Fri)"
            className="lg:col-span-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
          />
          <button
            type="submit"
            className="lg:col-span-2 px-4 py-2.5 rounded-xl bg-[#000080] hover:bg-[#000066] text-white text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Add Event
          </button>
        </form>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {Object.entries(EVENT_TYPE_STYLES).map(([key, meta]) => (
            <span key={key} className="inline-flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
              {meta.label}
            </span>
          ))}
        </div>
      </div>

      {/* 12-Week Calendar Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {WEEKS.map((week) => {
          const dateMeta = getWeekDateRange(startDate, week);
          const wkEvents = events.filter((e) => e.week === week);
          const wkTasks = (workspace.checklists[selectedTerm] || []).filter((c) => c.week === week);
          const wkDone = wkTasks.filter((c) => c.completed).length;

          return (
            <div
              key={week}
              className={`bg-white dark:bg-slate-900 border rounded-2xl p-4 flex flex-col justify-between gap-3 min-h-[168px] ${
                dateMeta.isCurrent
                  ? "border-[#000080] dark:border-sky-400 ring-2 ring-[#000080]/15"
                  : "border-slate-200 dark:border-slate-800"
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                        Week {week}
                      </span>
                      {dateMeta.isCurrent && (
                        <span className="w-2 h-2 rounded-full bg-[#F5820D]" title="Current Week" />
                      )}
                    </div>
                    <p className="text-[11px] font-medium text-slate-400">{dateMeta.label}</p>
                  </div>
                  {wkTasks.length > 0 && (
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {wkDone}/{wkTasks.length}
                    </span>
                  )}
                </div>

                {wkEvents.length > 0 ? (
                  <div className="space-y-1.5">
                    {wkEvents.map((ev) => {
                      const style = EVENT_TYPE_STYLES[ev.type] || EVENT_TYPE_STYLES.event;
                      return (
                        <div
                          key={ev.id}
                          className={`p-2 rounded-lg border text-[11px] flex items-start justify-between gap-1.5 ${style.badge}`}
                        >
                          <div className="min-w-0">
                            <p className="font-bold leading-snug">{ev.title}</p>
                            {ev.dayLabel && (
                              <p className="text-[10px] opacity-80">{ev.dayLabel}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteEvent(ev.id)}
                            className="opacity-60 hover:opacity-100 shrink-0"
                            title="Delete event"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 italic">No events scheduled</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 3. EDITABLE SCHOOL HEADER TEMPLATES
// ============================================================================

interface HeaderTemplatesPanelProps {
  workspace: TeacherWorkspaceData;
  updateWorkspace: (updater: (prev: TeacherWorkspaceData) => TeacherWorkspaceData) => void;
  syncState: "synced" | "saving" | "offline";
  showToast: (msg: string) => void;
}

export const SchoolHeaderTemplatesPanel: React.FC<HeaderTemplatesPanelProps> = ({
  workspace,
  updateWorkspace,
  syncState,
  showToast,
}) => {
  const templates = workspace.headerTemplates || [];
  const [selectedId, setSelectedId] = useState<string>(templates[0]?.id || "");
  const [draft, setDraft] = useState<SchoolHeaderTemplate>(
    templates[0] || {
      id: `tpl-${Date.now()}`,
      name: "New School Header",
      schoolName: "Your School Name",
      motto: "Knowledge, Discipline & Excellence",
      district: "Education Directorate",
      academicYear: `${new Date().getFullYear()}/${new Date().getFullYear() + 1}`,
      term: "Term 1",
      teacherName: "Class Teacher",
      subject: "Mathematics",
      className: "Basic 7",
      accentColor: "#000080",
      updatedAt: new Date().toISOString(),
    }
  );
  const [showFullPreview, setShowFullPreview] = useState(false);

  useEffect(() => {
    const match = templates.find((t) => t.id === selectedId);
    if (match) setDraft(match);
  }, [selectedId, templates]);

  const handleSaveTemplate = () => {
    const cleaned: SchoolHeaderTemplate = {
      ...draft,
      name: draft.name.trim() || "School Header Template",
      schoolName: draft.schoolName.trim() || "School Name",
      updatedAt: new Date().toISOString(),
    };
    updateWorkspace((prev) => {
      const exists = prev.headerTemplates.some((t) => t.id === cleaned.id);
      return {
        ...prev,
        headerTemplates: exists
          ? prev.headerTemplates.map((t) => (t.id === cleaned.id ? cleaned : t))
          : [cleaned, ...prev.headerTemplates],
      };
    });
    setSelectedId(cleaned.id);
    showToast(`Saved header template "${cleaned.name}".`);
  };

  const handleCreateNew = () => {
    const fresh: SchoolHeaderTemplate = {
      id: `tpl-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: `Header Template ${templates.length + 1}`,
      schoolName: draft.schoolName || "Your School Name",
      motto: draft.motto || "Excellence Through Learning",
      district: draft.district || "District Education Office",
      academicYear: draft.academicYear || `${new Date().getFullYear()}/${new Date().getFullYear() + 1}`,
      term: draft.term,
      teacherName: draft.teacherName,
      subject: draft.subject,
      className: draft.className,
      accentColor: draft.accentColor,
      logoDataUrl: draft.logoDataUrl,
      updatedAt: new Date().toISOString(),
    };
    updateWorkspace((prev) => ({
      ...prev,
      headerTemplates: [fresh, ...prev.headerTemplates],
    }));
    setSelectedId(fresh.id);
    setDraft(fresh);
    showToast("Created new blank template.");
  };

  const handleDeleteTemplate = (id: string) => {
    if (templates.length <= 1) {
      showToast("Keep at least one header template.");
      return;
    }
    const remaining = templates.filter((t) => t.id !== id);
    updateWorkspace((prev) => ({
      ...prev,
      headerTemplates: prev.headerTemplates.filter((t) => t.id !== id),
    }));
    setSelectedId(remaining[0].id);
    showToast("Deleted template.");
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 600 * 1024) {
      showToast("School logo should be under 600 KB (PNG, JPG, or WEBP).");
      return;
    }
    const dataUrl = await readSafeImageDataUrl(file);
    if (!dataUrl) {
      showToast("Please choose a valid PNG, JPG, or WEBP image.");
      return;
    }
    setDraft((prev) => ({ ...prev, logoDataUrl: dataUrl }));
  };

  const handleDownloadHeaderPng = async () => {
    const width = 1200;
    const height = 340;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // White sheet background
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);

    // Top accent bar
    ctx.fillStyle = draft.accentColor || "#000080";
    ctx.fillRect(0, 0, width, 16);

    // Border
    ctx.strokeStyle = "#CBD5E1";
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 28, width - 36, height - 46);

    // Optional school logo
    const textLeftX = draft.logoDataUrl ? 210 : width / 2;
    ctx.textAlign = draft.logoDataUrl ? "left" : "center";

    if (draft.logoDataUrl) {
      await new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 48, 68, 130, 130);
          resolve();
        };
        img.onerror = () => resolve();
        img.src = draft.logoDataUrl!;
      });
    }

    ctx.fillStyle = draft.accentColor || "#000080";
    ctx.font = "800 36px system-ui, -apple-system, sans-serif";
    ctx.fillText(draft.schoolName.toUpperCase(), textLeftX, 112);

    ctx.fillStyle = "#475569";
    ctx.font = "italic 600 18px system-ui, -apple-system, sans-serif";
    ctx.fillText(draft.motto, textLeftX, 148);

    ctx.fillStyle = "#64748B";
    ctx.font = "600 16px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      `${draft.district}  •  Academic Year ${draft.academicYear}  •  ${draft.term}`,
      textLeftX,
      184
    );

    // Metadata strip
    ctx.fillStyle = "#F1F5F9";
    ctx.fillRect(36, 224, width - 72, 68);
    ctx.fillStyle = draft.accentColor || "#000080";
    ctx.fillRect(36, 224, 6, 68);

    ctx.textAlign = "left";
    ctx.fillStyle = "#0F172A";
    ctx.font = "700 18px system-ui, -apple-system, sans-serif";
    ctx.fillText(`Class: ${draft.className}`, 60, 265);
    ctx.fillText(`Subject: ${draft.subject}`, 420, 265);
    ctx.fillText(`Educator: ${draft.teacherName}`, 790, 265);

    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    const slug = draft.schoolName.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "school-header";
    a.download = `${slug}-header.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast("Downloaded print-ready PNG header.");
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileBadge className="w-4 h-4 text-[#000080] dark:text-sky-400" />
                Editable School Header Templates
              </h3>
              <WorkspaceSyncBadge syncState={syncState} />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Build branded headers for your lesson notes, quizzes, and exam papers. Export as a crisp PNG anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCreateNew}
            className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" /> New Template
          </button>
        </div>

        {/* Saved Templates Strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {templates.map((tpl) => (
            <div
              key={tpl.id}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                selectedId === tpl.id
                  ? "border-[#000080] bg-[#ECECFF] dark:bg-sky-950/40 text-[#000080] dark:text-sky-300"
                  : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
              }`}
              onClick={() => setSelectedId(tpl.id)}
            >
              <span>{tpl.name}</span>
              {templates.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteTemplate(tpl.id);
                  }}
                  className="text-slate-400 hover:text-rose-500"
                  aria-label={`Delete ${tpl.name}`}
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Editor + Live Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
          {/* Form */}
          <div className="lg:col-span-5 space-y-3 text-xs font-semibold">
            <div>
              <label className="block text-slate-700 dark:text-slate-300 mb-1">Template Name</label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 mb-1">School Name</label>
              <input
                type="text"
                value={draft.schoolName}
                onChange={(e) => setDraft({ ...draft, schoolName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1">Motto</label>
                <input
                  type="text"
                  value={draft.motto}
                  onChange={(e) => setDraft({ ...draft, motto: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1">District / Region</label>
                <input
                  type="text"
                  value={draft.district}
                  onChange={(e) => setDraft({ ...draft, district: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1">Academic Year</label>
                <input
                  type="text"
                  value={draft.academicYear}
                  onChange={(e) => setDraft({ ...draft, academicYear: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1">Term</label>
                <select
                  value={draft.term}
                  onChange={(e) => setDraft({ ...draft, term: e.target.value as AcademicTerm })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                >
                  {TERMS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1">Class</label>
                <input
                  type="text"
                  value={draft.className}
                  onChange={(e) => setDraft({ ...draft, className: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1">Subject</label>
                <input
                  type="text"
                  value={draft.subject}
                  onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1">Educator</label>
                <input
                  type="text"
                  value={draft.teacherName}
                  onChange={(e) => setDraft({ ...draft, teacherName: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-slate-700 dark:text-slate-300">Accent Color</label>
              <div className="flex items-center gap-2 flex-wrap">
                {DEFAULT_HEADER_ACCENTS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setDraft({ ...draft, accentColor: c.value })}
                    title={c.label}
                    className={`w-7 h-7 rounded-lg border-2 transition-transform ${
                      draft.accentColor === c.value
                        ? "border-slate-900 dark:border-white scale-110"
                        : "border-transparent"
                    }`}
                    style={{ backgroundColor: c.value }}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-200 cursor-pointer hover:border-[#000080]">
                <ImagePlus className="w-3.5 h-3.5" />
                <span>{draft.logoDataUrl ? "Change Logo" : "Upload School Logo"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => void handleLogoUpload(e)}
                  className="hidden"
                />
              </label>
              {draft.logoDataUrl && (
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, logoDataUrl: undefined })}
                  className="text-rose-500 hover:underline text-[11px]"
                >
                  Remove
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={handleSaveTemplate}
                className="flex-1 py-2.5 rounded-xl bg-[#000080] hover:bg-[#000066] text-white font-bold flex items-center justify-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" /> Save Template
              </button>
              <button
                type="button"
                onClick={() => void handleDownloadHeaderPng()}
                className="flex-1 py-2.5 rounded-xl bg-[#F5820D] hover:bg-[#D97208] text-white font-bold flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> Export PNG
              </button>
            </div>
          </div>

          {/* Live Sheet Preview */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Live Printable Document Header
              </span>
              <button
                type="button"
                onClick={() => setShowFullPreview(true)}
                className="text-[11px] font-semibold text-[#000080] dark:text-sky-400 hover:underline flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" /> Expand Preview
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/50 p-4 sm:p-6">
              <HeaderSheetPreview template={draft} />
            </div>
          </div>
        </div>
      </div>

      {/* Expanded Preview Modal */}
      {showFullPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl p-6 space-y-4 shadow-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">{draft.name}</h4>
              <button
                type="button"
                onClick={() => setShowFullPreview(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <HeaderSheetPreview template={draft} />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowFullPreview(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => void handleDownloadHeaderPng()}
                className="px-4 py-2 rounded-xl bg-[#F5820D] hover:bg-[#D97208] text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> Download PNG
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const HeaderSheetPreview: React.FC<{ template: SchoolHeaderTemplate }> = ({ template }) => (
  <div className="bg-white text-slate-900 rounded-xl shadow-md overflow-hidden border border-slate-300">
    <div className="h-2.5 w-full" style={{ backgroundColor: template.accentColor || "#000080" }} />
    <div className="p-5 sm:p-6 space-y-4">
      <div
        className={`flex items-center gap-4 ${
          template.logoDataUrl ? "text-left" : "justify-center text-center"
        }`}
      >
        {template.logoDataUrl && (
          <img
            src={template.logoDataUrl}
            alt="School logo"
            className="w-16 h-16 sm:w-20 sm:h-20 object-contain shrink-0 rounded-lg border border-slate-200 p-1"
          />
        )}
        <div className="space-y-0.5 min-w-0">
          <h4
            className="text-base sm:text-xl font-extrabold uppercase tracking-tight leading-tight"
            style={{ color: template.accentColor || "#000080" }}
          >
            {template.schoolName || "Your School Name"}
          </h4>
          <p className="text-[11px] sm:text-xs italic font-medium text-slate-600">
            {template.motto}
          </p>
          <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500">
            {template.district} · Academic Year {template.academicYear} · {template.term}
          </p>
        </div>
      </div>

      <div
        className="rounded-lg bg-slate-100 border-l-4 px-4 py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-bold text-slate-800"
        style={{ borderColor: template.accentColor || "#000080" }}
      >
        <span>Class: {template.className}</span>
        <span>Subject: {template.subject}</span>
        <span>Educator: {template.teacherName}</span>
      </div>

      <div className="pt-2 space-y-2 opacity-40">
        <div className="h-2 bg-slate-300 rounded w-3/4" />
        <div className="h-2 bg-slate-200 rounded w-full" />
        <div className="h-2 bg-slate-200 rounded w-5/6" />
      </div>
    </div>
  </div>
);
