"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  GitCommit,
  Loader2,
  Play,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  getJobSewaMobileDeployStatusAction,
  triggerJobSewaMobileDeployAction,
  type JobSewaPlayTrack,
  type MobileDeployStatusResult,
} from "@/actions/mobile-deploy";

const TRACK_OPTIONS: Array<{
  id: JobSewaPlayTrack;
  badge: string;
  title: string;
  description: string;
}> = [
  {
    id: "alpha",
    badge: "Default",
    title: "Closed Testing (Alpha)",
    description:
      "Updates all 12+ testers on Google Play Early Access after review (~1–2 hrs).",
  },
  {
    id: "internal",
    badge: "Fastest",
    title: "Internal Testing",
    description:
      "Updates only your own 5 test Gmails / Samsung phone in minutes (no review wait).",
  },
  {
    id: "production",
    badge: "Public",
    title: "Public Production",
    description:
      "Releases to everyone on Google Play (use after 14-day closed testing unlocks).",
  },
];

function formatRelativeTime(iso: string): string {
  if (!iso) return "";
  const ms = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(ms) || ms < 0) return "just now";
  const mins = Math.floor(ms / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function MobileDeployTab() {
  const [statusData, setStatusData] = useState<MobileDeployStatusResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [track, setTrack] = useState<JobSewaPlayTrack>("alpha");
  const [note, setNote] = useState("");
  const [isTriggering, startTrigger] = useTransition();

  const loadStatus = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await getJobSewaMobileDeployStatusAction();
      setStatusData(res);
      if (res.status === "ERROR" && res.message && !silent) {
        toast.error(res.message);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleRunDeploy = () => {
    const trackLabel =
      TRACK_OPTIONS.find((t) => t.id === track)?.title || "Closed Testing (Alpha)";
    const ok = window.confirm(
      `Start a new JobSewa Android Play Store build on Expo Cloud (uses 1 of your 30 free monthly builds) and auto-submit it to "${trackLabel}"?`,
    );
    if (!ok) return;

    startTrigger(async () => {
      const res = await triggerJobSewaMobileDeployAction({ track, note });
      if (res.status === "SUCCESS") {
        toast.success(res.message);
        setNote("");
        setTimeout(() => void loadStatus(true), 3000);
      } else {
        toast.error(res.message);
      }
    });
  };

  return (
    <div className="space-y-5">
      {/* Top Status Banner */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5" />
                Owner Only • ashokabrother@gmail.com
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-bold text-blue-800">
                Auto-build on git push: OFF (0 builds wasted)
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-[#0d3056]" />
              JobSewa Android Play Store Manual Deploy
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              Push to GitHub as often as you want without using your 30 free monthly Expo builds.
              Only click <strong>Run Android App Update</strong> below when you want the latest{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-bold">main</code>{" "}
              commit compiled and uploaded to Google Play.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadStatus()}
            disabled={loading}
            className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh Status</span>
          </button>
        </div>

        {/* Latest GitHub main commit preview */}
        {statusData?.latestCommit && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="mt-0.5 rounded-xl bg-[#0d3056] p-2 text-white shrink-0">
                <GitCommit className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Latest GitHub main commit ready to build
                </div>
                <p className="text-sm font-extrabold text-slate-900 truncate">
                  {statusData.latestCommit.message}
                </p>
                <p className="text-xs text-slate-600">
                  Commit <span className="font-mono font-bold">{statusData.latestCommit.sha}</span>{" "}
                  • {statusData.latestCommit.authorName} •{" "}
                  {formatRelativeTime(statusData.latestCommit.date)}
                </p>
              </div>
            </div>
            <a
              href={statusData.latestCommit.htmlUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0d3056] hover:underline shrink-0"
            >
              <span>View Commit</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        )}

        {/* Token missing warning (if any) */}
        {statusData && !statusData.tokenConfigured && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs sm:text-sm text-amber-900 flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
            <div>
              <strong>One-time setup needed:</strong> Add{" "}
              <code className="font-mono font-bold">GITHUB_ACTIONS_TRIGGER_TOKEN</code> to Vercel
              environment variables to enable 1-click triggering from this button (you can still run
              manually via{" "}
              <a
                href={statusData.actionsPageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-bold"
              >
                GitHub Actions
              </a>
              ).
            </div>
          </div>
        )}

        {/* Track Selector */}
        <div className="space-y-2.5">
          <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600">
            1. Choose Google Play Track
          </label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {TRACK_OPTIONS.map((opt) => {
              const selected = track === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTrack(opt.id)}
                  className={`text-left rounded-2xl border-2 p-4 transition-all cursor-pointer ${
                    selected
                      ? "border-[#0d3056] bg-blue-50/70 shadow-sm"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-slate-900">{opt.title}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                        selected
                          ? "bg-[#0d3056] text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {opt.badge}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{opt.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Note + Run CTA */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 pt-1">
          <div className="flex-1">
            <label className="mb-1 block text-xs font-bold text-slate-700">
              2. Optional Note (for your build history)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={140}
              placeholder="e.g., Fixed Nepali job filter & refreshed home cards"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="button"
            onClick={handleRunDeploy}
            disabled={
              isTriggering ||
              loading ||
              Boolean(statusData?.activeRunExists) ||
              statusData?.tokenConfigured === false
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-600 px-6 py-3 text-sm font-extrabold text-white shadow-md transition-all cursor-pointer shrink-0"
          >
            {isTriggering ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4 fill-current" />
            )}
            <span>
              {statusData?.activeRunExists
                ? "Build Currently Queuing..."
                : "Run Android App Update"}
            </span>
          </button>
        </div>

        {/* Quick external links */}
        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-bold text-slate-600">
          <a
            href={
              statusData?.expoBuildsUrl ||
              "https://expo.dev/accounts/ashokabrother/projects/jobsewa/builds"
            }
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#0d3056]"
          >
            <span>Expo Builds</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a
            href={
              statusData?.expoSubmissionsUrl ||
              "https://expo.dev/accounts/ashokabrother/projects/jobsewa/submissions"
            }
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#0d3056]"
          >
            <span>Google Play Submissions</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a
            href={
              statusData?.actionsPageUrl ||
              "https://github.com/ashokneupane100/combinedOnlineHome/actions/workflows/jobsewa-android.yml"
            }
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#0d3056]"
          >
            <span>GitHub Actions History</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Recent Runs History */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-3">
        <h3 className="text-base font-extrabold text-slate-900">
          Recent Android App Update Runs
        </h3>

        {loading && !statusData ? (
          <div className="py-8 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading recent builds...
          </div>
        ) : !statusData || statusData.runs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
            No mobile release runs recorded yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {statusData.runs.map((run) => {
              const isRunning =
                run.status === "queued" ||
                run.status === "in_progress" ||
                run.status === "waiting";
              const isSuccess = run.status === "completed" && run.conclusion === "success";
              const isFail = run.status === "completed" && run.conclusion !== "success";

              return (
                <div
                  key={run.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {isRunning ? (
                      <Clock className="h-4 w-4 text-amber-500 shrink-0 mt-0.5 animate-pulse" />
                    ) : isSuccess ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : isFail ? (
                      <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                    ) : (
                      <Clock className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 truncate">
                        #{run.runNumber} · {run.displayTitle}
                      </div>
                      <div className="text-xs text-slate-500">
                        Commit <span className="font-mono font-semibold">{run.headSha}</span> •{" "}
                        {run.event === "workflow_dispatch" ? "Admin Run" : run.event} •{" "}
                        {formatRelativeTime(run.createdAt)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        isRunning
                          ? "bg-amber-100 text-amber-900"
                          : isSuccess
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-red-100 text-red-800"
                      }`}
                    >
                      {isRunning
                        ? "Queuing on Expo..."
                        : isSuccess
                          ? "Sent to Expo"
                          : run.conclusion || run.status}
                    </span>
                    <a
                      href={run.htmlUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#0d3056] hover:underline"
                    >
                      <span>Logs</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
