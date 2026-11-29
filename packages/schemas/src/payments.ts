import { z } from "zod";
import { PaginationQuerySchema } from "./common";

export const PAYMENT_VERTICALS = ["REAL_ESTATE", "JOBSEWA", "MAINTENANCE"] as const;
export type PaymentVertical = (typeof PAYMENT_VERTICALS)[number];

export const PAYMENT_PURPOSES = [
  "ROOM_SHOWING_FEE",
  "JOB_TRAINING_FEE",
  "JOB_DIRECT_UNLOCK",
  "MAINTENANCE_INSPECTION_FEE",
  "MAINTENANCE_FINAL_PAYMENT",
] as const;
export type PaymentPurpose = (typeof PAYMENT_PURPOSES)[number];

export const PAYMENT_PROVIDERS = [
  "ESEWA",
  "KHALTI",
  "MANUAL_QR_ESEWA",
  "MANUAL_QR_BANK",
  "CASH_AT_OFFICE",
] as const;
export type PaymentProvider = (typeof PAYMENT_PROVIDERS)[number];

export const PAYMENT_STATUSES = [
  "INITIATED",
  "PENDING_VERIFICATION",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
  "REFUNDED",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const initiatePaymentSchema = z.object({
  vertical: z.enum(PAYMENT_VERTICALS),
  purpose: z.enum(PAYMENT_PURPOSES),
  referenceType: z.enum([
    "property_request",
    "agency_candidate_track",
    "job_vacancy_unlock",
    "service_booking",
  ]),
  referenceId: z.string().trim().min(1).max(120),
  provider: z.enum(PAYMENT_PROVIDERS),
  amountNpr: z.coerce.number().int().min(10).max(1000000).optional(),
  returnUrl: z.string().url().optional(),
  idempotencyKey: z.string().trim().min(6).max(160).optional(),
});
export type InitiatePaymentInput = z.infer<typeof initiatePaymentSchema>;

export const manualPaymentProofSchema = z.object({
  providerRefId: z.string().trim().min(2, "Transaction reference / remarks required").max(120),
  senderIdentifier: z.string().trim().min(2, "Sender phone or account name required").max(120),
  receiptUrl: z.string().url().nullable().optional(),
});
export type ManualPaymentProofInput = z.infer<typeof manualPaymentProofSchema>;

export const adminPaymentDecisionSchema = z.object({
  adminNote: z.string().trim().max(500).optional(),
});

export const adminPaymentsQuerySchema = PaginationQuerySchema.extend({
  vertical: z.enum(PAYMENT_VERTICALS).optional(),
  status: z.enum(PAYMENT_STATUSES).optional(),
});

export interface PaymentDto {
  id: string;
  vertical: PaymentVertical;
  purpose: PaymentPurpose;
  referenceType: string;
  referenceId: string;
  provider: PaymentProvider;
  amountNpr: number;
  currency: string;
  status: PaymentStatus;
  providerTxnUuid: string | null;
  providerRefId: string | null;
  receiptUrl: string | null;
  senderIdentifier: string | null;
  adminNote: string | null;
  verifiedAt: string | null;
  createdAt: string;
}

export interface PaymentInitiateResponseDto {
  payment: PaymentDto;
  checkoutType: "ESEWA_FORM_BRIDGE" | "KHALTI_REDIRECT" | "MANUAL_QR" | "CASH_CONFIRMED";
  checkoutUrl?: string;
  esewa?: {
    epayUrl: string;
    fields: Record<string, string>;
  };
  manualInstructions?: {
    amountNpr: number;
    esewaId: string;
    esewaName: string;
    esewaQrUrl: string;
    bankName: string;
    bankAccountNumber: string;
    bankAccountName: string;
    bankQrUrl: string;
  };
}
