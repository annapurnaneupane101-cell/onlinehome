"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { toast } from "sonner";
import { WhatsAppIcon } from "@/components/jobsewa/icons/whatsapp";
import { withBasePath } from "@/lib/jobsewa/utils";
import { useJobPath } from "@/components/jobsewa/portal-link";

interface ShareJobButtonsProps {
  jobId: number;
  title: string;
  companyName: string;
  location: string;
  salaryText: string;
}

export function ShareJobButtons({
  jobId,
  title,
  companyName,
  location,
  salaryText,
}: ShareJobButtonsProps) {
  const [copied, setCopied] = useState(false);
  const jp = useJobPath();

  const getShareUrl = () => {
    if (typeof window !== "undefined") {
      return `${window.location.origin}${withBasePath(jp(`/jobs/${jobId}`))}`;
    }
    return `https://jobsewa.org/${jobId}`;
  };

  const buildShareText = (url: string) =>
    [
      `📢 *Hiring in Nepal: ${title}*`,
      `🏢 Company: ${companyName}`,
      `📍 Location: ${location}`,
      `💰 Salary: ${salaryText}`,
      ``,
      `👉 Apply in 15 seconds (No CV needed):`,
      url,
      ``,
      `Job Sewa — Nepal's Trusted Job & Career Portal`,
    ].join("\n");

  const handleShareWhatsApp = () => {
    const url = getShareUrl();
    const text = buildShareText(url);
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleShareFacebook = () => {
    const url = getShareUrl();
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleCopyPost = async () => {
    const url = getShareUrl();
    const text = buildShareText(url);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Formatted job post copied! Ready to paste in Facebook / WhatsApp.");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.info(`Share Link: ${url}`);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleShareWhatsApp}
        className="inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] hover:bg-[#1fb958] px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition-colors cursor-pointer"
      >
        <WhatsAppIcon className="h-3.5 w-3.5" />
        <span>Share on WhatsApp</span>
      </button>

      <button
        type="button"
        onClick={handleShareFacebook}
        className="inline-flex items-center gap-1.5 rounded-xl bg-[#1877F2] hover:bg-[#1465d8] px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition-colors cursor-pointer"
      >
        <Share2 className="h-3.5 w-3.5" />
        <span>Share on Facebook</span>
      </button>

      <button
        type="button"
        onClick={handleCopyPost}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 shadow-xs transition-colors cursor-pointer"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-600" />
            <span className="text-emerald-700">Copied Post!</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5 text-slate-600" />
            <span>Copy Job Post</span>
          </>
        )}
      </button>
    </div>
  );
}
