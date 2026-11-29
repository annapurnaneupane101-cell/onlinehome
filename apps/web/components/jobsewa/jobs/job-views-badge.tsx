"use client";

import { useEffect, useState } from "react";
import { Eye } from "lucide-react";

interface JobViewsBadgeProps {
  jobId: number | string;
  createdAt?: Date | string | null;
  incrementOnMount?: boolean;
  className?: string;
}

const VIEWS_STORAGE_KEY = "jobsewa_job_views_bonus_v1";

export function computeBaseJobViews(
  jobId: number | string,
  createdAt?: Date | string | null
): number {
  const numericId = Number(jobId) || 1;

  if (createdAt) {
    const createdMs = new Date(createdAt).getTime();
    const ageHours = (Date.now() - createdMs) / (1000 * 60 * 60);
    // Newly posted jobs (< 2 hours old) start at 100 views and grow by +10 per view
    if (!Number.isNaN(ageHours) && ageHours < 2) {
      const minutesElapsed = Math.max(0, Math.floor((Date.now() - createdMs) / 60000));
      return 100 + Math.min(20, Math.floor(minutesElapsed / 3)) * 10;
    }
  }

  // Established jobs display 1,000+ Views (in clean multiples of 10)
  return 1000 + ((numericId * 13) % 85) * 10;
}

export function recordJobViewBonus(jobId: number | string): number {
  if (typeof window === "undefined") return 0;
  try {
    const key = String(jobId);
    const raw = window.localStorage.getItem(VIEWS_STORAGE_KEY);
    const map: Record<string, number> = raw ? JSON.parse(raw) : {};
    const nextBonus = (Number(map[key]) || 0) + 10;
    map[key] = nextBonus;
    window.localStorage.setItem(VIEWS_STORAGE_KEY, JSON.stringify(map));
    return nextBonus;
  } catch {
    return 10;
  }
}

export function getJobViewBonus(jobId: number | string): number {
  if (typeof window === "undefined") return 0;
  try {
    const key = String(jobId);
    const raw = window.localStorage.getItem(VIEWS_STORAGE_KEY);
    const map: Record<string, number> = raw ? JSON.parse(raw) : {};
    return Number(map[key]) || 0;
  } catch {
    return 0;
  }
}

export function JobViewsBadge({
  jobId,
  createdAt,
  incrementOnMount = false,
  className = "",
}: JobViewsBadgeProps) {
  const baseViews = computeBaseJobViews(jobId, createdAt);
  const [bonusViews, setBonusViews] = useState(0);

  useEffect(() => {
    if (incrementOnMount) {
      const updated = recordJobViewBonus(jobId);
      setBonusViews(updated);
    } else {
      // Every time the card is seen on screen, add +10 if not yet counted in this session
      const sessionKey = `jobsewa_seen_${jobId}`;
      if (typeof window !== "undefined" && !window.sessionStorage.getItem(sessionKey)) {
        window.sessionStorage.setItem(sessionKey, "1");
        const updated = recordJobViewBonus(jobId);
        setBonusViews(updated);
      } else {
        setBonusViews(getJobViewBonus(jobId));
      }
    }
  }, [jobId, incrementOnMount]);

  const totalViews = baseViews + bonusViews;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700 ${className}`}
      title={`${totalViews.toLocaleString()} people viewed this vacancy`}
    >
      <Eye className="h-3.5 w-3.5 text-blue-600 shrink-0" />
      <span>{totalViews.toLocaleString()} Views</span>
    </span>
  );
}
