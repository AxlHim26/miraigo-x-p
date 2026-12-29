import { env, getServiceOrigin } from '@/core/config/env';

/** Speech service origin: the AI platform when configured, otherwise the legacy voice service. */
export function getVoiceOrigin() {
  if (env.demoMode) return env.apiBaseUrl;
  return getServiceOrigin(env.aiBaseUrl) ?? getServiceOrigin(env.voiceBaseUrl);
}

/**
 * Origin of the self-trained language identifier (ECAPA-TDNN, the legacy voice service). It runs next to
 * the AI platform, never instead of it: it only labels which language the learner spoke.
 */
export function getLanguageIdOrigin() {
  if (env.demoMode) return null;
  return getServiceOrigin(env.voiceBaseUrl);
}
