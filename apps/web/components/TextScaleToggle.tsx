"use client";

import React, { useEffect, useRef, useState } from "react";
import { Type, X, Home } from "lucide-react";
import { useTextScale, type WebTextScale } from "@/contexts/TextScaleContext";
import { useLocale } from "@/contexts/LocaleContext";

const PRESETS: Array<{
  key: WebTextScale;
  badge: string;
  labelEn: string;
  labelNe: string;
  samplePx: number;
}> = [
  { key: "compact", badge: "A-", labelEn: "Compact", labelNe: "सानो", samplePx: 14 },
  { key: "normal", badge: "A", labelEn: "Normal", labelNe: "मध्यम", samplePx: 16 },
  { key: "large", badge: "A+", labelEn: "Large", labelNe: "ठूलो", samplePx: 19 },
];

export function TextScaleToggle({
  variant = "light",
}: {
  variant?: "light" | "dark";
}) {
  const { scale, setScale } = useTextScale();
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const isDark = variant === "dark";

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const activeSample = PRESETS.find((p) => p.key === scale)?.samplePx ?? 16;

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Adjust text size"
        aria-expanded={open}
        className={`inline-flex items-center justify-center h-10 px-3 rounded-xl border text-sm font-black tracking-tight transition-colors cursor-pointer ${
          isDark
            ? "border-white/25 bg-white/10 text-amber-300 hover:bg-white/20"
            : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
        }`}
      >
        Aa
      </button>

      {open && (
        <div className="absolute right-0 mt-2.5 w-72 sm:w-80 rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200 p-4 z-[1100] space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Type className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-slate-900 leading-tight">
                  {locale === "ne" ? "अक्षरको आकार" : "Display Text Size"}
                </p>
                <p className="text-[11px] text-slate-500 leading-tight mt-0.5">
                  {locale === "ne" ? "पढ्न सजिलो आकार छान्नुहोस्" : "Adjusts text smoothly without distortion"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Live Preview */}
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
            <div className="flex items-center gap-2 text-slate-900 font-bold" style={{ fontSize: `${activeSample}px` }}>
              <Home className="h-4 w-4 text-emerald-700 shrink-0" />
              <span className="truncate">
                {locale === "ne" ? "२ घाम लाग्ने कोठा · कलंकी" : "2 Sunny Rooms · Kalanki"}
              </span>
            </div>
            <p className="font-extrabold text-emerald-700 mt-1" style={{ fontSize: `${activeSample + 2}px` }}>
              {locale === "ne" ? "रु. 15,000 / महिना" : "NPR 15,000 / month"}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {PRESETS.map((p) => {
              const active = scale === p.key;
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setScale(p.key)}
                  className={`flex flex-col items-center justify-center rounded-xl border py-2.5 px-2 transition-all cursor-pointer ${
                    active
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs ring-1 ring-emerald-600/20"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span className="text-base font-black leading-none">{p.badge}</span>
                  <span className="text-[11px] font-bold mt-1">
                    {locale === "ne" ? p.labelNe : p.labelEn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default TextScaleToggle;
