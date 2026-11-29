import crypto from "node:crypto";
import { prisma } from "@onlinehome/db";
import type {
  InitiatePaymentInput,
  ManualPaymentProofInput,
  PaymentDto,
  PaymentInitiateResponseDto,
  PaymentProvider,
  PaymentPurpose,
  PaymentStatus,
  PaymentVertical,
} from "@onlinehome/schemas";
import { AppError } from "../errors";
import { assertCapability, type AuthContext } from "../auth/identity";
import { sendExpoPushToUsers } from "../devices/service";

function serializePayment(row: {
  id: string;
  vertical: string;
  purpose: string;
  referenceType: string;
  referenceId: string;
  provider: string;
  amountNpr: number;
  currency: string;
  status: string;
  providerTxnUuid: string | null;
  providerRefId: string | null;
  receiptUrl: string | null;
  senderIdentifier: string | null;
  adminNote: string | null;
  verifiedAt: Date | null;
  createdAt: Date;
}): PaymentDto {
  return {
    id: row.id,
    vertical: row.vertical as PaymentVertical,
    purpose: row.purpose as PaymentPurpose,
    referenceType: row.referenceType,
    referenceId: row.referenceId,
    provider: row.provider as PaymentProvider,
    amountNpr: row.amountNpr,
    currency: row.currency,
    status: row.status as PaymentStatus,
    providerTxnUuid: row.providerTxnUuid,
    providerRefId: row.providerRefId,
    receiptUrl: row.receiptUrl,
    senderIdentifier: row.senderIdentifier,
    adminNote: row.adminNote,
    verifiedAt: row.verifiedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

async function getAgencyPaymentSettings() {
  const row = await prisma.agencySetting.findUnique({ where: { id: 1 } });
  return {
    unlockFeeNpr: row?.unlockFeeNpr ?? 1000,
    trainingFeeNpr: row?.trainingFeeNpr ?? 500,
    esewaId: row?.esewaId ?? "9851451644",
    esewaName: row?.esewaName ?? "Ashok Neupane",
    esewaQrUrl: row?.esewaQrUrl ?? "/payments/esewa-qr.jpg",
    bankName: row?.bankName ?? "Kumari Bank Limited",
    bankAccountNumber: row?.bankAccountNumber ?? "2040182542300001",
    bankAccountName: row?.bankAccountName ?? "ASHOK NEUPANE",
    bankQrUrl: row?.bankQrUrl ?? "/payments/kumari-bank-qr.jpg",
  };
}

async function resolveExpectedAmountNpr(
  input: InitiatePaymentInput,
  settings: Awaited<ReturnType<typeof getAgencyPaymentSettings>>,
): Promise<number> {
  switch (input.purpose) {
    case "ROOM_SHOWING_FEE":
      return 500;
    case "JOB_TRAINING_FEE":
      return settings.trainingFeeNpr || 500;
    case "JOB_DIRECT_UNLOCK":
      return settings.unlockFeeNpr || 1000;
    case "MAINTENANCE_INSPECTION_FEE": {
      const booking = await prisma.serviceBooking.findUnique({
        where: { id: input.referenceId },
        select: { inspectionFeeNpr: true },
      });
      return booking?.inspectionFeeNpr || 500;
    }
    case "MAINTENANCE_FINAL_PAYMENT": {
      const booking = await prisma.serviceBooking.findUnique({
        where: { id: input.referenceId },
        select: { finalQuoteNpr: true },
      });
      if (!booking?.finalQuoteNpr && !input.amountNpr) {
        throw new AppError(400, "BAD_REQUEST", "Final repair quote amount is not set yet.");
      }
      return booking?.finalQuoteNpr || input.amountNpr || 500;
    }
    default:
      return input.amountNpr || 500;
  }
}

function buildEsewaFormFields(params: {
  amountNpr: number;
  txnUuid: string;
  origin: string;
  paymentId: string;
}) {
  const merchantCode = (process.env.ESEWA_MERCHANT_CODE || "").trim();
  const secretKey = (process.env.ESEWA_SECRET_KEY || "").trim();
  if (!merchantCode || !secretKey) {
    return null;
  }

  const amount = String(params.amountNpr);
  const signedFieldNames = "total_amount,transaction_uuid,product_code";
  const message = `total_amount=${amount},transaction_uuid=${params.txnUuid},product_code=${merchantCode}`;
  const signature = crypto
    .createHmac("sha256", secretKey)
    .update(message)
    .digest("base64");

  const epayUrl =
    (process.env.ESEWA_EPAY_URL || "").trim() ||
    "https://rc-epay.esewa.com.np/api/epay/main/v2/form";

  return {
    epayUrl,
    fields: {
      amount,
      tax_amount: "0",
      total_amount: amount,
      transaction_uuid: params.txnUuid,
      product_code: merchantCode,
      product_service_charge: "0",
      product_delivery_charge: "0",
      success_url: `${params.origin}/api/v1/payments/esewa/callback?paymentId=${params.paymentId}`,
      failure_url: `${params.origin}/api/v1/payments/esewa/callback?status=failed&paymentId=${params.paymentId}`,
      signed_field_names: signedFieldNames,
      signature,
    },
  };
}

export async function initiatePayment(
  auth: AuthContext,
  input: InitiatePaymentInput,
  origin: string,
): Promise<PaymentInitiateResponseDto> {
  const settings = await getAgencyPaymentSettings();
  const amountNpr = await resolveExpectedAmountNpr(input, settings);
  const prefix =
    input.vertical === "JOBSEWA" ? "JS" : input.vertical === "MAINTENANCE" ? "HM" : "OH";
  const txnUuid = `${prefix}-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const idempotencyKey =
    input.idempotencyKey || `${auth.authUserId}:${input.purpose}:${input.referenceId}:${txnUuid}`;

  const existing = await prisma.payment.findUnique({ where: { idempotencyKey } });
  const payment =
    existing ||
    (await prisma.payment.create({
      data: {
        idempotencyKey,
        userId: auth.authUserId,
        vertical: input.vertical,
        purpose: input.purpose,
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        provider: input.provider,
        amountNpr,
        currency: "NPR",
        status: input.provider === "CASH_AT_OFFICE" ? "PENDING_VERIFICATION" : "INITIATED",
        providerTxnUuid: txnUuid,
      },
    }));

  const manualInstructions = {
    amountNpr: payment.amountNpr,
    esewaId: settings.esewaId,
    esewaName: settings.esewaName,
    esewaQrUrl: settings.esewaQrUrl,
    bankName: settings.bankName,
    bankAccountNumber: settings.bankAccountNumber,
    bankAccountName: settings.bankAccountName,
    bankQrUrl: settings.bankQrUrl,
  };

  if (input.provider === "ESEWA") {
    const esewa = buildEsewaFormFields({
      amountNpr: payment.amountNpr,
      txnUuid: payment.providerTxnUuid || txnUuid,
      origin,
      paymentId: payment.id,
    });
    if (esewa) {
      return {
        payment: serializePayment(payment),
        checkoutType: "ESEWA_FORM_BRIDGE",
        checkoutUrl: `${origin}/api/v1/payments/esewa/checkout/${payment.id}`,
        esewa,
        manualInstructions,
      };
    }
    // Graceful fallback to Manual QR if eSewa merchant credentials aren't set in env yet
    return {
      payment: serializePayment(payment),
      checkoutType: "MANUAL_QR",
      manualInstructions,
    };
  }

  if (input.provider === "KHALTI") {
    const khaltiSecret = (process.env.KHALTI_SECRET_KEY || "").trim();
    const khaltiBase =
      (process.env.KHALTI_API_BASE_URL || "").trim() ||
      "https://a.khalti.com/api/v2";

    if (khaltiSecret) {
      const res = await fetch(`${khaltiBase}/epayment/initiate/`, {
        method: "POST",
        headers: {
          Authorization: `Key ${khaltiSecret}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          return_url: `${origin}/api/v1/payments/khalti/callback?paymentId=${payment.id}`,
          website_url: origin,
          amount: payment.amountNpr * 100, // Khalti expects paisa
          purchase_order_id: payment.providerTxnUuid || payment.id,
          purchase_order_name: `${payment.vertical} - ${payment.purpose}`,
          customer_info: {
            name: auth.fullName,
            email: auth.email,
            phone: auth.phone || "9800000000",
          },
        }),
        signal: AbortSignal.timeout(12_000),
      });

      const body = (await res.json().catch(() => null)) as {
        pidx?: string;
        payment_url?: string;
        detail?: string;
      } | null;

      if (res.ok && body?.pidx && body?.payment_url) {
        const updated = await prisma.payment.update({
          where: { id: payment.id },
          data: {
            providerRefId: body.pidx,
            gatewayPayload: body as object,
          },
        });
        return {
          payment: serializePayment(updated),
          checkoutType: "KHALTI_REDIRECT",
          checkoutUrl: body.payment_url,
          manualInstructions,
        };
      }
      throw new AppError(
        502,
        "PAYMENT_VERIFICATION_FAILED",
        body?.detail || "Failed to initiate Khalti KPG-2 payment.",
      );
    }

    return {
      payment: serializePayment(payment),
      checkoutType: "MANUAL_QR",
      manualInstructions,
    };
  }

  if (input.provider === "CASH_AT_OFFICE") {
    return {
      payment: serializePayment(payment),
      checkoutType: "CASH_CONFIRMED",
      manualInstructions,
    };
  }

  return {
    payment: serializePayment(payment),
    checkoutType: "MANUAL_QR",
    manualInstructions,
  };
}

export async function getEsewaCheckoutHtml(paymentId: string, origin: string): Promise<string> {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment || !payment.providerTxnUuid) {
    throw new AppError(404, "NOT_FOUND", "Payment session not found.");
  }

  const esewa = buildEsewaFormFields({
    amountNpr: payment.amountNpr,
    txnUuid: payment.providerTxnUuid,
    origin,
    paymentId: payment.id,
  });
  if (!esewa) {
    throw new AppError(400, "BAD_REQUEST", "eSewa ePay v2 merchant keys are not configured.");
  }

  const hiddenInputs = Object.entries(esewa.fields)
    .map(
      ([k, v]) =>
        `<input type="hidden" name="${k}" value="${String(v).replace(/"/g, "&quot;")}" />`,
    )
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>Redirecting to eSewa...</title></head>
<body style="font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#f8fafc;">
  <form id="esewa-form" action="${esewa.epayUrl}" method="POST">
    ${hiddenInputs}
    <p style="color:#0f172a;font-weight:600;">Connecting securely to eSewa ePay...</p>
    <noscript><button type="submit">Continue to eSewa</button></noscript>
  </form>
  <script>document.getElementById("esewa-form").submit();</script>
</body>
</html>`;
}

/**
 * Atomic vertical side-effects executed inside Prisma `$transaction` when ANY
 * payment transitions to `COMPLETED`.
 */
async function applyCompletedPaymentEffects(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  payment: {
    id: string;
    userId: string | null;
    vertical: string;
    purpose: string;
    referenceType: string;
    referenceId: string;
    provider: string;
    amountNpr: number;
    providerRefId: string | null;
    receiptUrl: string | null;
    senderIdentifier: string | null;
  },
) {
  if (payment.purpose === "ROOM_SHOWING_FEE" && payment.referenceType === "property_request") {
    await tx.property_requests
      .update({
        where: { id: payment.referenceId },
        data: { hasPaid: "yes", status: "paid", updated_at: new Date() },
      })
      .catch(() => null);
  } else if (
    payment.purpose === "JOB_TRAINING_FEE" &&
    payment.referenceType === "agency_candidate_track"
  ) {
    const trackId = Number(payment.referenceId);
    if (Number.isInteger(trackId) && trackId > 0) {
      await tx.agencyCandidateTrack
        .update({
          where: { id: trackId },
          data: {
            trainingFeePaid: true,
            trainingFeeAmount: payment.amountNpr,
            stage: "TRAINING_PAID",
          },
        })
        .catch(() => null);
    }
  } else if (
    payment.purpose === "JOB_DIRECT_UNLOCK" &&
    payment.referenceType === "job_vacancy_unlock"
  ) {
    // referenceId may be "<jobId>:<employerId>" or unlock row ID
    if (payment.referenceId.includes(":")) {
      const [jobIdRaw, employerIdRaw] = payment.referenceId.split(":");
      const jobId = Number(jobIdRaw);
      const employerId = Number(employerIdRaw);
      if (jobId > 0 && employerId > 0) {
        const job = await tx.job.findUnique({ where: { id: jobId } });
        await tx.jobVacancyUnlock.upsert({
          where: { jobId_employerId: { jobId, employerId } },
          update: {
            serviceMode: "DIRECT_UNLOCK",
            paymentMethod: payment.provider,
            amountNpr: payment.amountNpr,
            transactionRef: payment.providerRefId || payment.id,
            screenshotUrl: payment.receiptUrl,
            senderPhoneOrId: payment.senderIdentifier,
            isUnlocked: true,
            status: "APPROVED",
          },
          create: {
            jobId,
            jobTitle: job?.title || `Vacancy #${jobId}`,
            employerId,
            employerName: job?.companyName || "Verified Employer",
            serviceMode: "DIRECT_UNLOCK",
            paymentMethod: payment.provider,
            amountNpr: payment.amountNpr,
            transactionRef: payment.providerRefId || payment.id,
            screenshotUrl: payment.receiptUrl,
            senderPhoneOrId: payment.senderIdentifier,
            isUnlocked: true,
            status: "APPROVED",
          },
        });
      }
    } else {
      const unlockId = Number(payment.referenceId);
      if (unlockId > 0) {
        await tx.jobVacancyUnlock
          .update({
            where: { id: unlockId },
            data: {
              serviceMode: "DIRECT_UNLOCK",
              paymentMethod: payment.provider,
              transactionRef: payment.providerRefId || payment.id,
              isUnlocked: true,
              status: "APPROVED",
            },
          })
          .catch(() => null);
      }
    }
  } else if (
    payment.purpose === "MAINTENANCE_INSPECTION_FEE" &&
    payment.referenceType === "service_booking"
  ) {
    const existing = await tx.serviceBooking.findUnique({ where: { id: payment.referenceId } });
    if (existing) {
      await tx.serviceBooking.update({
        where: { id: existing.id },
        data: {
          inspectionFeePaid: true,
          status: existing.status === "REQUESTED" ? "CONFIRMED" : existing.status,
        },
      });
    }
  } else if (
    payment.purpose === "MAINTENANCE_FINAL_PAYMENT" &&
    payment.referenceType === "service_booking"
  ) {
    await tx.serviceBooking
      .update({
        where: { id: payment.referenceId },
        data: { finalPaid: true },
      })
      .catch(() => null);
  }
}

async function finalizePaymentCompleted(
  paymentId: string,
  updates: {
    providerRefId?: string | null;
    gatewayPayload?: unknown;
    verifiedByUserId?: string | null;
    adminNote?: string | null;
  },
): Promise<PaymentDto> {
  const updated = await prisma.$transaction(async (tx) => {
    const current = await tx.payment.findUnique({ where: { id: paymentId } });
    if (!current) {
      throw new AppError(404, "NOT_FOUND", "Payment record not found.");
    }
    if (current.status === "COMPLETED") {
      return current;
    }

    const next = await tx.payment.update({
      where: { id: paymentId },
      data: {
        status: "COMPLETED",
        providerRefId: updates.providerRefId ?? current.providerRefId,
        gatewayPayload: (updates.gatewayPayload as object | undefined) ?? undefined,
        verifiedByUserId: updates.verifiedByUserId ?? current.verifiedByUserId,
        adminNote: updates.adminNote ?? current.adminNote,
        verifiedAt: new Date(),
      },
    });

    await applyCompletedPaymentEffects(tx, next);

    await tx.auditLog.create({
      data: {
        actorUserId: updates.verifiedByUserId ?? next.userId,
        action: "PAYMENT_COMPLETED",
        entityType: "payment",
        entityId: next.id,
        metadata: {
          vertical: next.vertical,
          purpose: next.purpose,
          provider: next.provider,
          amountNpr: next.amountNpr,
        },
      },
    });

    return next;
  });

  if (updated.userId) {
    void sendExpoPushToUsers([updated.userId], {
      titleEn: `Payment Verified (NPR ${updated.amountNpr})`,
      titleNe: `भुक्तानी प्रमाणित भयो (रु. ${updated.amountNpr})`,
      bodyEn: `Your payment for ${updated.purpose.replace(/_/g, " ").toLowerCase()} has been confirmed.`,
      bodyNe: `तपाईंको भुक्तानी सफलतापूर्वक प्रमाणित भएको छ।`,
      data: { type: "payment_completed", paymentId: updated.id, vertical: updated.vertical },
    });
  }

  return serializePayment(updated);
}

/**
 * Verifies eSewa ePay v2 callback with MANDATORY HMAC-SHA256 verification
 * AND server-to-server Status Check API verification.
 */
export async function verifyEsewaCallback(params: {
  encodedData?: string | null;
  paymentId?: string | null;
  statusParam?: string | null;
}): Promise<{ ok: boolean; paymentId: string | null; reason?: string }> {
  if (params.statusParam === "failed") {
    if (params.paymentId) {
      await prisma.payment
        .updateMany({
          where: { id: params.paymentId, status: { not: "COMPLETED" } },
          data: { status: "CANCELLED" },
        })
        .catch(() => null);
    }
    return { ok: false, paymentId: params.paymentId ?? null, reason: "cancelled" };
  }

  if (!params.encodedData) {
    return { ok: false, paymentId: params.paymentId ?? null, reason: "missing_data" };
  }

  const secretKey = (process.env.ESEWA_SECRET_KEY || "").trim();
  const merchantCode = (process.env.ESEWA_MERCHANT_CODE || "").trim();
  if (!secretKey || !merchantCode) {
    throw new AppError(500, "INTERNAL_ERROR", "eSewa verification keys are not configured.");
  }

  const decoded = JSON.parse(
    Buffer.from(params.encodedData, "base64").toString("utf-8"),
  ) as Record<string, unknown>;

  const signedFieldNames = String(decoded.signed_field_names || "");
  const receivedSig = String(decoded.signature || "");
  if (!signedFieldNames || !receivedSig) {
    return { ok: false, paymentId: params.paymentId ?? null, reason: "missing_signature" };
  }

  const message = signedFieldNames
    .split(",")
    .map((f) => `${f}=${decoded[f] ?? ""}`)
    .join(",");
  const expectedSig = crypto
    .createHmac("sha256", secretKey)
    .update(message)
    .digest("base64");

  const sigMatch =
    expectedSig.length === receivedSig.length &&
    crypto.timingSafeEqual(Buffer.from(expectedSig), Buffer.from(receivedSig));
  if (!sigMatch) {
    return { ok: false, paymentId: params.paymentId ?? null, reason: "invalid_signature" };
  }

  const txnUuid = String(decoded.transaction_uuid || "");
  const payment =
    (params.paymentId
      ? await prisma.payment.findUnique({ where: { id: params.paymentId } })
      : null) ||
    (txnUuid ? await prisma.payment.findUnique({ where: { providerTxnUuid: txnUuid } }) : null);

  if (!payment) {
    return { ok: false, paymentId: params.paymentId ?? null, reason: "payment_not_found" };
  }

  // Server-to-server Status Check API verification
  const statusBase =
    (process.env.ESEWA_STATUS_URL || "").trim() ||
    "https://rc.esewa.com.np/api/epay/transaction/status/";
  const statusUrl = `${statusBase}?product_code=${encodeURIComponent(merchantCode)}&total_amount=${payment.amountNpr}&transaction_uuid=${encodeURIComponent(payment.providerTxnUuid || txnUuid)}`;

  const statusRes = await fetch(statusUrl, { signal: AbortSignal.timeout(10_000) });
  const statusJson = (await statusRes.json().catch(() => null)) as {
    status?: string;
    ref_id?: string;
    total_amount?: number | string;
  } | null;

  if (!statusRes.ok || statusJson?.status !== "COMPLETE") {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED", gatewayPayload: { decoded, statusJson } as object },
    });
    return { ok: false, paymentId: payment.id, reason: "gateway_not_complete" };
  }

  await finalizePaymentCompleted(payment.id, {
    providerRefId: String(statusJson.ref_id || decoded.transaction_code || txnUuid),
    gatewayPayload: { decoded, statusJson },
  });

  return { ok: true, paymentId: payment.id };
}

/**
 * Verifies Khalti KPG-2 callback strictly via server-to-server `/epayment/lookup/`.
 */
export async function verifyKhaltiCallback(params: {
  pidx?: string | null;
  paymentId?: string | null;
}): Promise<{ ok: boolean; paymentId: string | null; reason?: string }> {
  const pidx = params.pidx?.trim();
  if (!pidx) {
    return { ok: false, paymentId: params.paymentId ?? null, reason: "missing_pidx" };
  }

  const khaltiSecret = (process.env.KHALTI_SECRET_KEY || "").trim();
  const khaltiBase =
    (process.env.KHALTI_API_BASE_URL || "").trim() ||
    "https://a.khalti.com/api/v2";

  if (!khaltiSecret) {
    throw new AppError(500, "INTERNAL_ERROR", "Khalti verification key is not configured.");
  }

  const payment =
    (params.paymentId
      ? await prisma.payment.findUnique({ where: { id: params.paymentId } })
      : null) ||
    (await prisma.payment.findFirst({ where: { providerRefId: pidx } }));

  if (!payment) {
    return { ok: false, paymentId: params.paymentId ?? null, reason: "payment_not_found" };
  }

  const res = await fetch(`${khaltiBase}/epayment/lookup/`, {
    method: "POST",
    headers: {
      Authorization: `Key ${khaltiSecret}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ pidx }),
    signal: AbortSignal.timeout(10_000),
  });

  const lookup = (await res.json().catch(() => null)) as {
    status?: string;
    total_amount?: number;
    transaction_id?: string;
  } | null;

  const expectedPaisa = payment.amountNpr * 100;
  if (!res.ok || lookup?.status !== "Completed" || Number(lookup?.total_amount) !== expectedPaisa) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED", gatewayPayload: (lookup ?? {}) as object },
    });
    return { ok: false, paymentId: payment.id, reason: "khalti_lookup_failed" };
  }

  await finalizePaymentCompleted(payment.id, {
    providerRefId: lookup.transaction_id || pidx,
    gatewayPayload: lookup,
  });

  return { ok: true, paymentId: payment.id };
}

export async function submitManualPaymentProof(
  auth: AuthContext,
  paymentId: string,
  input: ManualPaymentProofInput,
): Promise<PaymentDto> {
  const existing = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!existing) throw new AppError(404, "NOT_FOUND", "Payment not found.");
  if (existing.userId && existing.userId !== auth.authUserId && !auth.isAdmin) {
    throw new AppError(403, "FORBIDDEN", "Not allowed to update this payment.");
  }
  if (existing.status === "COMPLETED") {
    return serializePayment(existing);
  }

  const updated = await prisma.payment.update({
    where: { id: paymentId },
    data: {
      providerRefId: input.providerRefId,
      senderIdentifier: input.senderIdentifier,
      receiptUrl: input.receiptUrl ?? existing.receiptUrl,
      status: "PENDING_VERIFICATION",
    },
  });

  return serializePayment(updated);
}

export async function listMyPayments(auth: AuthContext): Promise<PaymentDto[]> {
  const rows = await prisma.payment.findMany({
    where: { userId: auth.authUserId },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return rows.map(serializePayment);
}

export async function getPaymentStatus(auth: AuthContext, paymentId: string): Promise<PaymentDto> {
  const row = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!row) throw new AppError(404, "NOT_FOUND", "Payment not found.");
  if (row.userId && row.userId !== auth.authUserId && !auth.isAdmin) {
    throw new AppError(403, "FORBIDDEN", "Not allowed to view this payment.");
  }
  return serializePayment(row);
}

export async function listAdminPayments(
  auth: AuthContext,
  params: { vertical?: PaymentVertical; status?: PaymentStatus; page?: number; limit?: number },
) {
  assertCapability(auth, "admin");
  const page = params.page ?? 1;
  const limit = params.limit ?? 30;
  const skip = (page - 1) * limit;

  const where = {
    ...(params.vertical ? { vertical: params.vertical } : {}),
    ...(params.status ? { status: params.status } : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.payment.count({ where }),
  ]);

  return {
    items: rows.map(serializePayment),
    total,
    page,
    limit,
    hasMore: skip + rows.length < total,
  };
}

export async function adminApproveOrRejectPayment(
  adminAuth: AuthContext,
  paymentId: string,
  approve: boolean,
  adminNote?: string,
): Promise<PaymentDto> {
  assertCapability(adminAuth, "admin");

  if (approve) {
    return finalizePaymentCompleted(paymentId, {
      verifiedByUserId: adminAuth.authUserId,
      adminNote: adminNote || "Approved by Admin",
    });
  }

  const updated = await prisma.payment.update({
    where: { id: paymentId },
    data: {
      status: "FAILED",
      verifiedByUserId: adminAuth.authUserId,
      adminNote: adminNote || "Rejected by Admin",
      verifiedAt: new Date(),
    },
  });

  await prisma.auditLog.create({
    data: {
      actorUserId: adminAuth.authUserId,
      action: "PAYMENT_REJECTED",
      entityType: "payment",
      entityId: updated.id,
      metadata: { adminNote },
    },
  });

  return serializePayment(updated);
}
