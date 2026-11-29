"use client";

import React from "react";
import { ArrowUpRight, PlayCircle } from "lucide-react";
import { extractYouTubeVideos } from "@onlinehome/schemas";
import { useLocale } from "@/contexts/LocaleContext";

function VideoSection({
  videos = [],
  description = "",
  descriptionNe = "",
  title = "Property Video Tour",
}) {
  const { locale } = useLocale();
  const isNe = locale === "ne";

  const parsedVideos = extractYouTubeVideos(videos, description, descriptionNe);
  if (parsedVideos.length === 0) return null;

  return (
    <section
      id="property-video-tour"
      className="bg-white rounded-2xl shadow-xs border border-slate-200/90 overflow-hidden"
    >
      <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 bg-gradient-to-r from-red-50/70 via-white to-white">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-600 text-white shadow-xs shrink-0">
            <PlayCircle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">
              {isNe ? "प्रोपर्टी भिडियो टुर (YouTube)" : "Property Video Tour"}
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              {isNe
                ? "घर/कोठाको प्रत्यक्ष भिडियो हेर्नुहोस्"
                : "Watch the video walkthrough directly here"}
            </p>
          </div>
        </div>

        <span className="rounded-full bg-red-100 text-red-700 border border-red-200 px-2.5 py-0.5 text-xs font-extrabold shrink-0">
          {parsedVideos.length} {isNe ? "भिडियो" : parsedVideos.length > 1 ? "Videos" : "Video"}
        </span>
      </div>

      <div className="p-4 sm:p-6 space-y-5">
        {parsedVideos.map((video, idx) => (
          <div key={video.id} className="space-y-2.5">
            {video.isShort ? (
              <div className="mx-auto w-full max-w-[340px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 shadow-md">
                <div className="aspect-[9/16] w-full">
                  <iframe
                    src={video.embedUrl}
                    title={`${title} — YouTube Short ${idx + 1}`}
                    loading="lazy"
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                </div>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 shadow-md">
                <div className="aspect-video w-full">
                  <iframe
                    src={video.embedUrl}
                    title={`${title} — Video ${idx + 1}`}
                    loading="lazy"
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-500">
                {video.isShort
                  ? isNe
                    ? "YouTube Shorts भिडियो"
                    : "YouTube Shorts Walkthrough"
                  : isNe
                    ? `भिडियो टुर #${idx + 1}`
                    : `Video Walkthrough #${idx + 1}`}
              </span>
              <a
                href={video.watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-red-600 hover:text-red-700 hover:underline"
              >
                <span>{isNe ? "YouTube मा खोल्नुहोस्" : "Watch on YouTube"}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default VideoSection;
