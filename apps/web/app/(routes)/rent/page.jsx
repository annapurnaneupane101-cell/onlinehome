import ListingMapView from "@/app/_components/ListingMapView.js";
import { getInitialHomepageListings } from "@/lib/public-listings";
import React from "react";

export const dynamic = "force-dynamic";

async function ForRent() {
  const { primaryListings, secondaryListings, featuredListings } =
    await getInitialHomepageListings("Rent", "All");

  return (
    <ListingMapView
      initialAction="Rent"
      initialPropertyType="All"
      initialPrimaryListings={primaryListings}
      initialSecondaryListings={secondaryListings}
      initialFeaturedListings={featuredListings}
    />
  );
}

export default ForRent;
