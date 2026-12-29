import { env } from '@/core/config/env';
import { api } from '@/integrations/api/api-client';
import type { ApiEnvelope } from '@/shared/types/api';
import { deviceStorage } from '@/shared/utils/device-storage';

type StateDocument = { name: string; value: unknown; updatedAt: string | null };

/**
 * Storage for one per-feature progress document, kept on the server (`/api/v1/me/state/{name}`)
 * so it follows the learner across web and app. Same string get/set shape as `deviceStorage`.
 *
 * - Demo mode stays on the device, like the rest of the demo data.
 * - The device copy is still written, so a server that is unreachable or not updated yet falls back to it.
 * - The first read uploads what this device kept before the server had the document.
 */
export function learnerStateStorage(name: string) {
  const path = `/api/v1/me/state/${name}`;
  return {
    get: async (localKey: string): Promise<string | null> => {
      const local = await deviceStorage.get(localKey);
      if (env.demoMode) return local;
      let response: ApiEnvelope<StateDocument>;
      try {
        response = await api.get<ApiEnvelope<StateDocument>>(path);
      } catch {
        return local;
      }
      if (response.data.value != null) {
        const remote = JSON.stringify(response.data.value);
        await deviceStorage.set(localKey, remote);
        return remote;
      }
      if (local) {
        try {
          await api.put(path, JSON.parse(local));
        } catch {
          // Keep the device copy; the next save tries the server again.
        }
      }
      return local;
    },
    set: async (localKey: string, value: string): Promise<void> => {
      await deviceStorage.set(localKey, value);
      if (env.demoMode) return;
      await api.put(path, JSON.parse(value));
    },
  };
}

/** Saved items (lesson.12.34, word.9701, jlpt.5, channel.UC…) of the signed-in learner. */
export const savedItemsApi = {
  list: async () => (await api.get<ApiEnvelope<string[]>>('/api/v1/me/saved-items')).data,
  set: (item: string, saved: boolean) => {
    const path = `/api/v1/me/saved-items/${encodeURIComponent(item)}`;
    return saved ? api.put<ApiEnvelope<null>>(path) : api.delete<ApiEnvelope<null>>(path);
  },
};

/** RFC 4122 version 4 id, for records the client names itself (study sessions). */
export function randomId() {
  const bytes = new Uint8Array(16);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else for (let index = 0; index < 16; index += 1) bytes[index] = Math.floor(Math.random() * 256);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
