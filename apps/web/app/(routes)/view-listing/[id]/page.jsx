import { getPublicListingDetailById } from "@/lib/public-listings";
import { getServerLocale } from "@/lib/locale-server";
import ViewListing from "./ViewListing";

export const dynamic = "force-dynamic";

function resolveOgImageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") {
    return "https://onlinehome.com.np/homepageFacebook.jpg";
  }
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  const base = (process.env.NEXT_PUBLIC_IMAGE_URL || "").trim();
  return base ? `${base}${trimmed}` : "https://onlinehome.com.np/homepageFacebook.jpg";
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const locale = await getServerLocale();
  const baseUrl = "https://onlinehome.com.np";
  const fullUrl = `${baseUrl}/view-listing/${id}`;

  try {
    const listing = await getPublicListingDetailById(id, {
      incrementViews: false,
    });

    if (!listing) {
      return {
        title:
          locale === "ne"
            ? "प्रोपर्टी भेटिएन | अनलाइनहोम"
            : "Property Not Found | OnlineHome",
        description:
          locale === "ne"
            ? "तपाईंले खोज्नुभएको प्रोपर्टी उपलब्ध छैन।"
            : "The requested property listing could not be found.",
        robots: { index: false },
      };
    }

    const imageUrl = resolveOgImageUrl(listing.listingImages?.[0]?.url);
    const titleBase =
      (locale === "ne" && listing.post_title_ne) ||
      listing.post_title ||
      `${listing.propertyType || "Property"} for ${listing.action || "Rent"} in ${
        listing.address?.split(", Nepal")[0] || "Nepal"
      }`;
    const propertyTitle = `${titleBase} | OnlineHome Nepal`;

    const rawDesc =
      (locale === "ne" && listing.description_ne) || listing.description || "";
    const description = rawDesc
      ? rawDesc.length > 155
        ? `${rawDesc.substring(0, 155)}...`
        : rawDesc
      : `Explore this ${listing.propertyType || "property"} on OnlineHome — Nepal's trusted real estate platform.`;

    return {
      title: propertyTitle,
      description,
      metadataBase: new URL(baseUrl),
      openGraph: {
        title: propertyTitle,
        description,
        url: fullUrl,
        siteName: "onlinehome.com.np",
        images: [
          {
            url: imageUrl,
            width: 1200,
            height: 630,
            alt: propertyTitle,
          },
        ],
        locale: locale === "ne" ? "ne_NP" : "en_US",
        type: "website",
      },
      twitter: {
        card: "summary_large_image",
        title: propertyTitle,
        description,
        creator: "@room_and_home",
        site: "@room_and_home",
        images: {
          url: imageUrl,
          alt: propertyTitle,
        },
      },
      alternates: {
        canonical: fullUrl,
      },
      robots: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
      other: {
        "fb:app_id": "1112654223121169",
        "viber:image": imageUrl,
        "viber:title": propertyTitle,
        "viber:description": description,
      },
    };
  } catch (error) {
    console.error("[view-listing generateMetadata] Error:", error);
    return {
      title: "Property Listing | OnlineHome",
      description: "View property details on onlinehome.com.np",
    };
  }
}

export default async function Page({ params }) {
  const { id } = await params;
  const listing = await getPublicListingDetailById(id, {
    incrementViews: true,
  });

  return <ViewListing initialListing={listing} listingId={id} />;
}
