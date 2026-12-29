import { useCallback, useEffect, useRef, useState } from "react";

import type { TtsVoice } from "@/integrations/ai/ai-client";
import { getAiClient } from "@/integrations/ai/app-client";

export type ModelSpeechState = "idle" | "loading" | "playing";

/**
 * Reads a sentence aloud with the MiraiGo AI platform's VOICEVOX voices.
 *
 * `speak` resolves to `false` when the platform is not configured or the request fails, so the
 * caller can fall back to the browser's own speech synthesis. Generated audio is private, so it is
 * fetched with the access token and played from an object URL; each text is fetched only once.
 */
export function useModelSpeech(speed = 0.9) {
  const [state, setState] = useState<ModelSpeechState>("idle");
  // VOICEVOX asks for the character to be credited wherever its voice is used.
  const [credit, setCredit] = useState<string | null>(null);
  const urls = useRef(new Map<string, string>());
  const voice = useRef<TtsVoice | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const controller = useRef<AbortController | null>(null);

  const stop = useCallback(() => {
    controller.current?.abort();
    controller.current = null;
    audio.current?.pause();
    audio.current = null;
    setState("idle");
  }, []);

  useEffect(() => {
    const cache = urls.current;
    return () => {
      controller.current?.abort();
      audio.current?.pause();
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, []);

  const speak = useCallback(
    async (text: string, speedOverride?: number) => {
      const pace = speedOverride ?? speed;
      stop();
      const request = new AbortController();
      controller.current = request;
      setState("loading");
      try {
        const client = await getAiClient();
        if (!client) {
          setState("idle");
          return false;
        }

        if (!voice.current) {
          const { voices } = await client.ttsVoices({ signal: request.signal });
          // A preset voice answers quickly; a cloned voice needs a GPU on the server.
          voice.current = voices.find((item) => item.kind === "preset" && item.favorite)
            ?? voices.find((item) => item.kind === "preset")
            ?? voices[0]
            ?? null;
        }
        const chosen = voice.current;
        if (!chosen) {
          setState("idle");
          return false;
        }
        setCredit(chosen.credit ?? null);

        const key = `${chosen.id}|${pace}|${text}`;
        let url = urls.current.get(key);
        if (!url) {
          const result = await client.ttsSynthesize({ text, voiceId: chosen.id, speed: pace }, { signal: request.signal });
          const source = await client.ttsAudioSource(result.audioPath);
          const response = await fetch(source.uri, { headers: source.headers, signal: request.signal });
          if (!response.ok) throw new Error("audio");
          url = URL.createObjectURL(await response.blob());
          urls.current.set(key, url);
        }

        const player = new Audio(url);
        audio.current = player;
        player.onended = () => setState("idle");
        player.onerror = () => setState("idle");
        await player.play();
        setState("playing");
        return true;
      } catch {
        if (!request.signal.aborted) setState("idle");
        return false;
      }
    },
    [speed, stop],
  );

  return { speak, stop, state, credit };
}
