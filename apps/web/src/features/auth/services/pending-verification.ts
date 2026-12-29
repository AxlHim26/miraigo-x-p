import { storage } from '@/shared/utils/storage';

const KEY = 'miraigo.pending-email-verification';

export type PendingVerification = { email: string; expires?: string };

/** Remember which account is waiting for email verification, so the screen survives leaving the app. */
export async function savePendingVerification(value: PendingVerification) {
  await storage.set(KEY, JSON.stringify(value));
}

export async function readPendingVerification(): Promise<PendingVerification | null> {
  try {
    const raw = await storage.get(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingVerification;
    return typeof parsed.email === 'string' && parsed.email ? parsed : null;
  } catch {
    return null;
  }
}

export async function clearPendingVerification() {
  try {
    await storage.remove(KEY);
  } catch {
    // nothing stored
  }
}
