"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, CheckCircle2, Clock, Copy, Check, UploadCloud } from "lucide-react";
import { Button } from "@/components/jobsewa/ui/button";
import {
  getCompleteSupabaseSetupSqlAction,
  seedAllImagesToSupabaseStorageAction,
  syncAllRoomSewaDataToSupabaseAction,
} from "@/lib/jobsewa/roomsewa";
import { toast } from "sonner";

export function RoomSewaSyncControls({ lastSyncedAt }: { lastSyncedAt?: string | null }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isSeedingImages, setIsSeedingImages] = useState(false);
  const [autoSync, setAutoSync] = useState(true);
  const [copied, setCopied] = useState(false);

  const handleManualSync = () => {
    startTransition(async () => {
      try {
        const res = await syncAllRoomSewaDataToSupabaseAction({
          revalidate: true,
          forceAssets: true,
        });
        router.refresh();
        toast.success(
          `Synced Room Sewa & Storage -> Supabase (${res.roomsewa_vacancies?.length ?? 0} vacancies, ${res.roomsewa_applications?.length ?? 0} applications)`,
        );
      } catch {
        toast.error("Sync failed. Please try again.");
      }
    });
  };

  const handleSeedStorageImages = async () => {
    setIsSeedingImages(true);
    try {
      const res = await seedAllImagesToSupabaseStorageAction();
      router.refresh();
      if (res.ok) {
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error("Failed to upload images to Supabase Storage.");
    } finally {
      setIsSeedingImages(false);
    }
  };

  const handleCopySql = async () => {
    try {
      const sql = await getCompleteSupabaseSetupSqlAction();
      await navigator.clipboard.writeText(sql);
      setCopied(true);
      toast.success("Copied complete Supabase SQL schema & data to clipboard!");
      setTimeout(() => setCopied(false), 3000);
    } catch {
      toast.error("Could not copy SQL.");
    }
  };

  // Automatic background polling every 60 seconds when autoSync is enabled
  useEffect(() => {
    if (!autoSync) return;
    const interval = setInterval(() => {
      startTransition(async () => {
        await syncAllRoomSewaDataToSupabaseAction({ revalidate: true });
        router.refresh();
      });
    }, 60_000);
    return () => clearInterval(interval);
  }, [autoSync, router]);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2 rounded-lg border bg-emerald-50/80 px-3 py-2 text-xs sm:text-sm font-medium text-emerald-800">
        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
        <span>
          Auto-Sync (.env):{" "}
          <button
            type="button"
            onClick={() => setAutoSync((v) => !v)}
            className="underline font-bold cursor-pointer"
          >
            {autoSync ? "ON (Every 60s)" : "Paused"}
          </button>
        </span>
      </div>

      {lastSyncedAt && (
        <div className="flex items-center gap-1.5 text-xs sm:text-sm text-gray-600 bg-gray-100 px-3 py-2 rounded-lg">
          <Clock className="h-4 w-4 text-gray-500 shrink-0" />
          <span>Last Synced: {new Date(lastSyncedAt).toLocaleString()}</span>
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        onClick={handleSeedStorageImages}
        disabled={isSeedingImages}
        className="font-semibold gap-1.5 cursor-pointer border-amber-300 bg-amber-50/60 hover:bg-amber-100 text-amber-900"
      >
        <UploadCloud className={`h-4 w-4 ${isSeedingImages ? "animate-bounce" : ""}`} />
        {isSeedingImages ? "Uploading 24 Images..." : "Upload 24 Images to Supabase Storage"}
      </Button>

      <Button
        type="button"
        variant="outline"
        onClick={handleCopySql}
        className="font-semibold gap-1.5 cursor-pointer"
      >
        {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
        {copied ? "Copied SQL!" : "Copy SQL Schema"}
      </Button>

      <Button
        type="button"
        onClick={handleManualSync}
        disabled={isPending}
        className="bg-blue-600 hover:bg-blue-700 text-white font-semibold gap-2 cursor-pointer"
      >
        <RefreshCw className={`h-4 w-4 ${isPending ? "animate-spin" : ""}`} />
        {isPending ? "Syncing Room Sewa -> Supabase..." : "Sync Room Sewa to Supabase Now"}
      </Button>
    </div>
  );
}
