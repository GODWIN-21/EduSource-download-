import React, { useEffect, useState, useCallback } from "react";
import {
  AdminOverviewData,
  ContactMessageStatus,
  ResourceItem,
} from "../types";
import {
  Mail,
  MessageSquare,
  Users,
  Download,
  RefreshCw,
  Trash2,
  CheckCircle2,
  Archive,
  RotateCcw,
  Copy,
  Check,
  Search,
  TrendingUp,
  Bookmark,
  Star,
  AlertCircle,
  Eye,
  FileDown,
} from "lucide-react";

interface AdminOverviewPanelProps {
  authToken: string | null;
  onPreviewResource: (res: ResourceItem) => void;
  showToast: (msg: string) => void;
  onUnreadCountChange?: (count: number) => void;
}

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export const AdminOverviewPanel: React.FC<AdminOverviewPanelProps> = ({
  authToken,
  onPreviewResource,
  showToast,
  onUnreadCountChange,
}) => {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [subscriberSearch, setSubscriberSearch] = useState("");
  const [teacherSearch, setTeacherSearch] = useState("");
  const [inquiryFilter, setInquiryFilter] = useState<"all" | ContactMessageStatus>("all");
  const [copiedEmails, setCopiedEmails] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{
    kind: "subscriber" | "inquiry";
    id: number;
    label: string;
  } | null>(null);

  const loadOverview = useCallback(async () => {
    if (!authToken) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const resp = await fetch("/api/admin/overview", {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const json = await resp.json().catch(() => null);
      if (!resp.ok) {
        throw new Error(json?.error || "Unable to load overview analytics.");
      }
      setData(json as AdminOverviewData);
      onUnreadCountChange?.(json?.totals?.unreadInquiriesCount || 0);
    } catch (err: any) {
      setError(err?.message || "Unable to load overview analytics right now.");
    } finally {
      setIsLoading(false);
    }
  }, [authToken, onUnreadCountChange]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleUpdateInquiryStatus = async (id: number, status: ContactMessageStatus) => {
    if (!authToken) return;
    try {
      const resp = await fetch(`/api/admin/inquiries/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status }),
      });
      const json = await resp.json().catch(() => null);
      if (!resp.ok || !json?.inquiry) {
        throw new Error(json?.error || "Could not update inquiry.");
      }
      setData((prev) => {
        if (!prev) return prev;
        const contactMessages = prev.contactMessages.map((m) =>
          m.id === id ? json.inquiry : m
        );
        const unreadInquiriesCount = contactMessages.filter((m) => m.status === "new").length;
        onUnreadCountChange?.(unreadInquiriesCount);
        return {
          ...prev,
          contactMessages,
          totals: { ...prev.totals, unreadInquiriesCount },
        };
      });
      showToast(`Inquiry marked as ${status}.`);
    } catch (err: any) {
      showToast(err?.message || "Could not update inquiry status.");
    }
  };

  const handleExecuteDelete = async () => {
    if (!confirmDelete || !authToken) return;
    const { kind, id } = confirmDelete;
    setConfirmDelete(null);

    try {
      const endpoint =
        kind === "subscriber"
          ? `/api/admin/subscribers/${id}`
          : `/api/admin/inquiries/${id}`;
      const resp = await fetch(endpoint, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!resp.ok) {
        const json = await resp.json().catch(() => null);
        throw new Error(json?.error || "Delete failed.");
      }
      setData((prev) => {
        if (!prev) return prev;
        if (kind === "subscriber") {
          const subscribers = prev.subscribers.filter((s) => s.id !== id);
          return {
            ...prev,
            subscribers,
            totals: { ...prev.totals, subscribersCount: subscribers.length },
          };
        }
        const contactMessages = prev.contactMessages.filter((m) => m.id !== id);
        const unreadInquiriesCount = contactMessages.filter((m) => m.status === "new").length;
        onUnreadCountChange?.(unreadInquiriesCount);
        return {
          ...prev,
          contactMessages,
          totals: {
            ...prev.totals,
            unreadInquiriesCount,
            totalInquiriesCount: contactMessages.length,
          },
        };
      });
      showToast(kind === "subscriber" ? "Subscriber removed." : "Contact message deleted.");
    } catch (err: any) {
      showToast(err?.message || "Could not complete delete.");
    }
  };

  const handleCopySubscribers = () => {
    if (!data || data.subscribers.length === 0) return;
    const list = data.subscribers.map((s) => s.email).join(", ");
    navigator.clipboard
      ?.writeText(list)
      .then(() => {
        setCopiedEmails(true);
        showToast("Copied all subscriber emails.");
        setTimeout(() => setCopiedEmails(false), 2000);
      })
      .catch(() => showToast("Clipboard permission unavailable."));
  };

  const handleExportSubscribersCsv = () => {
    if (!data || data.subscribers.length === 0) return;
    const lines = [
      "Email,Subscribed Date",
      ...data.subscribers.map(
        (s) => `${escapeCsvCell(s.email)},${escapeCsvCell(formatDate(s.subscribedAt))}`
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `edusource-subscribers-${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("Exported subscribers CSV.");
  };

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-2">
        <RefreshCw className="w-6 h-6 text-purple-600 animate-spin mx-auto" />
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Loading platform analytics, subscribers, and inquiries...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              Overview Data Needs Attention
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">{error}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadOverview()}
          className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shrink-0"
        >
          Retry
        </button>
      </div>
    );
  }

  const overview = data!;
  const maxDownloads = Math.max(
    1,
    ...overview.topResources.map((r) => r.downloadCount || 0)
  );

  const filteredSubscribers = overview.subscribers.filter((s) =>
    s.email.toLowerCase().includes(subscriberSearch.trim().toLowerCase())
  );

  const filteredTeachers = overview.activeTeachers.filter((t) => {
    const q = teacherSearch.trim().toLowerCase();
    return (
      !q ||
      t.name.toLowerCase().includes(q) ||
      t.email.toLowerCase().includes(q) ||
      t.school.toLowerCase().includes(q)
    );
  });

  const filteredInquiries = overview.contactMessages.filter((m) =>
    inquiryFilter === "all" ? true : m.status === inquiryFilter
  );

  return (
    <div className="space-y-6">
      {/* Header Row with Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Platform Overview &amp; Subscribers
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track top resources, active educators, newsletter subscribers, and school contact messages.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadOverview()}
          className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold flex items-center gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Data
        </button>
      </div>

      {/* Summary KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">Newsletter Subscribers</span>
            <Mail className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {overview.totals.subscribersCount}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Saved school email sign-ups</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">Contact Messages</span>
            <MessageSquare className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {overview.totals.totalInquiriesCount}
          </div>
          <p className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold">
            {overview.totals.unreadInquiriesCount} awaiting reply
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">Active Teachers</span>
            <Users className="w-4 h-4 text-blue-600 dark:text-sky-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {overview.totals.teachersCount}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Registered educator accounts</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">Total Downloads</span>
            <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {overview.totals.totalDownloads}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Across {overview.totals.publishedResourcesCount} published items
          </p>
        </div>
      </div>

      {/* Row 1: Most Downloaded Resources + Newsletter Subscribers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Most Downloaded */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Most-Downloaded Resources
              </h3>
            </div>
            <span className="text-[11px] text-slate-400 font-medium">Top {overview.topResources.length}</span>
          </div>

          {overview.topResources.length > 0 ? (
            <div className="space-y-3">
              {overview.topResources.map((res, idx) => {
                const pct = Math.max(4, Math.round(((res.downloadCount || 0) / maxDownloads) * 100));
                return (
                  <div
                    key={res.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold font-mono flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {res.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {res.category} · {res.subject}
                            {res.className ? ` · ${res.className}` : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                          {res.downloadCount || 0}
                        </span>
                        <button
                          type="button"
                          onClick={() => onPreviewResource(res)}
                          className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-purple-600"
                          title="Preview resource"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
              No published resources yet. Upload a resource to track download performance.
            </p>
          )}
        </div>

        {/* Newsletter Subscribers */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Newsletter Subscribers ({overview.subscribers.length})
              </h3>
            </div>
            {overview.subscribers.length > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopySubscribers}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
                >
                  {copiedEmails ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  Copy
                </button>
                <button
                  type="button"
                  onClick={handleExportSubscribersCsv}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
                >
                  <FileDown className="w-3 h-3" /> CSV
                </button>
              </div>
            )}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={subscriberSearch}
              onChange={(e) => setSubscriberSearch(e.target.value)}
              placeholder="Search subscriber emails..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {filteredSubscribers.length > 0 ? (
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 pr-1">
              {filteredSubscribers.map((sub) => (
                <div
                  key={sub.id}
                  className="py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white truncate">
                      {sub.email}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Joined {formatDate(sub.subscribedAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDelete({
                        kind: "subscriber",
                        id: sub.id,
                        label: sub.email,
                      })
                    }
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0"
                    title="Remove subscriber"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
              {overview.subscribers.length === 0
                ? "No newsletter subscribers yet. Sign-ups from the homepage appear here."
                : "No subscribers match your search."}
            </p>
          )}
        </div>
      </div>

      {/* Row 2: Contact Messages Inbox */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Contact Messages Inbox ({overview.contactMessages.length})
            </h3>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {(["all", "new", "replied", "archived"] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setInquiryFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold capitalize transition-colors ${
                  inquiryFilter === status
                    ? "bg-purple-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {filteredInquiries.length > 0 ? (
          <div className="space-y-3">
            {filteredInquiries.map((msg) => (
              <div
                key={msg.id}
                className={`p-4 rounded-xl border space-y-2.5 ${
                  msg.status === "new"
                    ? "bg-amber-50/40 dark:bg-amber-950/15 border-amber-200 dark:border-amber-900/60"
                    : "bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {msg.fullName}
                      </span>
                      <a
                        href={`mailto:${msg.email}`}
                        className="text-[11px] text-purple-600 dark:text-sky-400 hover:underline"
                      >
                        {msg.email}
                      </a>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${
                          msg.status === "new"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300"
                            : msg.status === "replied"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300"
                            : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {msg.status}
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {msg.subject} · {formatDate(msg.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {msg.status !== "replied" && (
                      <button
                        type="button"
                        onClick={() => void handleUpdateInquiryStatus(msg.id, "replied")}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Mark Replied
                      </button>
                    )}
                    {msg.status !== "archived" ? (
                      <button
                        type="button"
                        onClick={() => void handleUpdateInquiryStatus(msg.id, "archived")}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold flex items-center gap-1"
                      >
                        <Archive className="w-3 h-3" /> Archive
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleUpdateInquiryStatus(msg.id, "new")}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" /> Reopen
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({
                          kind: "inquiry",
                          id: msg.id,
                          label: `${msg.fullName} (${msg.email})`,
                        })
                      }
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      title="Delete inquiry"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {msg.message}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
            No contact messages in this view yet. Submissions from the Contact page appear here.
          </p>
        )}
      </div>

      {/* Row 3: Active Teachers Directory */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-600 dark:text-sky-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Active Teachers ({overview.activeTeachers.length})
            </h3>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={teacherSearch}
              onChange={(e) => setTeacherSearch(e.target.value)}
              placeholder="Filter by name, email, school..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
        </div>

        {filteredTeachers.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-4 font-semibold">Educator</th>
                  <th className="py-2.5 px-4 font-semibold">School</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Downloads</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Saved</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Reviews</th>
                  <th className="py-2.5 pl-4 font-semibold text-right">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredTeachers.map((teacher) => (
                  <tr key={teacher.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 pr-4">
                      <p className="font-bold text-slate-900 dark:text-white">{teacher.name}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{teacher.email}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 font-medium">
                      {teacher.school}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                        <Download className="w-3 h-3" /> {teacher.downloadsCount}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className="inline-flex items-center gap-1 font-mono font-semibold text-amber-600 dark:text-amber-400">
                        <Bookmark className="w-3 h-3" /> {teacher.savedCount}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className="inline-flex items-center gap-1 font-mono font-semibold text-purple-600 dark:text-purple-400">
                        <Star className="w-3 h-3" /> {teacher.reviewsCount}
                      </span>
                    </td>
                    <td className="py-3 pl-4 text-right text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {formatDate(teacher.joinedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
            {overview.activeTeachers.length === 0
              ? "No registered teacher accounts yet."
              : "No teachers match your search."}
          </p>
        )}
      </div>

      {/* Inline Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Confirm Delete
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Remove <span className="font-semibold text-slate-900 dark:text-white">{confirmDelete.label}</span>? This cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleExecuteDelete()}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
