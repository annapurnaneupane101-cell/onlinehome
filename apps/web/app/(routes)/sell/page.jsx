import ListingMapView from "@/app/_components/ListingMapView.js";
import { getInitialHomepageListings } from "@/lib/public-listings";
import React from "react";

export const dynamic = "force-dynamic";

async function ForSell() {
  const { primaryListings, secondaryListings, featuredListings } =
    await getInitialHomepageListings("Sell", "All");

  return (
    <ListingMapView
      initialAction="Sell"
      initialPropertyType="All"
      initialPrimaryListings={primaryListings}
      initialSecondaryListings={secondaryListings}
      initialFeaturedListings={featuredListings}
    />
  );
}

export default ForSell;
