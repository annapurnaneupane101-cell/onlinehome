"use client";

import dynamic from "next/dynamic";

const OpenStreetMapSection = dynamic(() => import("./OpenStreetMapSectionLeaflet"), {
  ssr: false,
  loading: () => (
    <div
      aria-hidden="true"
      className="h-64 w-full animate-pulse rounded-xl bg-gray-100"
    />
  ),
});

export default OpenStreetMapSection;
