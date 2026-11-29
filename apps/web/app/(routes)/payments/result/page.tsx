"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";

function PaymentResultBody() {
  const params = useSearchParams();
  const { localizePath } = useLocale();
  const status = params.get("status");
  const provider = params.get("provider");
  const paymentId = params.get("paymentId");
  const reason = params.get("reason");
  const isSuccess = status === "success";

  return (
    <main className="min-h-[75vh] flex items-center justify-center px-4 py-16 bg-slate-50">
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-lg p-8 text-center space-y-5">
        {isSuccess ? (
          <CheckCircle2 className="w-16 h-16 text-emerald-600 mx-auto" />
        ) : (
          <XCircle className="w-16 h-16 text-rose-600 mx-auto" />
        )}
        <h1 className="text-2xl font-extrabold text-slate-900">
          {isSuccess ? "Payment Verified!" : "Payment Not Completed"}
        </h1>
        <p className="text-sm text-slate-600">
          {isSuccess
            ? `Your ${provider?.toUpperCase() || "gateway"} payment has been verified and applied to your account.`
            : `Gateway returned status: ${reason || "cancelled"}. No duplicate charge was confirmed.`}
        </p>
        {paymentId && (
          <p className="text-xs font-mono text-slate-400 break-all">Ref: {paymentId}</p>
        )}
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link
            href={localizePath("/services")}
            className="rounded-xl bg-emerald-700 text-white font-bold px-5 py-2.5 text-sm hover:bg-emerald-800"
          >
            Home Maintenance
          </Link>
          <Link
            href={localizePath("/")}
            className="rounded-xl border border-slate-300 text-slate-800 font-bold px-5 py-2.5 text-sm hover:bg-slate-50"
          >
            Back Home
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function PaymentResultPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-sm">Loading payment status...</div>}>
      <PaymentResultBody />
    </Suspense>
  );
}
