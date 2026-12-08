import { router, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';

import { env } from '@/core/config/env';
import { getCurrentUser } from '@/features/auth/services/auth-service';
import { authStorage } from '@/integrations/auth/auth-storage';

const CHECK_TIMEOUT_MS = 8_000;

/**
 * Skips the sign-in form when a stored session is still usable. Returns true while that is being decided.
 * An unreachable server keeps the learner signed in; only a session the server rejects is dropped, which
 * the API client does by clearing the token.
 */
export function useRestoreSession() {
  const [checking, setChecking] = useState(!env.demoMode);
  const navigation = useNavigation();

  useEffect(() => {
    if (env.demoMode) return;
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);

    (async () => {
      try {
        if (!(await authStorage.getAccessToken())) return;
        await getCurrentUser(controller.signal).catch(() => undefined);
        // The form also stays mounted beneath a screen opened by a link, which must not be replaced.
        if (active && (await authStorage.getAccessToken()) && navigation.isFocused()) router.replace('/');
      } catch {
        // Secure storage is unavailable: fall back to the sign-in form.
      } finally {
        clearTimeout(timeout);
        if (active) setChecking(false);
      }
    })();

    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [navigation]);

  return checking;
}
