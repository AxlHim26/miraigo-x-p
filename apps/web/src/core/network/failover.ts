import { env, getServiceOrigin } from '@/core/config/env';

/**
 * Cable first, internet second. In development the phone reaches the services on the laptop through
 * `adb reverse` (localhost over USB). When the cable is pulled that address refuses connections, so the
 * request is repeated on the public HTTPS address of the same service (Cloudflare Tunnel) and the app
 * keeps using it for a while before trying the cable again.
 *
 * Only the network address changes. `env.apiBaseUrl` stays the same, because it also names where the
 * progress stored on the device belongs.
 */
const RETRY_PRIMARY_AFTER_MS = 15_000;

type Route = { primary: string; fallback: string; downUntil: number };
const routes: Route[] = [];

const register = (primaryBase: string, fallbackBase: string) => {
  const primary = primaryBase ? getServiceOrigin(primaryBase) : null;
  const fallback = fallbackBase ? getServiceOrigin(fallbackBase) : null;
  if (primary && fallback && primary !== fallback) routes.push({ primary, fallback, downUntil: 0 });
};

if (!env.demoMode) {
  register(env.apiBaseUrl, env.apiFallbackUrl);
  register(env.aiBaseUrl, env.aiFallbackUrl);
  register(env.voiceBaseUrl, env.voiceFallbackUrl);
}

const routeOf = (url: string) => {
  try {
    const origin = new URL(url).origin;
    return routes.find((route) => route.primary === origin) ?? null;
  } catch {
    return null;
  }
};

const onFallback = (route: Route, url: string) => route.fallback + url.slice(route.primary.length);

/** The address to use right now, for things that cannot retry (audio sources, links). */
export const reachableUrl = (url: string) => {
  const route = routeOf(url);
  return route && Date.now() < route.downUntil ? onFallback(route, url) : url;
};

export async function failoverFetch(
  url: string,
  init: RequestInit | undefined,
  fetchImpl: typeof fetch = fetch,
): Promise<Response> {
  const route = routeOf(url);
  if (!route) return fetchImpl(url, init);
  if (Date.now() < route.downUntil) return fetchImpl(onFallback(route, url), init);
  try {
    return await fetchImpl(url, init);
  } catch (error) {
    // A cancelled or timed-out request is not a sign that the cable is gone.
    if (init?.signal?.aborted) throw error;
    route.downUntil = Date.now() + RETRY_PRIMARY_AFTER_MS;
    return fetchImpl(onFallback(route, url), init);
  }
}
