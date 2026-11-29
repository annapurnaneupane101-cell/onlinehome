"use client";

import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "@/utils/supabase/client";
import Link from "next/link";
import {
  MapPinIcon,
  HomeIcon,
  BeakerIcon,
  SquaresPlusIcon,
  HeartIcon,
} from "@heroicons/react/24/outline";
import { HeartIcon as HeartIconSolid, PlayCircleIcon } from "@heroicons/react/24/solid";
import { formatCurrency } from "@/components/helpers/formatCurrency";
import SafePropertyImage, { hasValidListingImage } from "@/components/SafePropertyImage";
import { useLocale } from "@/contexts/LocaleContext";
import { useAuth } from "@/contexts/AuthContext";

const FEATURED_SELECT =
  "id, post_title, post_title_ne, propertyType, address, address_ne, full_address, price, rooms, bathrooms, area, action, description, description_ne, isFeatured, listingImages(url, listing_id), listingVideos(url, listing_id)";

type ListingType = {
  isFeatured?: boolean | string | null;
  id: number | string;
  post_title?: string | null;
  post_title_ne?: string | null;
  propertyType?: string | null;
  address?: string | null;
  address_ne?: string | null;
  full_address?: string | null;
  price?: number | null;
  rooms?: number | null;
  bathrooms?: string | number | null;
  area?: string | null;
  action?: string | null;
  listingImages?: { url: string; listing_id: number | string }[];
  listingVideos?: { url: string; listing_id: number | string }[];
  hasVideo?: boolean;
  description?: string | null;
  description_ne?: string | null;
};

type TabKey = "All" | "For Sale" | "For Rent";

const FeaturedProperties: React.FC<{ initialListings?: ListingType[] | null }> = ({
  initialListings = null,
}) => {
  const { locale, localizePath } = useLocale();
  const { user, openAuthModal } = useAuth();
  const isNe = locale === "ne";

  const hasInitial = Array.isArray(initialListings);
  const [featuredListings, setFeaturedListings] = useState<ListingType[]>(
    (initialListings || []).filter(hasValidListingImage),
  );
  const [favorites, setFavorites] = useState<Array<number | string>>([]);
  const [activeTab, setActiveTab] = useState<TabKey>("All");
  const [loading, setLoading] = useState<boolean>(!hasInitial);

  useEffect(() => {
    if (hasInitial && initialListings && initialListings.length > 0) {
      setFeaturedListings(initialListings.filter(hasValidListingImage));
      setLoading(false);
      return;
    }

    let active = true;
    const fetchFeaturedListings = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("listing")
        .select(FEATURED_SELECT)
        .eq("isFeatured", true)
        .eq("active", true)
        .order("created_at", { ascending: false })
        .limit(12);

      if (!active) return;
      if (!error && data) {
        setFeaturedListings((data as ListingType[]).filter(hasValidListingImage));
      } else if (error) {
        console.error("Error fetching featured listings:", error);
      }
      setLoading(false);
    };

    fetchFeaturedListings();
    return () => {
      active = false;
    };
  }, [hasInitial, initialListings]);

  const toggleFavorite = (id: number | string) => {
    const alreadyLiked = favorites.includes(id);
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
    if (!alreadyLiked && !user) {
      openAuthModal({ hasDraft: true });
    }
  };

  const filteredListings = useMemo(() => {
    if (activeTab === "All") return featuredListings;
    if (activeTab === "For Sale") {
      return featuredListings.filter((l) => {
        const pt = (l.propertyType || "").toLowerCase();
        const act = (l.action || "").toLowerCase();
        return pt === "sell" || pt === "sale" || act === "sell" || act === "sale";
      });
    }
    return featuredListings.filter((l) => {
      const pt = (l.propertyType || "").toLowerCase();
      const act = (l.action || "").toLowerCase();
      return pt === "rent" || act === "rent";
    });
  }, [activeTab, featuredListings]);

  const tabLabel = (tab: TabKey) => {
    if (!isNe) return tab;
    if (tab === "All") return "सबै";
    if (tab === "For Sale") return "बिक्रीमा";
    return "भाडामा";
  };

  return (
    <section className="bg-white py-10 sm:py-12">
      <div className="container mx-auto px-2 sm:px-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-4">
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900">
            {isNe ? "विशेष प्रोपर्टीहरू" : "Special Properties"}
          </h2>

          <div className="flex items-center gap-2">
            {(["All", "For Sale", "For Rent"] as TabKey[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${
                  activeTab === tab
                    ? "bg-emerald-700 text-white shadow-sm"
                    : "bg-white border border-slate-200 text-slate-700 hover:bg-emerald-50"
                }`}
                aria-pressed={activeTab === tab}
              >
                {tabLabel(tab)}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-72 rounded-2xl bg-slate-100 animate-pulse border border-slate-100"
              />
            ))}
          </div>
        ) : filteredListings.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            {isNe ? "यस श्रेणीमा विशेष प्रोपर्टी भेटिएन।" : (
              <>
                No properties found for{" "}
                <span className="font-semibold">{activeTab}</span>.
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredListings.map((item, idx) => {
              const rawAddress =
                (isNe && item.address_ne) || item.full_address || item.address || "";
              const propertyLocation =
                rawAddress
                  .split(",")
                  .filter((part) => !part.toLowerCase().includes("nepal"))
                  .join(",")
                  .trim() || (isNe ? "नेपाल" : "Nepal");
              const titleText =
                (isNe && item.post_title_ne) ||
                item.post_title ||
                item.propertyType ||
                "Property";
              const descText =
                (isNe && item.description_ne) ||
                item.description ||
                (isNe
                  ? "उत्कृष्ट स्थानमा रहेको भरपर्दो प्रोपर्टी।"
                  : "A well-located property with essential amenities.");
              const hasVideo =
                Boolean(item.hasVideo) ||
                (Array.isArray(item.listingVideos) && item.listingVideos.length > 0);

              return (
                <div
                  key={item.id}
                  className="relative group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-slate-200/80"
                >
                  <Link
                    href={localizePath(`/view-listing/${item.id}`)}
                    className="block"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden cursor-pointer bg-slate-100">
                      <SafePropertyImage
                        src={item.listingImages?.[0]?.url}
                        alt={`${titleText} — ${propertyLocation}`}
                        priority={idx < 3}
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 cursor-pointer"
                      />
                      <div className="absolute top-3 left-3 flex items-center gap-1.5">
                        <span className="px-3 py-1 rounded-full bg-amber-500 text-white text-xs font-extrabold shadow-sm">
                          ★ {isNe ? "विशेष" : "Featured"}
                        </span>
                        {hasVideo && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-600/95 text-white text-xs font-extrabold shadow-sm">
                            <PlayCircleIcon className="h-3.5 w-3.5" />
                            <span>{isNe ? "भिडियो" : "Video"}</span>
                          </span>
                        )}
                      </div>
                      <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-sm px-3.5 py-1.5 rounded-xl text-emerald-800 font-extrabold text-base shadow-md">
                        {item.price
                          ? `Rs ${formatCurrency(item.price)}`
                          : isNe
                            ? "मूल्य सोध्नुहोस्"
                            : "Price on Request"}
                      </div>
                    </div>

                    <div className="p-5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 line-clamp-1 group-hover:text-emerald-800 transition-colors">
                          {titleText}
                        </h3>
                        {item.propertyType ? (
                          <span className="shrink-0 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                            {item.propertyType}
                          </span>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-1.5 text-slate-600">
                        <MapPinIcon className="h-5 w-5 text-emerald-600 shrink-0" />
                        <span className="text-sm sm:text-base font-semibold line-clamp-1">
                          {propertyLocation}
                        </span>
                      </div>

                      <p className="text-slate-600 text-sm line-clamp-2 leading-relaxed">
                        {descText}
                      </p>

                      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-sm font-bold text-slate-700">
                        <div className="flex items-center gap-1.5">
                          <HomeIcon className="h-5 w-5 text-emerald-700 shrink-0" />
                          <span className="truncate">
                            {item.rooms || "N/A"} {isNe ? "कोठा" : "Rooms"}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <BeakerIcon className="h-5 w-5 text-emerald-700 shrink-0" />
                          <span className="truncate">
                            {item.bathrooms || "N/A"} {isNe ? "बाथ" : "Baths"}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <SquaresPlusIcon className="h-5 w-5 text-emerald-700 shrink-0" />
                          <span className="truncate">{item.area || "N/A"}</span>
                        </div>
                      </div>
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleFavorite(item.id);
                    }}
                    className="absolute top-3 right-3 p-2.5 bg-white/90 rounded-full hover:bg-white shadow-sm z-10 cursor-pointer"
                    aria-label={`Toggle favorite ${titleText}`}
                  >
                    {favorites.includes(item.id) ? (
                      <HeartIconSolid className="h-5 w-5 text-red-500" />
                    ) : (
                      <HeartIcon className="h-5 w-5 text-slate-600 hover:text-red-500" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default FeaturedProperties;
