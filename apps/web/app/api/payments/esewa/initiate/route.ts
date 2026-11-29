import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getAgencySettingsAction } from "@/actions/agency";
import { getCurrentUser } from "@/actions/auth";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as { jobId?: number; jobTitle?: string };
    const jobId = Number(body.jobId || 0);
    if (!jobId) {
      return NextResponse.json({ error: "Invalid jobId" }, { status: 400 });
    }

    const settings = await getAgencySettingsAction();
    const amount = String(settings.unlockFeeNpr || 1000);
    const merchantCode = process.env.ESEWA_MERCHANT_CODE?.trim();
    const secretKey = process.env.ESEWA_SECRET_KEY?.trim();

    if (!merchantCode || !secretKey) {
      return NextResponse.json({
        mode: "DIRECT_GATEWAY",
        amount: settings.unlockFeeNpr,
        esewaId: settings.esewaId,
        bankAccountNumber: settings.bankAccountNumber,
      });
    }

    const transactionUuid = `JS-${jobId}-${user.id}-${Date.now()}`;
    const signedFieldNames = "total_amount,transaction_uuid,product_code";
    const message = `total_amount=${amount},transaction_uuid=${transactionUuid},product_code=${merchantCode}`;
    const signature = crypto
      .createHmac("sha256", secretKey)
      .update(message)
      .digest("base64");

    const origin = new URL(req.url).origin;
    const epayUrl =
      process.env.ESEWA_EPAY_URL?.trim() ||
      "https://epay.esewa.com.np/api/epay/main/v2/form";

    return NextResponse.json({
      mode: "ESEWA_EPAY_V2",
      epayUrl,
      fields: {
        amount,
        tax_amount: "0",
        total_amount: amount,
        transaction_uuid: transactionUuid,
        product_code: merchantCode,
        product_service_charge: "0",
        product_delivery_charge: "0",
        success_url: `${origin}/api/payments/esewa/callback?jobId=${jobId}&employerId=${user.id}`,
        failure_url: `${origin}/api/payments/esewa/callback?status=failed&jobId=${jobId}`,
        signed_field_names: signedFieldNames,
        signature,
      },
    });
  } catch (error) {
    console.error("[esewa/initiate] Error:", error);
    return NextResponse.json({ error: "Failed to initiate payment" }, { status: 500 });
  }
}
