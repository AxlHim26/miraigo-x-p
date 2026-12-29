# Integration Roadmap (AI platform ↔ apps)

| Step | What | Who/where | Done when |
|---|---|---|---|
| I-1 | Run platform locally next to backend (`:8090`) | dev | `/health/ready` ok — DONE 2026-11-14 |
| I-2 | Valid-token check against real backend | user runs `curl -H "Authorization: Bearer $TOKEN" localhost:8090/api/v1/models` | 200 with model list — **DONE 2026-11-25** (real admin token → 200 + models; no token / malformed → 401 `AI_AUTH_REQUIRED`; bad signature → 401 `AI_AUTH_INVALID`) |
| I-3 | Copy `examples/expo/ai-client.ts` into app, add `EXPO_PUBLIC_AI_BASE_URL` | APP (needs approval: changes app) | typecheck clean — **DONE 2026-11-25** (user approved) on app branch `feat/ai-platform-integration`, commits `ffa154f` + `d32c7af`, worktree `../miraigo-x-p-main`; not pushed, not merged to `main` |
| I-4 | First screen: pronunciation practice on grammar examples (`sentenceJp` + `audioUrl` already in BE) | APP | record → score → per-word issues on emulator — **IN PROGRESS**: wired into the app's existing *Luyện phát âm / Shadowing* screens (sentences from `pronunciation-data`, not the BE grammar examples); HTTP contract verified live (18 checks), on-device voice recording NOT yet verified |
| I-5 | Furigana/reading toggle using `/language/analyze` on lesson/grammar text | APP | |
| I-6 | Deploy: compose service next to backend on EC2, reverse proxy `/ai/` with WebSocket upgrade | ops | prod `/health/ready` |
| I-7 | Persist pronunciation results for personalisation (BE table or AI DB) | decision | D-entry recorded |
| I-8 | LLM features (grammar correction, explanations) | platform | eval set + API key |

Rules: the app is not changed without approval (I-3/I-4); the backend is a shared repo that deploys on
push — no BE change is needed for I-1..I-6.

## Integration notes (2026-11-25)
- App side: `src/integrations/ai/ai-client.ts` (platform example + `AbortSignal`, `getAiClient()`), `features/practice/services/{voice-service.native,voice-errors,pronunciation-feedback,voice-origin}.ts`, `voice-practice-screen.native.tsx`. With `EXPO_PUBLIC_AI_BASE_URL` unset the legacy voice service (`/predict`, `/predict-stream` on :8000) is used unchanged; demo mode never calls the platform.
- Token refresh: `getAiClient()` refreshes by calling `GET /api/v1/users/me` through the app's `api` client (shared single-flight 401 → refresh) and re-reading `authStorage`.
- Behaviour changes vs the legacy service: no progress events for file transcription (the platform is synchronous), limits 120 s / 30 s (pronunciation) / 25 MB, no `confidence` field. Messages for `AI_AUDIO_TOO_LONG|EMPTY|INVALID|FILE_TOO_LARGE|AUTH_*` are shown in Vietnamese.
- Run locally: platform `.env` (copy of `.env.example`, `JAI_BACKEND_BASE_URL=http://127.0.0.1:8080`), start `~/.local/share/japanese-ai-platform/venv/bin/japanese-ai`; phone over USB: `adb reverse tcp:8090 tcp:8090`, Metro with `EXPO_PUBLIC_AI_BASE_URL=http://localhost:8090`. A phone cannot reach the PC's LAN IP on this network.
- Not done: AI Chat (platform has no LLM yet), I-5 furigana toggle, I-6 deploy, I-7 persistence, I-8 LLM.
- **Lesson (Expo SDK 58): native uploads need `expo/fetch` + `File`.** The platform example's `{ uri, name, type }` FormData part fails on device with `Unsupported FormDataPart implementation` (the request never leaves the phone, so the platform log stays silent). The app passes `fetch` from `expo/fetch` and an expo-file-system `File` (`createAiClient({ fetch })`, accessor in `integrations/ai/app-client.ts`). `examples/expo/ai-client.ts` and its header comment still describe the `{ uri }` form — worth updating (not done).
- **Lesson (dev loop): Metro with `CI=1` does not watch files.** After editing code restart Metro (find the pid with `ss -ltnp | grep 8081`), then reopen the app. Expo Router bundles each route lazily, so grepping the entry bundle for new code proves nothing. Node tests with `Blob` do not catch React Native FormData problems; only a device test does.
- Dev log: `voice-practice-screen.native.tsx` prints `[voice] request failed: <error>` via `console.warn` in `__DEV__` (visible in the Metro log).
