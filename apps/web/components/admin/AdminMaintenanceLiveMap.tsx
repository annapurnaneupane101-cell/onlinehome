"use client";

import React from "react";
import dynamic from "next/dynamic";
import type { ServiceBookingDto, ServiceProviderDto } from "@onlinehome/schemas";

const AdminMaintenanceLiveMapLeaflet = dynamic(
  () => import("./AdminMaintenanceLiveMapLeaflet"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[360px] sm:h-[420px] rounded-2xl border border-slate-200 bg-slate-100 animate-pulse flex items-center justify-center text-xs font-semibold text-slate-500">
        Loading 100% Free OpenStreetMap Live Dispatch Radar...
      </div>
    ),
  },
);

export function AdminMaintenanceLiveMap({
  bookings,
  providers,
  selectedBookingId,
  onSelectBooking,
}: {
  bookings: ServiceBookingDto[];
  providers: ServiceProviderDto[];
  selectedBookingId?: string | null;
  onSelectBooking?: (bookingId: string) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3 font-semibold text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
            Online Approved Mistri
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" />
            Emergency / 3-Min Fallback
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500 inline-block" />
            Searching / Offers Open
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" />
            Active Dispatched Job
          </span>
        </div>
        <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
          100% Free OpenStreetMap · Rs. 0 Map Cost
        </span>
      </div>
      <AdminMaintenanceLiveMapLeaflet
        bookings={bookings}
        providers={providers}
        selectedBookingId={selectedBookingId}
        onSelectBooking={onSelectBooking}
      />
    </div>
  );
}
