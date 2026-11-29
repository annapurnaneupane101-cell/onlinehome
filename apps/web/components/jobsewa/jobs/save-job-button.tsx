"use client";

import React, { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { toggleSavedJobAction } from "@/actions/jobs";
import { cn } from "@/lib/jobsewa/utils";
import { useJobPath } from "@/components/jobsewa/portal-link";

interface SaveJobButtonProps {
  jobId: number;
  initialSaved?: boolean;
  variant?: "icon" | "pill";
  className?: string;
}

export default function SaveJobButton({
  jobId,
  initialSaved = false,
  variant = "icon",
  className,
}: SaveJobButtonProps) {
  const router = useRouter();
  const jp = useJobPath();
  const [saved, setSaved] = useState(initialSaved);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setSaved(initialSaved);
  }, [initialSaved]);

  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (isPending) return;

    const previousState = saved;
    setSaved(!previousState);

    startTransition(async () => {
      const result = await toggleSavedJobAction(jobId);

      if (result.requiresAuth) {
        setSaved(previousState);
        toast.info("Please log in to like and save jobs.", {
          action: {
            label: "Log In",
            onClick: () => router.push(jp("/jobs/login")),
          },
        });
        return;
      }

      if (!result.success) {
        setSaved(previousState);
        toast.error(result.message || "Could not update Liked Jobs.");
        return;
      }

      setSaved(result.saved);
      toast.success(
        result.saved ? "Saved to your Liked Jobs." : "Removed from Liked Jobs."
      );
      router.refresh();
    });
  };

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={handleToggle}
        disabled={isPending}
        aria-label={saved ? "Remove from Liked Jobs" : "Like & Save Job"}
        aria-pressed={saved}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer disabled:opacity-60",
          saved
            ? "border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
            : "border-slate-200 bg-white text-slate-700 hover:border-rose-200 hover:bg-rose-50/70 hover:text-rose-600",
          className
        )}
      >
        <Heart
          className={cn(
            "w-4 h-4 transition-transform",
            saved ? "fill-rose-500 text-rose-500 scale-110" : "text-slate-500"
          )}
        />
        <span>{saved ? "Liked" : "Like Job"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={isPending}
      aria-label={saved ? "Remove from Liked Jobs" : "Like & Save Job"}
      aria-pressed={saved}
      title={saved ? "Remove from Liked Jobs" : "Save to Liked Jobs"}
      className={cn(
        "inline-flex items-center justify-center w-8 h-8 rounded-full border transition-all cursor-pointer shrink-0 disabled:opacity-60",
        saved
          ? "border-rose-200 bg-rose-50 text-rose-500 hover:bg-rose-100"
          : "border-slate-200 bg-white text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-500",
        className
      )}
    >
      <Heart
        className={cn(
          "w-4 h-4 transition-transform",
          saved && "fill-rose-500 text-rose-500 scale-105"
        )}
      />
    </button>
  );
}
