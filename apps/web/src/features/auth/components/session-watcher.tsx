import { useQueryClient } from '@tanstack/react-query';
import { router, usePathname } from 'expo-router';
import { useEffect } from 'react';

import { onSessionExpired } from '@/integrations/auth/session-events';

/** Returns the learner to the sign-in screen when the session ends while the app is in use. */
export function SessionWatcher() {
  const queryClient = useQueryClient();
  const pathname = usePathname();

  useEffect(() => onSessionExpired(() => {
    // Several requests can fail together; the first one already moved the learner.
    if (pathname === '/login') return;
    queryClient.clear();
    router.replace({ pathname: '/login', params: { expired: '1' } });
  }), [pathname, queryClient]);

  return null;
}
