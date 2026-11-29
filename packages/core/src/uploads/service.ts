import crypto from "node:crypto";
import { AppError } from "../errors";
import { getSupabaseAdmin, getSupabaseUrl } from "../auth/supabase";
import type { AuthContext } from "../auth/identity";

const DEFAULT_BUCKET = "job-sewa-uploads";

const ALLOWED_PURPOSES = new Set([
  "property-images",
  "property-photos",
  "maintenance-photos",
  "job-cvs",
  "payment-receipts",
  "avatars",
]);

const GUEST_ALLOWED_PURPOSES = new Set(["property-images", "property-photos"]);
const ALLOWED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "pdf"]);
const IMAGE_ONLY_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);

export async function createSignedUploadTarget(
  auth: AuthContext | null,
  params: { purpose: string; fileName: string; contentType?: string },
) {
  if (!ALLOWED_PURPOSES.has(params.purpose)) {
    throw new AppError(400, "BAD_REQUEST", "Invalid upload purpose.");
  }

  if (!auth && !GUEST_ALLOWED_PURPOSES.has(params.purpose)) {
    throw new AppError(401, "UNAUTHORIZED", "Please sign in to upload this file.");
  }

  const normalizedPurpose =
    params.purpose === "property-photos" ? "property-images" : params.purpose;
  const rawExt = (params.fileName.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const allowedSet = auth ? ALLOWED_EXTENSIONS : IMAGE_ONLY_EXTENSIONS;
  const ext = allowedSet.has(rawExt) ? rawExt : "jpg";
  const ownerFolder = auth ? auth.authUserId : "guest";
  const objectPath = `${normalizedPurpose}/${ownerFolder}/${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${ext}`;

  const supabaseAdmin = getSupabaseAdmin();
  const { data, error } = await supabaseAdmin.storage
    .from(DEFAULT_BUCKET)
    .createSignedUploadUrl(objectPath);

  if (error || !data) {
    throw new AppError(500, "INTERNAL_ERROR", error?.message || "Failed to generate signed upload URL.");
  }

  const publicUrl = `${getSupabaseUrl()}/storage/v1/object/public/${DEFAULT_BUCKET}/${objectPath}`;
  return {
    bucket: DEFAULT_BUCKET,
    objectPath,
    signedUrl: data.signedUrl,
    token: data.token,
    publicUrl,
  };
}
