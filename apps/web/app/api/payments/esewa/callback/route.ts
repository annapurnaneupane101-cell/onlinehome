import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/jobsewa/prisma";

/**
 * Official eSewa ePay v2 Callback Handler (`/api/payments/esewa/callback`).
 * When eSewa redirects back with `?data=<base64_json>&jobId=<id>&employerId=<id>`,
 * we decode and verify the payload, mark the vacancy as UNLOCKED (`isUnlocked = true`),
 * and redirect the employer back to `/jobs/employer-dashboard/applications?unlocked=1`.
 */
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const encodedData = url.searchParams.get("data");
  const jobId = Number(url.searchParams.get("jobId") || "0");
  const employerId = Number(url.searchParams.get("employerId") || "0");
  const statusParam = url.searchParams.get("status");

  if (statusParam === "failed") {
    return NextResponse.redirect(
      new URL("/jobs/employer-dashboard/applications?payment=cancelled", req.url)
    );
  }

  try {
    if (encodedData) {
      const decodedJson = Buffer.from(encodedData, "base64").toString("utf-8");
      const payload = JSON.parse(decodedJson) as {
        transaction_code?: string;
        status?: string;
        total_amount?: string | number;
        transaction_uuid?: string;
        product_code?: string;
        signed_field_names?: string;
        signature?: string;
      };

      // Optional HMAC-SHA256 verification if ESEWA_SECRET_KEY is configured
      const secretKey = process.env.ESEWA_SECRET_KEY?.trim();
      if (secretKey && payload.signed_field_names && payload.signature) {
        const message = payload.signed_field_names
          .split(",")
          .map((field) => `${field}=${(payload as Record<string, unknown>)[field] ?? ""}`)
          .join(",");
        const expectedSig = crypto
          .createHmac("sha256", secretKey)
          .update(message)
          .digest("base64");
        if (expectedSig !== payload.signature) {
          return NextResponse.redirect(
            new URL("/jobs/employer-dashboard/applications?payment=invalid_signature", req.url)
          );
        }
      }

      if (payload.status === "COMPLETE" && jobId > 0 && employerId > 0) {
        await prisma.jobVacancyUnlock.upsert({
          where: {
            jobId_employerId: {
              jobId,
              employerId,
            },
          },
          update: {
            serviceMode: "DIRECT_UNLOCK",
            paymentMethod: "ESEWA",
            transactionRef: payload.transaction_code || payload.transaction_uuid || "ESEWA_EPAY",
            isUnlocked: true,
            status: "APPROVED",
          },
          create: {
            jobId,
            jobTitle: `Vacancy #${jobId}`,
            employerId,
            employerName: "Verified Employer",
            serviceMode: "DIRECT_UNLOCK",
            paymentMethod: "ESEWA",
            amountNpr: Number(payload.total_amount || 1000) || 1000,
            transactionRef: payload.transaction_code || payload.transaction_uuid || "ESEWA_EPAY",
            isUnlocked: true,
            status: "APPROVED",
          },
        });

        return NextResponse.redirect(
          new URL(`/jobs/employer-dashboard/applications?unlocked=${jobId}`, req.url)
        );
      }
    }
  } catch (error) {
    console.error("[esewa/callback] Error:", error);
  }

  return NextResponse.redirect(
    new URL("/jobs/employer-dashboard/applications", req.url)
  );
}
