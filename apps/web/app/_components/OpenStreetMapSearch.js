"use client";

import dynamic from "next/dynamic";

const OpenStreetMapSearch = dynamic(() => import("./OpenStreetMapSearchLeaflet"), {
  ssr: false,
  loading: () => (
    <div
      aria-hidden="true"
      className="h-12 w-full animate-pulse rounded-lg bg-gray-100"
    />
  ),
});

export default OpenStreetMapSearch;
