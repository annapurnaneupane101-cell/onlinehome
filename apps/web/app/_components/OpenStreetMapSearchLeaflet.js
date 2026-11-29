"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { MapPin, Search, X } from "lucide-react";
import { OpenStreetMapProvider } from "leaflet-geosearch";
import debounce from "lodash.debounce"; // install with: npm i lodash.debounce
import { useLocale } from "@/contexts/LocaleContext";

import localPlaces from "./locations.json"; // adjust path if different

const ANIMATED_WORDS_EN = [
  "Kalanki, Kathmandu",
  "Baneshwor 2BHK Flat",
  "House in Lalitpur",
  "Room for Rent",
  "Bhaktapur Land",
  "Shop Shutter",
];

const ANIMATED_WORDS_NE = [
  "कलंकी, काठमाडौं",
  "बानेश्वर २ कोठा फ्ल्याट",
  "ललितपुरमा घर",
  "भाडामा कोठा",
  "भक्तपुरमा जग्गा",
  "पसल सटर",
];

// Suggestion dropdown portal
const SuggestionsPortal = ({ suggestions, handleSelect, inputRect }) => {
  const portalRef = useRef(null);

  useEffect(() => {
    if (typeof document !== "undefined") {
      portalRef.current = document.createElement("div");
      document.body.appendChild(portalRef.current);
      return () => {
        document.body.removeChild(portalRef.current);
      };
    }
  }, []);

  if (!portalRef.current || !inputRect) return null;

  const style = {
    position: "absolute",
    width: `${inputRect.width}px`,
    left: `${inputRect.left}px`,
    top: `${inputRect.bottom + window.scrollY + 6}px`,
    zIndex: 9999,
  };

  return createPortal(
    <div style={style}>
      <ul className="bg-white border-2 border-emerald-200 rounded-xl shadow-2xl overflow-hidden max-h-72 overflow-y-auto">
        {suggestions.map((suggestion, index) => (
          <li
            key={index}
            onClick={() => handleSelect(suggestion)}
            className="px-4 py-3 cursor-pointer hover:bg-emerald-50 hover:text-emerald-900 transition-colors border-b border-slate-100 last:border-b-0 flex items-center gap-2.5 text-sm sm:text-base font-semibold text-slate-800"
          >
            <MapPin className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
            <span className="truncate">{suggestion.label}</span>
          </li>
        ))}
      </ul>
    </div>,
    portalRef.current
  );
};

function OpenStreetMapSearch({ selectedAddress, setCoordinates }) {
  const { locale } = useLocale();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [isFocused, setIsFocused] = useState(false);
  const [inputRect, setInputRect] = useState(null);
  const inputContainerRef = useRef(null);

  const animatedWords = useMemo(
    () => (locale === "ne" ? ANIMATED_WORDS_NE : ANIMATED_WORDS_EN),
    [locale]
  );

  const [typedWord, setTypedWord] = useState(animatedWords[0]);
  const [wordIndex, setWordIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setWordIndex(0);
    setTypedWord("");
    setIsDeleting(false);
  }, [animatedWords]);

  useEffect(() => {
    if (query.length > 0) return;
    const fullWord = animatedWords[wordIndex % animatedWords.length];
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
          setWordIndex((prev) => (prev + 1) % animatedWords.length);
        } else {
          setTypedWord(fullWord.slice(0, typedWord.length - 1));
        }
      }
    }, timeoutMs);

    return () => clearTimeout(timer);
  }, [typedWord, isDeleting, wordIndex, animatedWords, query]);

  const updateInputRect = () => {
    if (inputContainerRef.current) {
      setInputRect(inputContainerRef.current.getBoundingClientRect());
    }
  };

  useEffect(() => {
    window.addEventListener("resize", updateInputRect);
    window.addEventListener("scroll", updateInputRect);
    return () => {
      window.removeEventListener("resize", updateInputRect);
      window.removeEventListener("scroll", updateInputRect);
    };
  }, []);

  const fetchSuggestions = debounce(async (value) => {
    const provider = new OpenStreetMapProvider({
      params: {
        viewbox: "85.2408,27.8206,85.5300,27.5916", // Kathmandu Valley
        bounded: 1,
        countrycodes: "np",
      },
      searchUrl: "https://nominatim.openstreetmap.org/search",
    });

    try {
      const results = await provider.search({ query: value });
      const filtered = results.filter((r) =>
        ["Kathmandu", "Lalitpur", "Bhaktapur"].includes(
          r.city || r.town || r.state || ""
        )
      );

      const data = filtered.map((r) => ({
        label: r.label,
        value: {
          coordinates: [r.y, r.x],
          full: r.label,
        },
      }));

      setSuggestions(data);
    } catch (err) {
      console.error("Location Fetch Error:", err);
    }
  }, 300); // debounce 300ms

  const handleChange = (e) => {
    const value = e.target.value;
    setQuery(value);

    if (!value.trim()) {
      const stored = localStorage.getItem("searchHistory");
      if (stored) setSuggestions(JSON.parse(stored));
      return;
    }

    const filtered = localPlaces
      .filter((place) => place.toLowerCase().includes(value.toLowerCase()))
      .map((name) => ({
        label: name,
        value: {
          coordinates: [0, 0], // dummy coordinates
          full: name,
        },
      }));

    setSuggestions(filtered);
  };

  const handleSelect = (suggestion) => {
    const { full, coordinates } = suggestion.value;

    const addressObject = {
      label: full,
      value: suggestion.value,
    };

    const stored = JSON.parse(localStorage.getItem("searchHistory") || "[]");
    const updated = [
      { label: full, value: suggestion.value, count: 1 },
      ...stored.filter((item) => item.label !== full),
    ].map((item) => {
      if (item.label === full) {
        item.count = (stored.find((s) => s.label === full)?.count || 0) + 1;
      }
      return item;
    });

    localStorage.setItem("searchHistory", JSON.stringify(updated.slice(0, 5)));

    selectedAddress(addressObject);
    setCoordinates({ lat: coordinates[0], lng: coordinates[1] });
    setQuery(full);
    setSuggestions([]);
    setIsFocused(false);
  };

  const handleFocus = () => {
    setIsFocused(true);
    updateInputRect();

    const stored = JSON.parse(localStorage.getItem("searchHistory") || "[]");
    if (query.length === 0 && stored.length > 0) {
      setSuggestions(stored.sort((a, b) => b.count - a.count).map((s) => s));
    }
  };

  const handleBlur = () => {
    setTimeout(() => setIsFocused(false), 150);
  };

  return (
    <div
      ref={inputContainerRef}
      className={`flex items-center w-full h-14 rounded-xl bg-white border-2 px-3.5 transition-all duration-200 ${
        isFocused
          ? "border-emerald-600 ring-4 ring-emerald-500/20 shadow-lg"
          : "border-emerald-500/80 shadow-md"
      }`}
    >
      <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 shrink-0 mr-2.5">
        <Search className="w-5 h-5 stroke-[2.5]" />
      </div>

      <div className="relative flex-1 min-w-0 flex items-center h-full">
        {/* JobSewa-style Animated Typewriter Overlay Placeholder */}
        {query.length === 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 right-2 flex items-center text-sm sm:text-base truncate"
          >
            <span className="font-bold text-slate-600 mr-1.5 shrink-0">
              {locale === "ne" ? "खोज्नुहोस्:" : "Search By"}
            </span>
            <span className="font-extrabold text-emerald-700 truncate">
              {typedWord}
            </span>
            <span className="ml-0.5 inline-block h-5 w-[2.5px] rounded-full bg-emerald-600 animate-caret-blink shrink-0" />
          </div>
        )}

        <input
          type="text"
          value={query}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          aria-label="Search location across Nepal"
          className="w-full h-full bg-transparent outline-none text-base font-bold text-slate-900 pr-2"
        />
      </div>

      {query.length > 0 ? (
        <button
          type="button"
          onClick={() => {
            setQuery("");
            setSuggestions([]);
          }}
          aria-label="Clear location search"
          className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer shrink-0"
        >
          <X className="w-4.5 h-4.5" />
        </button>
      ) : (
        <MapPin className="w-5 h-5 text-emerald-600/80 shrink-0 ml-1" />
      )}

      {suggestions.length > 0 && isFocused && (
        <SuggestionsPortal
          suggestions={suggestions}
          handleSelect={handleSelect}
          inputRect={inputRect}
        />
      )}
    </div>
  );
}

export default OpenStreetMapSearch;
