import AsyncStorage from "@react-native-async-storage/async-storage";

export const FREE_ENQUIRY_HIDE_DAYS = 30;
const FREE_ENQUIRY_HIDE_MS = FREE_ENQUIRY_HIDE_DAYS * 24 * 60 * 60 * 1000;

type Listener = (appId: string, submittedAt: number) => void;
const listeners = new Set<Listener>();

function storageKey(appId: string): string {
  return `${appId}_free_enquiry_submitted_at_v1`;
}

export function isWithinEnquiryHideWindow(submittedAt: number | null): boolean {
  if (!submittedAt || !Number.isFinite(submittedAt)) return false;
  return Date.now() - submittedAt < FREE_ENQUIRY_HIDE_MS;
}

export async function getFreeEnquirySubmittedAt(appId: string): Promise<number | null> {
  try {
    const raw = await AsyncStorage.getItem(storageKey(appId));
    if (!raw) return null;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) return null;
    if (!isWithinEnquiryHideWindow(parsed)) {
      void AsyncStorage.removeItem(storageKey(appId)).catch(() => null);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function markFreeEnquirySubmitted(appId: string): Promise<number> {
  const now = Date.now();
  try {
    await AsyncStorage.setItem(storageKey(appId), String(now));
  } catch {
    // Ignore storage write errors so submission UX never fails
  }
  listeners.forEach((listener) => {
    try {
      listener(appId, now);
    } catch {
      // Ignore listener errors
    }
  });
  return now;
}

export function subscribeFreeEnquirySubmitted(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
