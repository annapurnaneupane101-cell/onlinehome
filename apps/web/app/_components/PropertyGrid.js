"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Heart,
  Bath,
  BedDouble,
  MapPin,
  Ruler,
  Car,
  Images,
  PlayCircle,
} from "lucide-react";
import { formatCurrency } from "@/components/helpers/formatCurrency";
import SafePropertyImage from "@/components/SafePropertyImage";
import { useLocale } from "@/contexts/LocaleContext";

const PropertyCard = ({ item, toggleFavorite, favorites, priority = false }) => {
  const { locale, localizePath } = useLocale();
  const isNe = locale === "ne";
  const isFavorite = favorites.includes(item.id);
  const imageCount = item?.listingImages?.length || 0;
  const hasVideo =
    Boolean(item?.hasVideo) ||
    (Array.isArray(item?.listingVideos) && item.listingVideos.length > 0);

  const imageUrl = item?.listingImages?.[0]?.url || null;

  const rawAddress =
    (isNe && item?.address_ne) || item?.address || item?.full_address || "";
  const location =
    rawAddress.split(", Nepal")[0]?.trim() || (isNe ? "नेपाल" : "Nepal");

  const titleText =
    (isNe && item?.post_title_ne) ||
    item?.title ||
    item?.post_title ||
    (isNe ? "प्रोपर्टी विवरण" : "Property Listing");

  const descText =
    (isNe && item?.description_ne) ||
    item?.description ||
    (isNe
      ? "आवश्यक सुविधाहरूसहितको उत्कृष्ट स्थानमा रहेको प्रोपर्टी।"
      : "A well-located property with essential amenities.");

  const isSell = /sell|sale/i.test(String(item?.action || ""));

  return (
    <div className="relative group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-slate-200/80">
      <Link href={localizePath(`/view-listing/${item.id}`)} className="block">
        {/* Image Container */}
        <div className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden bg-slate-100">
          <SafePropertyImage
            src={imageUrl}
            alt={titleText}
            priority={priority}
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 cursor-pointer"
          />

          {/* Price Tag */}
          <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-sm px-3.5 py-1.5 rounded-xl text-emerald-800 font-extrabold text-base shadow-md">
            {item.price
              ? `Rs ${formatCurrency(item.price)}`
              : isNe
                ? "मूल्य सोध्नुहोस्"
                : "Price on Request"}
          </div>

          {/* Photo Count */}
          {imageCount > 1 && (
            <div className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 bg-slate-900/80 text-white px-2.5 py-1 rounded-full text-xs font-bold">
              <Images className="h-3.5 w-3.5" />
              <span>{imageCount}</span>
            </div>
          )}

          {/* Action + Video Badges */}
          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            <span
              className={`px-3.5 py-1 rounded-full text-white text-xs sm:text-sm font-extrabold shadow-sm ${
                isSell ? "bg-blue-700" : "bg-emerald-700"
              }`}
            >
              {isNe
                ? isSell
                  ? "बिक्रीमा"
                  : "भाडामा"
                : isSell
                  ? "For Sale"
                  : "For Rent"}
            </span>
            {hasVideo && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-600/95 text-white text-xs font-extrabold shadow-sm">
                <PlayCircle className="h-3.5 w-3.5" />
                <span>{isNe ? "भिडियो" : "Video"}</span>
              </span>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="p-5 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-extrabold text-lg sm:text-xl text-slate-900 line-clamp-2 leading-snug group-hover:text-emerald-800 transition-colors">
              {titleText}
            </h3>
            {item.propertyType && (
              <span className="shrink-0 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                {item.propertyType}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-slate-600">
            <MapPin className="h-5 w-5 text-emerald-600 shrink-0" />
            <span className="text-sm sm:text-base font-semibold truncate">
              {location}
            </span>
          </div>

          {/* Description */}
          <p className="text-slate-600 text-sm line-clamp-2 leading-relaxed">
            {descText}
          </p>

          {/* Property Details */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-3 border-t border-slate-100 text-sm font-bold text-slate-700">
            {item.rooms ? (
              <div className="flex items-center gap-1.5">
                <BedDouble className="h-5 w-5 text-emerald-700 shrink-0" />
                <span>
                  {item.rooms} {isNe ? "कोठा" : "Rooms"}
                </span>
              </div>
            ) : null}
            {item.bathrooms ? (
              <div className="flex items-center gap-1.5">
                <Bath className="h-5 w-5 text-emerald-700 shrink-0" />
                <span>
                  {item.bathrooms} {isNe ? "बाथ" : "Bath"}
                </span>
              </div>
            ) : null}
            {item.parking ? (
              <div className="flex items-center gap-1.5">
                <Car className="h-5 w-5 text-emerald-700 shrink-0" />
                <span className="truncate max-w-[110px]">{item.parking}</span>
              </div>
            ) : null}
            {item.area ? (
              <div className="flex items-center gap-1.5">
                <Ruler className="h-5 w-5 text-emerald-700 shrink-0" />
                <span>{item.area}</span>
              </div>
            ) : null}
          </div>
        </div>
      </Link>

      {/* Favorite Button - Outside Link to prevent interference */}
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggleFavorite(item.id);
        }}
        className="absolute top-3 right-3 p-2.5 rounded-full bg-white/90 hover:bg-white shadow-sm transition-colors z-10 cursor-pointer"
        aria-label="Save property"
      >
        <Heart
          className={`h-5 w-5 ${
            isFavorite ? "fill-red-500 text-red-500" : "text-slate-600"
          }`}
        />
      </button>
    </div>
  );
};

const PropertyGrid = ({
  properties,
  isLoading,
  currentPage,
  itemsPerPage,
  onPageChange,
  favorites,
  toggleFavorite,
}) => {
  const { locale } = useLocale();
  const isNe = locale === "ne";

  const currentItems = useMemo(() => {
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    return properties.slice(indexOfFirstItem, indexOfLastItem);
  }, [properties, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(properties.length / itemsPerPage);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={`skeleton-${index}`}
            className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100 animate-pulse"
          >
            <div className="aspect-[16/10] w-full bg-slate-200"></div>
            <div className="p-5">
              <div className="h-6 bg-slate-200 rounded mb-2"></div>
              <div className="h-4 bg-slate-200 rounded w-3/4 mb-3"></div>
              <div className="grid grid-cols-3 gap-2">
                <div className="h-4 bg-slate-200 rounded"></div>
                <div className="h-4 bg-slate-200 rounded"></div>
                <div className="h-4 bg-slate-200 rounded"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (properties.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="bg-slate-50 max-w-md mx-auto p-6 rounded-2xl border border-slate-200">
          <div className="text-3xl mb-3">🏠</div>
          <h3 className="text-lg font-bold text-slate-900 mb-1">
            {isNe ? "कुनै प्रोपर्टी भेटिएन" : "No properties found"}
          </h3>
          <p className="text-slate-500 text-sm">
            {isNe
              ? "कृपया खोज फिल्टर परिवर्तन गरी पुन: प्रयास गर्नुहोस्।"
              : "Try adjusting your search criteria or filters"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Property Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {currentItems.map((item, index) => (
          <PropertyCard
            key={`property-${item.id}-${index}`}
            item={item}
            toggleFavorite={toggleFavorite}
            favorites={favorites}
            priority={currentPage === 1 && index < 3}
          />
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center space-x-2 mt-8">
          <button
            type="button"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className={`px-3.5 py-2 rounded-xl text-sm font-bold cursor-pointer ${
              currentPage === 1
                ? "text-slate-400 cursor-not-allowed"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            {isNe ? "अघिल्लो" : "Previous"}
          </button>

          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            let pageNumber;
            if (totalPages <= 5) {
              pageNumber = i + 1;
            } else if (currentPage <= 3) {
              pageNumber = i + 1;
            } else if (currentPage >= totalPages - 2) {
              pageNumber = totalPages - 4 + i;
            } else {
              pageNumber = currentPage - 2 + i;
            }

            return (
              <button
                type="button"
                key={pageNumber}
                onClick={() => onPageChange(pageNumber)}
                className={`px-3.5 py-2 rounded-xl text-sm font-bold cursor-pointer ${
                  currentPage === pageNumber
                    ? "bg-emerald-700 text-white shadow-xs"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {pageNumber}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className={`px-3.5 py-2 rounded-xl text-sm font-bold cursor-pointer ${
              currentPage === totalPages
                ? "text-slate-400 cursor-not-allowed"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            {isNe ? "अर्को" : "Next"}
          </button>
        </div>
      )}

      {/* Results Summary */}
      <div className="text-center text-sm text-slate-500 mt-4 font-medium">
        {isNe
          ? `कुल ${properties.length} मध्ये ${Math.min(currentPage * itemsPerPage, properties.length)} प्रोपर्टी देखाइँदै`
          : `Showing ${Math.min(currentPage * itemsPerPage, properties.length)} of ${properties.length} properties`}
      </div>
    </div>
  );
};

export default PropertyGrid;
