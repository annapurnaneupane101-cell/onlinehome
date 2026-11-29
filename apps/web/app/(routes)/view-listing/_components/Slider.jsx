"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Expand,
  Images,
  X,
} from "lucide-react";
import SafePropertyImage, {
  normalizeListingImageUrl,
} from "@/components/SafePropertyImage";

function Slider({ imageList = [], title = "Property" }) {
  const images = Array.isArray(imageList)
    ? imageList
        .map((item) => (typeof item === "string" ? item : item?.url))
        .filter(Boolean)
    : [];

  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const count = images.length;
  const safeIndex = count > 0 ? Math.min(activeIndex, count - 1) : 0;

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setLightboxOpen(false);
      else if (e.key === "ArrowLeft") goPrev();
      else if (e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrev, lightboxOpen]);

  if (count === 0) {
    return (
      <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] overflow-hidden rounded-2xl bg-slate-100 border border-slate-200">
        <SafePropertyImage
          src={null}
          alt={title}
          priority
          className="absolute inset-0 w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Main Photo Stage */}
      <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] overflow-hidden rounded-2xl bg-slate-900 border border-slate-200/80 group">
        <SafePropertyImage
          key={images[safeIndex]}
          src={images[safeIndex]}
          alt={`${title} — Photo ${safeIndex + 1}`}
          priority
          className="absolute inset-0 w-full h-full object-cover cursor-zoom-in"
        />

        {/* Click target for lightbox */}
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label="Open fullscreen photo gallery"
          className="absolute inset-0 z-10 cursor-zoom-in bg-transparent"
        />

        {/* Photo Counter + Fullscreen Pill */}
        <div className="absolute top-3 right-3 z-20 flex items-center gap-2 pointer-events-none">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/75 backdrop-blur-xs text-white px-3 py-1 text-xs font-extrabold border border-white/15">
            <Images className="h-3.5 w-3.5" />
            <span>
              {safeIndex + 1} / {count}
            </span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label="Expand image"
          className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-slate-950/75 hover:bg-slate-950 text-white px-3 py-1.5 text-xs font-bold border border-white/20 transition-colors cursor-pointer"
        >
          <Expand className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Fullscreen</span>
        </button>

        {/* Prev / Next Navigation Arrows */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goPrev();
              }}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-white/90 hover:bg-white text-slate-900 shadow-lg border border-slate-200 transition-all cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goNext();
              }}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-white/90 hover:bg-white text-slate-900 shadow-lg border border-slate-200 transition-all cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Clickable Thumbnail Strip */}
      {count > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1 px-0.5">
          {images.map((url, idx) => {
            const isSelected = idx === safeIndex;
            return (
              <button
                key={`${url}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`View photo ${idx + 1}`}
                className={`relative h-16 w-24 sm:h-20 sm:w-28 shrink-0 overflow-hidden rounded-xl border-2 transition-all cursor-pointer ${
                  isSelected
                    ? "border-emerald-600 ring-2 ring-emerald-500/30 opacity-100"
                    : "border-slate-200 opacity-70 hover:opacity-100"
                }`}
              >
                <SafePropertyImage
                  src={url}
                  alt={`${title} thumbnail ${idx + 1}`}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-label="Fullscreen Property Photos"
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/92 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close fullscreen gallery"
            className="absolute top-4 right-4 z-30 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
          >
            <X className="h-6 w-6" />
          </button>

          {count > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrev();
                }}
                aria-label="Previous photo"
                className="absolute left-4 top-1/2 -translate-y-1/2 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-7 w-7" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goNext();
                }}
                aria-label="Next photo"
                className="absolute right-4 top-1/2 -translate-y-1/2 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
              >
                <ChevronRight className="h-7 w-7" />
              </button>
            </>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-5xl w-full max-h-[85vh] flex flex-col items-center gap-3"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={normalizeListingImageUrl(images[safeIndex])}
              alt={`${title} — Fullscreen ${safeIndex + 1}`}
              referrerPolicy="no-referrer"
              className="max-h-[78vh] w-auto max-w-full rounded-xl object-contain shadow-2xl"
            />
            <span className="rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold text-white">
              {safeIndex + 1} / {count}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export default Slider;
