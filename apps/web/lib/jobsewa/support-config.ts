export const JOBSEWA_OFFICE = {
  name: "Job Sewa",
  address: "In front of Napi Karyalaya, Kalanki, Kathmandu",
  mapUrl: "https://maps.app.goo.gl/JYHpqdKowzwXacC38",
  mapLatLng: "27.690654,85.282270",
  mapNavigateUrl:
    "https://www.google.com/maps/dir/?api=1&destination=27.690654,85.282270&travelmode=driving&dir_action=navigate",
  primaryPhone: "+9779851331644",
  primaryWaDigits: "9779851331644",
  partnerPhone: "+9779823144917",
  partnerWaDigits: "9779823144917",
  email: "jobsewa1@gmail.com",
} as const;

export const DEFAULT_ADMIN_PHONE_DIGITS = ["9851331644", "9823144917"] as const;

/**
 * Normalizes a phone string to its trailing 10 digits when applicable
 * (e.g. "+9779851331644" -> "9851331644") so format variations match cleanly.
 */
export function normalizeNepalPhoneDigits(raw?: string | null): string {
  const digits = (raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("977") && digits.length >= 13) {
    return digits.slice(3, 13);
  }
  return digits.length > 10 ? digits.slice(-10) : digits;
}

/**
 * Formats a phone number into clean digits for https://wa.me/<digits>.
 */
export function toWhatsAppDigits(raw?: string | null): string {
  const digits = (raw || "").replace(/\D/g, "");
  if (!digits) return JOBSEWA_OFFICE.primaryWaDigits;
  if (digits.startsWith("977")) return digits;
  if (digits.length === 10 && digits.startsWith("9")) {
    return `977${digits}`;
  }
  return digits;
}

export function buildWhatsAppHref(targetDigits: string, text: string): string {
  return `https://wa.me/${targetDigits}?text=${encodeURIComponent(text)}`;
}

export function isDefaultAdminPhone(phone?: string | null): boolean {
  const normalized = normalizeNepalPhoneDigits(phone);
  return (
    Boolean(normalized) &&
    DEFAULT_ADMIN_PHONE_DIGITS.includes(
      normalized as (typeof DEFAULT_ADMIN_PHONE_DIGITS)[number]
    )
  );
}

/**
 * Automated 1st welcome message shown once when opening/starting support chat.
 * Intentionally omits office hours per business configuration.
 */
export function buildSupportWelcomeMessage(visitorName?: string | null): string {
  const greeting = visitorName?.trim()
    ? `Namaste ${visitorName.trim()}!`
    : "Namaste!";

  return [
    `${greeting} Welcome to Job Sewa Support.`,
    `Office Location: ${JOBSEWA_OFFICE.address}`,
    `Google Maps: ${JOBSEWA_OFFICE.mapUrl}`,
    `Call / WhatsApp: ${JOBSEWA_OFFICE.primaryPhone} or ${JOBSEWA_OFFICE.partnerPhone}`,
    "",
    "Send your message here for our team to reply, or tap WhatsApp above to chat with us directly.",
  ].join("\n");
}
