"use server";

import { getCurrentUser } from "@/actions/auth";

export type JobSewaPlayTrack = "alpha" | "internal" | "production";

const ALLOWED_MOBILE_DEPLOY_EMAIL = "ashokabrother@gmail.com";
const GITHUB_OWNER = "ashokneupane100";
const GITHUB_REPO = "combinedOnlineHome";
const WORKFLOW_FILE = "jobsewa-android.yml";
const TARGET_BRANCH = "main";

export interface MobileDeployRunItem {
  id: number;
  runNumber: number;
  status: string;
  conclusion: string | null;
  displayTitle: string;
  headSha: string;
  createdAt: string;
  updatedAt: string;
  htmlUrl: string;
  event: string;
}

export interface MobileDeployStatusResult {
  status: "SUCCESS" | "ERROR";
  message?: string;
  tokenConfigured: boolean;
  latestCommit: {
    sha: string;
    message: string;
    authorName: string;
    date: string;
    htmlUrl: string;
  } | null;
  runs: MobileDeployRunItem[];
  activeRunExists: boolean;
  actionsPageUrl: string;
  expoBuildsUrl: string;
  expoSubmissionsUrl: string;
}

async function requireMobileDeployOwner() {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false as const, error: "Please sign in first." };
  }
  const email = (user.email || "").trim().toLowerCase();
  if (email !== ALLOWED_MOBILE_DEPLOY_EMAIL) {
    return {
      ok: false as const,
      error: "Access denied. Only ashokabrother@gmail.com can run Android app deployments.",
    };
  }
  return { ok: true as const, user };
}

function getGithubToken(): string {
  return (
    process.env.GITHUB_ACTIONS_TRIGGER_TOKEN ||
    process.env.GITHUB_MOBILE_DEPLOY_TOKEN ||
    ""
  ).trim();
}

function buildGithubHeaders(token: string): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "JobSewa-Admin-Deploy",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function getJobSewaMobileDeployStatusAction(): Promise<MobileDeployStatusResult> {
  const actionsPageUrl = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/actions/workflows/${WORKFLOW_FILE}`;
  const expoBuildsUrl = "https://expo.dev/accounts/ashokabrother/projects/jobsewa/builds";
  const expoSubmissionsUrl =
    "https://expo.dev/accounts/ashokabrother/projects/jobsewa/submissions";

  const auth = await requireMobileDeployOwner();
  if (!auth.ok) {
    return {
      status: "ERROR",
      message: auth.error,
      tokenConfigured: false,
      latestCommit: null,
      runs: [],
      activeRunExists: false,
      actionsPageUrl,
      expoBuildsUrl,
      expoSubmissionsUrl,
    };
  }

  const token = getGithubToken();
  const tokenConfigured = Boolean(token);
  const headers = buildGithubHeaders(token);

  try {
    const [commitRes, runsRes] = await Promise.all([
      fetch(
        `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/commits/${TARGET_BRANCH}`,
        { headers, cache: "no-store" },
      ),
      fetch(
        `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/actions/workflows/${WORKFLOW_FILE}/runs?per_page=8`,
        { headers, cache: "no-store" },
      ),
    ]);

    let latestCommit: MobileDeployStatusResult["latestCommit"] = null;
    if (commitRes.ok) {
      const c = (await commitRes.json()) as {
        sha?: string;
        html_url?: string;
        commit?: {
          message?: string;
          author?: { name?: string; date?: string };
        };
      };
      if (c.sha) {
        latestCommit = {
          sha: c.sha.slice(0, 7),
          message: (c.commit?.message || "").split("\n")[0] || "Latest commit",
          authorName: c.commit?.author?.name || "GitHub",
          date: c.commit?.author?.date || "",
          htmlUrl: c.html_url || `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/commits/${TARGET_BRANCH}`,
        };
      }
    }

    let runs: MobileDeployRunItem[] = [];
    if (runsRes.ok) {
      const data = (await runsRes.json()) as {
        workflow_runs?: Array<{
          id: number;
          run_number: number;
          status: string;
          conclusion: string | null;
          display_title?: string;
          head_sha?: string;
          created_at: string;
          updated_at: string;
          html_url: string;
          event: string;
        }>;
      };
      runs = (data.workflow_runs || []).map((r) => ({
        id: r.id,
        runNumber: r.run_number,
        status: r.status,
        conclusion: r.conclusion,
        displayTitle: r.display_title || `Run #${r.run_number}`,
        headSha: (r.head_sha || "").slice(0, 7),
        createdAt: r.created_at,
        updatedAt: r.updated_at,
        htmlUrl: r.html_url,
        event: r.event,
      }));
    }

    const activeRunExists = runs.some(
      (r) =>
        r.status === "queued" ||
        r.status === "in_progress" ||
        r.status === "waiting" ||
        r.status === "requested",
    );

    return {
      status: "SUCCESS",
      tokenConfigured,
      latestCommit,
      runs,
      activeRunExists,
      actionsPageUrl,
      expoBuildsUrl,
      expoSubmissionsUrl,
    };
  } catch (err) {
    return {
      status: "ERROR",
      message:
        err instanceof Error
          ? err.message
          : "Could not load GitHub Actions status right now.",
      tokenConfigured,
      latestCommit: null,
      runs: [],
      activeRunExists: false,
      actionsPageUrl,
      expoBuildsUrl,
      expoSubmissionsUrl,
    };
  }
}

export async function triggerJobSewaMobileDeployAction(input: {
  track: JobSewaPlayTrack;
  note?: string;
}): Promise<{ status: "SUCCESS" | "ERROR"; message: string }> {
  const auth = await requireMobileDeployOwner();
  if (!auth.ok) {
    return { status: "ERROR", message: auth.error };
  }

  const allowedTracks: readonly JobSewaPlayTrack[] = [
    "alpha",
    "internal",
    "production",
  ];
  const track: JobSewaPlayTrack = allowedTracks.includes(input.track)
    ? input.track
    : "alpha";
  const cleanNote = (input.note || "").trim().slice(0, 140);

  const token = getGithubToken();
  if (!token) {
    return {
      status: "ERROR",
      message:
        "Missing GITHUB_ACTIONS_TRIGGER_TOKEN in server environment variables.",
    };
  }

  const headers = buildGithubHeaders(token);

  // Prevent accidental double-click from consuming 2 of your 30 free monthly builds
  try {
    const activeCheck = await fetch(
      `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/actions/workflows/${WORKFLOW_FILE}/runs?per_page=3`,
      { headers, cache: "no-store" },
    );
    if (activeCheck.ok) {
      const checkJson = (await activeCheck.json()) as {
        workflow_runs?: Array<{ status: string }>;
      };
      const alreadyRunning = (checkJson.workflow_runs || []).some(
        (r) =>
          r.status === "queued" ||
          r.status === "in_progress" ||
          r.status === "waiting" ||
          r.status === "requested",
      );
      if (alreadyRunning) {
        return {
          status: "ERROR",
          message:
            "A JobSewa Android build workflow is already running right now. Please wait ~1 minute until it finishes queuing on Expo.",
        };
      }
    }

    const dispatchRes = await fetch(
      `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/actions/workflows/${WORKFLOW_FILE}/dispatches`,
      {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ref: TARGET_BRANCH,
          inputs: {
            track,
            note: cleanNote,
          },
        }),
      },
    );

    if (!dispatchRes.ok) {
      const errText = await dispatchRes.text().catch(() => "");
      return {
        status: "ERROR",
        message: `GitHub rejected the trigger (${dispatchRes.status}). ${errText.slice(0, 160)}`,
      };
    }

    const trackLabel =
      track === "internal"
        ? "Internal Testing (Samsung / 5 Gmails)"
        : track === "production"
          ? "Public Production"
          : "Closed Testing (Alpha)";

    return {
      status: "SUCCESS",
      message: `Android build started for ${trackLabel}! GitHub Actions will queue it on Expo in ~1–2 minutes and auto-submit to Google Play (~15 min total).`,
    };
  } catch (err) {
    return {
      status: "ERROR",
      message:
        err instanceof Error
          ? err.message
          : "Failed to trigger mobile deployment.",
    };
  }
}
