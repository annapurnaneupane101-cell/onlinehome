"use client";

import React, { useEffect, useState } from "react";

const FALLBACK_PROPERTY_IMAGE = "/assets/images/placeholder-property.png";

export function normalizeListingImageUrl(rawUrl?: string | null): string {
  if (!rawUrl || typeof rawUrl !== "string") return FALLBACK_PROPERTY_IMAGE;
  const trimmed = rawUrl.trim();
  if (!trimmed) return FALLBACK_PROPERTY_IMAGE;
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("data:")
  ) {
    return trimmed;
  }
  const base = (process.env.NEXT_PUBLIC_IMAGE_URL || "").trim();
  return base ? `${base}${trimmed}` : FALLBACK_PROPERTY_IMAGE;
}

export function hasValidListingImage(
  listing: {
    listingImages?: Array<{ url?: string | null } | null> | null;
    images?: Array<string | null> | null;
  } | null | undefined,
): boolean {
  if (!listing) return false;
  if (Array.isArray(listing.listingImages)) {
    if (
      listing.listingImages.some(
        (img) => typeof img?.url === "string" && img.url.trim().length > 0,
      )
    ) {
      return true;
    }
  }
  if (Array.isArray(listing.images)) {
    if (
      listing.images.some(
        (url) => typeof url === "string" && url.trim().length > 0,
      )
    ) {
      return true;
    }
  }
  return false;
}

interface SafePropertyImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  priority?: boolean;
  fallbackSrc?: string;
}

/**
 * Bulletproof direct-CDN property image renderer with automatic fallback.
 * Never starts at opacity-0 so SSR and browser-cached images paint immediately
 * without getting stuck invisible if `load` fires before React hydration.
 */
export default function SafePropertyImage({
  src,
  alt,
  className = "w-full h-full object-cover",
  priority = false,
  fallbackSrc = FALLBACK_PROPERTY_IMAGE,
}: SafePropertyImageProps) {
  const resolved = normalizeListingImageUrl(src);
  const [imgSrc, setImgSrc] = useState(resolved);

  useEffect(() => {
    setImgSrc(resolved);
  }, [resolved]);

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={imgSrc}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => {
        if (imgSrc !== fallbackSrc) {
          setImgSrc(fallbackSrc);
        }
      }}
      className={`bg-slate-100 ${className}`}
    />
  );
}
