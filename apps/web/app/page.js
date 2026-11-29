import HomePortalSwitcher from "./_components/HomePortalSwitcher";
import ListingMapView from "./_components/ListingMapView";
import { getInitialHomepageListings } from "@/lib/public-listings";
import { getServerLocale } from "@/lib/locale-server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getServerLocale();
  const base = "https://onlinehome.com.np";
  return {
    title:
      locale === "ne"
        ? "अनलाइनहोम — कोठा, घरजग्गा, घर मर्मत र रोजगारी"
        : "OnlineHome — Rooms, Real Estate, Home Maintenance & Jobs",
    alternates: {
      canonical: base,
    },
  };
}

export default async function Home() {
  const { primaryListings, secondaryListings, featuredListings } =
    await getInitialHomepageListings("All", "All");

  return (
    <>
      <HomePortalSwitcher />
      <div id="property-listings">
        <ListingMapView
          initialAction="All"
          initialPropertyType="All"
          initialPrimaryListings={primaryListings}
          initialSecondaryListings={secondaryListings}
          initialFeaturedListings={featuredListings}
        />
      </div>
    </>
  );
}
