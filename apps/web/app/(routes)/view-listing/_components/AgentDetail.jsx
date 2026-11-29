"use client";

import React from "react";
import { MessageCircle, Phone } from "lucide-react";
import {
  buildPlatformWhatsAppUrl,
  PLATFORM_SUPPORT_CONFIG,
} from "@onlinehome/schemas";
import SafePropertyImage from "@/components/SafePropertyImage";
import { useLocale } from "@/contexts/LocaleContext";

function AgentDetail({ listingDetail }) {
  const { locale } = useLocale();
  const isNe = locale === "ne";

  const phone = listingDetail?.phone || PLATFORM_SUPPORT_CONFIG.primaryPhoneDisplay;
  const titleText =
    (isNe && listingDetail?.post_title_ne) ||
    listingDetail?.post_title ||
    "Property";

  const waHref = buildPlatformWhatsAppUrl(
    `Hello OnlineHome, I am interested in listing #${listingDetail?.id || ""} (${titleText}). Please share viewing details.`,
  );

  return (
    <div className="flex flex-col gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200/90">
      <div className="flex items-center gap-3.5 w-full">
        <div className="relative h-14 w-14 rounded-full overflow-hidden border-2 border-emerald-200 bg-white shrink-0">
          <SafePropertyImage
            src={listingDetail?.profileImage || "/assets/images/fallBackAgent.webp"}
            fallbackSrc="/assets/images/fallBackAgent.webp"
            alt="OnlineHome Support Agent"
            className="absolute inset-0 w-full h-full object-cover"
          />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-extrabold text-slate-900 truncate">
            {listingDetail?.fullName || "OnlineHome Nepal Desk"}
          </h3>
          <p className="text-xs font-medium text-slate-500 truncate">
            {isNe
              ? "प्रमाणित घरजग्गा समन्वय डेस्क · कलंकी"
              : "Verified Property Coordination Desk · Kalanki"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
        <a
          href={`tel:+977${String(phone).replace(/\D/g, "").slice(-10)}`}
          className="flex items-center justify-center gap-2 text-sm font-extrabold bg-emerald-700 hover:bg-emerald-800 text-white py-3 px-4 rounded-xl shadow-xs transition-colors"
        >
          <Phone className="w-4 h-4 shrink-0" />
          <span>
            {isNe ? "कल गर्नुहोस्:" : "Call:"} {phone}
          </span>
        </a>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 text-sm font-extrabold bg-[#25D366] hover:bg-[#1ebe5d] text-white py-3 px-4 rounded-xl shadow-xs transition-colors"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span>{isNe ? "ह्वाट्सएपमा सोध्नुहोस्" : "Ask on WhatsApp"}</span>
        </a>
      </div>
    </div>
  );
}

export default AgentDetail;
