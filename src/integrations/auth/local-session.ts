import { env } from '@/core/config/env';
import { authStorage } from '@/integrations/auth/auth-storage';
import type { ApiEnvelope } from '@/shared/types/api';
import { ApiError } from '@/shared/utils/api-error';

let pendingSession: Promise<string> | null = null;

// Signing out stops the local automatic login, or the next request would sign the user straight back in.
// Web keeps this across reloads; native keeps it until the app restarts.
const PAUSE_KEY = 'miraigo.auto-login-paused';
let paused = (() => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(PAUSE_KEY) === '1';
  } catch {
    return false;
  }
})();

/** Whether a missing session is replaced by the local development account. */
export const autoLoginActive = () => env.autoLogin && !paused;

export function pauseAutoLogin() {
  paused = true;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(PAUSE_KEY, '1');
  } catch {
    // Storage may be unavailable (private mode); the in-memory flag still holds for this visit.
  }
}

export function createLocalSession(): Promise<string> {
  if (!autoLoginActive()) return Promise.reject(new Error('Local automatic login is disabled'));
  if (!pendingSession) {
    pendingSession = (async () => {
      const response = await fetch(`${env.apiBaseUrl.replace(/\/$/, '')}/api/v1/auth/local-session`, {
        method: 'POST',
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        throw new ApiError('Không mở được phiên thử nghiệm local.', response.status);
      }
      const payload = await response.json() as ApiEnvelope<{ token: string }>;
      if (!payload.data?.token) throw new Error('Missing local access token');
      await authStorage.setAccessToken(payload.data.token);
      return payload.data.token;
    })().finally(() => { pendingSession = null; });
  }
  return pendingSession;
}
