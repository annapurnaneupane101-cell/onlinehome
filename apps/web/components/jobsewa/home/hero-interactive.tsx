"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Building2,
  MapPin,
  Search,
  UserCheck,
  X,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";
import type { HeroSearchSuggestion } from "@/actions/jobs";
import { withBasePath } from "@/lib/jobsewa/utils";
import { JOB_CATEGORIES, NEPAL_LOCATIONS } from "@/lib/jobsewa/validators";
import { useJobPath } from "@/components/jobsewa/portal-link";

type SearchTabKey = "all" | "function" | "title" | "industry" | "location";

interface TabConfig {
  key: SearchTabKey;
  label: string;
  placeholders: string[];
  queryParam: "search" | "category" | "location";
  quickPicks: { label: string; value: string }[];
}

const SEARCH_TABS: readonly TabConfig[] = [
  {
    key: "all",
    label: "All Jobs",
    placeholders: [
      "Organization",
      "Job Title",
      "Skills or Keyword",
      "City in Nepal",
    ],
    queryParam: "search",
    quickPicks: [
      { label: "Barista", value: "Barista" },
      { label: "Developer", value: "Developer" },
      { label: "Accountant", value: "Accountant" },
      { label: "Sales Executive", value: "Sales" },
      { label: "Kathmandu", value: "Kathmandu" },
      { label: "Remote", value: "Remote" },
    ],
  },
  {
    key: "function",
    label: "Jobs by Function",
    placeholders: [
      "IT & Software",
      "Hospitality & Barista",
      "Sales & Marketing",
      "Accounting & Finance",
    ],
    queryParam: "category",
    quickPicks: JOB_CATEGORIES.map((c) => ({ label: c, value: c })),
  },
  {
    key: "title",
    label: "Jobs by Title",
    placeholders: [
      "Software Engineer",
      "Coffee Barista",
      "Store Manager",
      "Graphic Designer",
    ],
    queryParam: "search",
    quickPicks: [
      { label: "Software Developer", value: "Developer" },
      { label: "Barista", value: "Barista" },
      { label: "Sales Officer", value: "Sales" },
      { label: "Accountant", value: "Accountant" },
      { label: "Receptionist", value: "Receptionist" },
      { label: "Delivery Rider", value: "Rider" },
      { label: "Graphic Designer", value: "Designer" },
    ],
  },
  {
    key: "industry",
    label: "Jobs by Industry",
    placeholders: [
      "Technology & SaaS",
      "Food & Hospitality",
      "Banking & FinTech",
      "E-Commerce & Retail",
    ],
    queryParam: "category",
    quickPicks: [
      { label: "Technology & IT", value: "IT & Software" },
      { label: "Food & Hospitality", value: "Hospitality" },
      { label: "E-Commerce & Retail", value: "Sales & Marketing" },
      { label: "Banking & Finance", value: "Accounting & Finance" },
      { label: "Logistics & Delivery", value: "Delivery & Logistics" },
      { label: "Engineering", value: "Engineering" },
    ],
  },
  {
    key: "location",
    label: "Jobs by Location",
    placeholders: ["Kathmandu", "Lalitpur", "Pokhara", "Biratnagar", "Remote"],
    queryParam: "location",
    quickPicks: NEPAL_LOCATIONS.map((loc) => ({ label: loc, value: loc })),
  },
];

const BASE_STATS = {
  liveJobs: 560,
  vacancies: 900,
  employers: 300,
} as const;

function randomDelta(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export interface HeroSectionProps {
  searchSuggestions: HeroSearchSuggestion[];
}

export function HeroInteractive({ searchSuggestions }: HeroSectionProps) {
  const router = useRouter();
  const jp = useJobPath();
  const [activeTab, setActiveTab] = useState<SearchTabKey>("all");
  const [query, setQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);

  const [displayStats, setDisplayStats] = useState<{
    liveJobs: number;
    vacancies: number;
    employers: number;
  }>({
    liveJobs: BASE_STATS.liveJobs,
    vacancies: BASE_STATS.vacancies,
    employers: BASE_STATS.employers,
  });

  useEffect(() => {
    const target = {
      liveJobs: BASE_STATS.liveJobs + randomDelta(-14, 18),
      vacancies: BASE_STATS.vacancies + randomDelta(-22, 26),
      employers: BASE_STATS.employers + randomDelta(-9, 14),
    };

    const durationMs = 1150;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);

      setDisplayStats({
        liveJobs: Math.round(target.liveJobs * eased),
        vacancies: Math.round(target.vacancies * eased),
        employers: Math.round(target.employers * eased),
      });

      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, []);

  const currentTab = useMemo(
    () => SEARCH_TABS.find((t) => t.key === activeTab) ?? SEARCH_TABS[0],
    [activeTab]
  );

  const [typedWord, setTypedWord] = useState(currentTab.placeholders[0]);
  const [wordIndex, setWordIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setWordIndex(0);
    setTypedWord("");
    setIsDeleting(false);
  }, [activeTab]);

  useEffect(() => {
    if (query.length > 0) return;

    const words = currentTab.placeholders;
    const fullWord = words[wordIndex % words.length];

    let timeoutMs = isDeleting ? 40 : 72;
    if (!isDeleting && typedWord === fullWord) {
      timeoutMs = 1400;
    } else if (isDeleting && typedWord === "") {
      timeoutMs = 240;
    }

    const timer = setTimeout(() => {
      if (!isDeleting) {
        if (typedWord === fullWord) {
          setIsDeleting(true);
        } else {
          setTypedWord(fullWord.slice(0, typedWord.length + 1));
        }
      } else {
        if (typedWord === "") {
          setIsDeleting(false);
          setWordIndex((prev) => (prev + 1) % words.length);
        } else {
          setTypedWord(fullWord.slice(0, typedWord.length - 1));
        }
      }
    }, timeoutMs);

    return () => clearTimeout(timer);
  }, [typedWord, isDeleting, wordIndex, currentTab.placeholders, query]);

  const blurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const filteredSuggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const tabMatches = currentTab.quickPicks.map((p) => ({
      label: p.label,
      kind: (currentTab.queryParam === "location" ? "location" : "title") as
        | "title"
        | "company"
        | "location",
      href: `/jobs/browse?${currentTab.queryParam}=${encodeURIComponent(p.value)}`,
    }));

    const combined = [...searchSuggestions, ...tabMatches];
    const seen = new Set<string>();
    const deduped = combined.filter((item) => {
      const k = `${item.kind}:${item.label.toLowerCase()}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });

    if (!q) return deduped.slice(0, 6);
    return deduped
      .filter((item) => item.label.toLowerCase().includes(q))
      .slice(0, 6);
  }, [query, searchSuggestions, currentTab]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      router.push(jp("/jobs/browse"));
      return;
    }
    router.push(jp(`/jobs/browse?${currentTab.queryParam}=${encodeURIComponent(trimmed)}`));
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#e6effd] via-[#eef5ff] to-[#f8fbff] border-b border-blue-100/80">
      {/* Subtle decorative radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-blue-300/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-10 h-72 w-72 rounded-full bg-teal-300/15 blur-3xl"
      />

      <div className="container relative mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8 pt-5 sm:pt-9 lg:pt-10 pb-0">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-5 sm:gap-6 lg:gap-8">
          {/* Left Column: Headline + Prominent Search Bar + Compact Stats */}
          <div className="lg:col-span-7 flex flex-col z-10 pb-1 lg:pb-8 min-w-0">
            <h1 className="text-[1.75rem] sm:text-4xl lg:text-[2.7rem] text-center lg:text-left font-extrabold text-slate-900 tracking-tight leading-[1.16]">
              Start your Success Journey{" "}
              <span className="text-[#1d63dc] block sm:inline lg:block xl:inline">
                with Job Sewa
              </span>
            </h1>
            <p className="mt-2 text-sm sm:text-base text-center lg:text-left text-slate-700 font-semibold max-w-2xl mx-auto lg:mx-0">
              Search our list of jobs and find your suitable jobs all across Nepal.
            </p>

            {/* 1. Prominent Search Card (First right under headline so users jump straight in) */}
            <div className="relative mt-4 sm:mt-6 max-w-2xl w-full mx-auto lg:mx-0">
              <form
                onSubmit={handleSearchSubmit}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-2xl bg-white p-2 sm:p-2.5 border-2 border-[#1d63dc] shadow-[0_14px_34px_rgba(29,99,220,0.2)] focus-within:ring-4 focus-within:ring-[#1d63dc]/20 transition-all"
              >
                <div className="relative flex-1 flex items-center min-w-0 rounded-xl bg-slate-50/80 sm:bg-transparent px-3 sm:px-3.5 border border-slate-200/90 sm:border-0">
                  <Search className="w-5 h-5 text-[#1d63dc] shrink-0 mr-2.5" />
                  <div className="relative flex-1 min-w-0">
                    {/* Animated Typewriter Overlay Placeholder */}
                    {query.length === 0 && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 flex items-center text-sm sm:text-base truncate max-w-full"
                      >
                        <span className="font-bold text-slate-600 mr-1.5">
                          Search By
                        </span>
                        <span className="font-extrabold text-[#1d63dc] truncate">
                          {typedWord}
                        </span>
                        <span className="ml-0.5 inline-block h-4.5 w-[2px] bg-[#1d63dc] animate-caret-blink shrink-0" />
                      </div>
                    )}

                    <input
                      type="text"
                      value={query}
                      aria-label={`Search jobs (${currentTab.label})`}
                      onFocus={() => {
                        if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
                        setIsFocused(true);
                      }}
                      onBlur={() => {
                        blurTimerRef.current = setTimeout(() => {
                          setIsFocused(false);
                        }, 160);
                      }}
                      onChange={(e) => setQuery(e.target.value)}
                      className="w-full bg-transparent h-12 sm:h-12 text-base font-bold text-slate-900 focus:outline-none pr-6"
                    />
                  </div>

                  {query.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      aria-label="Clear search query"
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded-full cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1d63dc] hover:bg-[#1552be] active:scale-[0.99] text-white font-extrabold px-5 sm:px-7 h-12 sm:h-12 text-base shadow-md transition-all shrink-0 cursor-pointer"
                >
                  <Search className="w-4.5 h-4.5 stroke-[2.5] shrink-0" />
                  <span>Search Jobs</span>
                </button>
              </form>

              {/* Live Instant Suggestions Dropdown */}
              {isFocused && filteredSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-2 z-30 rounded-xl border border-blue-200 bg-white shadow-xl py-2 overflow-hidden">
                  <div className="px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#1d63dc]" />
                    {query.trim()
                      ? "Matching Suggestions"
                      : `Quick Suggestions (${currentTab.label})`}
                  </div>
                  <div className="divide-y divide-slate-100">
                    {filteredSuggestions.map((item) => (
                      <Link
                        key={`${item.kind}-${item.label}`}
                        href={item.href}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm sm:text-base font-semibold text-slate-800 hover:bg-blue-50/70 hover:text-[#1d63dc] transition-colors"
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          {item.kind === "location" ? (
                            <MapPin className="w-4 h-4 text-[#1d63dc] shrink-0" />
                          ) : item.kind === "company" ? (
                            <Building2 className="w-4 h-4 text-[#1d63dc] shrink-0" />
                          ) : (
                            <Search className="w-4 h-4 text-[#1d63dc] shrink-0" />
                          )}
                          <span className="truncate">{item.label}</span>
                        </span>
                        <span className="text-xs uppercase font-bold text-slate-400 shrink-0 flex items-center gap-1">
                          {item.kind}
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 2A. Mobile-Only Slim Single-Line Stats Strip (compact & legible) */}
            <div className="mt-3.5 sm:hidden grid grid-cols-3 divide-x divide-blue-200/80 rounded-xl bg-white/90 border border-blue-200/80 py-2 px-1.5 shadow-2xs text-center">
              <div className="px-1">
                <p className="text-base font-extrabold text-[#1d63dc] tabular-nums leading-tight">
                  {displayStats.liveJobs}
                </p>
                <p className="text-[11px] font-bold text-slate-700 truncate">
                  Live Jobs
                </p>
              </div>
              <div className="px-1">
                <p className="text-base font-extrabold text-[#1d63dc] tabular-nums leading-tight">
                  {displayStats.vacancies}
                </p>
                <p className="text-[11px] font-bold text-slate-700 truncate">
                  Vacancies
                </p>
              </div>
              <div className="px-1">
                <p className="text-base font-extrabold text-[#1d63dc] tabular-nums leading-tight">
                  {displayStats.employers}
                </p>
                <p className="text-[11px] font-bold text-slate-700 truncate">
                  Employers
                </p>
              </div>
            </div>

            {/* 2B. Tablet & Desktop Animated Stats Row */}
            <div className="hidden sm:grid mt-6 grid-cols-3 gap-5 max-w-2xl w-full mx-auto lg:mx-0">
              <div className="flex items-center justify-start text-left gap-3.5 min-w-0">
                <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-white shadow-[0_6px_20px_rgba(29,99,220,0.16)] ring-4 ring-white/70 text-[#1d63dc]">
                  <Briefcase className="h-5.5 w-5.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-600 truncate">
                    Live Jobs
                  </p>
                  <p className="text-2xl lg:text-3xl font-extrabold text-[#1d63dc] tabular-nums leading-tight">
                    {displayStats.liveJobs}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-start text-left gap-3.5 min-w-0">
                <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-white shadow-[0_6px_20px_rgba(29,99,220,0.16)] ring-4 ring-white/70 text-[#1d63dc]">
                  <UserCheck className="h-5.5 w-5.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-600 truncate">
                    Vacancies
                  </p>
                  <p className="text-2xl lg:text-3xl font-extrabold text-[#1d63dc] tabular-nums leading-tight">
                    {displayStats.vacancies}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-start text-left gap-3.5 min-w-0">
                <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-white shadow-[0_6px_20px_rgba(29,99,220,0.16)] ring-4 ring-white/70 text-[#1d63dc]">
                  <Building2 className="h-5.5 w-5.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-600 truncate">
                    Employers
                  </p>
                  <p className="text-2xl lg:text-3xl font-extrabold text-[#1d63dc] tabular-nums leading-tight">
                    {displayStats.employers}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Custom Hero Illustration of Man Supporting Next Person + Job Sewa */}
          <div className="lg:col-span-5 relative flex items-end justify-center">
            <div className="relative w-full max-w-[420px] lg:max-w-none overflow-hidden rounded-2xl border border-white/80 bg-[#edf4fe] shadow-[0_12px_36px_rgba(29,99,220,0.12)]">
              <Image
                src={withBasePath("/hero-jobsewa.jpg")}
                alt="Career mentor supporting a job seeker on Job Sewa"
                width={960}
                height={720}
                priority
                className="w-full h-48 sm:h-auto object-cover object-top mix-blend-multiply"
              />
              {/* Soft bottom-edge integration strip */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1d63dc]/90 via-[#1d63dc]/60 to-transparent px-4 py-2.5 sm:py-3 text-white">
                <p className="text-xs sm:text-sm font-bold tracking-wide flex items-center justify-between gap-2">
                  <span>Guided Careers Across Nepal</span>
                  <span className="rounded-full bg-white/20 backdrop-blur-xs px-2.5 py-0.5 text-[11px] font-extrabold">
                    Job Sewa Verified
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Tucked Search Mode Tabs (All Jobs | Function | Title | Industry | Location) */}
        <div className="mt-4 sm:mt-7">
          <div className="flex items-center gap-1.5 sm:gap-3 overflow-x-auto pb-0 scrollbar-none">
            {SEARCH_TABS.map((tab) => {
              const isActive = tab.key === activeTab;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`whitespace-nowrap rounded-t-xl px-3.5 sm:px-5 py-2.5 text-sm font-extrabold transition-all cursor-pointer border border-b-0 ${
                    isActive
                      ? "bg-white text-[#1d63dc] border-blue-200/80 shadow-[0_-4px_12px_rgba(29,99,220,0.06)]"
                      : "bg-[#d4e5fd]/85 text-[#1d4ed8] border-transparent hover:bg-[#c5dcfb]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Interactive Quick-Pick Chips Strip inside the White Tab Surface */}
          <div className="bg-white border-t border-blue-100/80 -mx-3.5 sm:-mx-6 lg:-mx-8 px-3.5 sm:px-6 lg:px-8 py-3">
            <div className="flex items-center gap-2 overflow-x-auto">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 shrink-0 mr-1">
                {currentTab.key === "all" ? "Popular:" : `${currentTab.label}:`}
              </span>
              {currentTab.quickPicks.map((pick) => (
                <Link
                  key={pick.label}
                  href={`/jobs/browse?${currentTab.queryParam}=${encodeURIComponent(pick.value)}`}
                  className="whitespace-nowrap rounded-full border border-slate-300 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 hover:text-[#1d63dc] px-3.5 py-1.5 text-sm font-bold text-slate-800 transition-colors"
                >
                  {pick.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
