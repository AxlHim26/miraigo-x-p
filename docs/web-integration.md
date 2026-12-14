# MiraiGo Expo Web

Expo Router serves the browser and native apps from this project. Browser
route variants use the MiraiGo FE layout. Features that share data with
mobile use the same Expo services and Spring Boot endpoints.

| Area | Web implementation |
| --- | --- |
| Landing and authentication | FE landing, login, registration and email verification. Protected URLs preserve the destination through login. |
| Desktop and mobile browsers | FE sidebar and responsive drawer. Light, dark and system preferences apply to both DOM and shared learning screens. |
| Courses and grammar | FE course tree and lesson screens with video, PDF and resume position. Grammar uses the shared catalog. |
| Vocabulary | Personal and community sets, word editing, copying, flashcards and the existing spaced repetition route. Dictionary lookup uses the Expo server route `/api/dictionary`. |
| Kanji | Roadmap, level grids, lookup by glyph, reading or meaning, map, review and handwriting. Map and recognition use Spring Boot. |
| Practice | Listening, reading, speaking, AI Chat and study plan. Browser pronunciation, shadowing and transcription use the voice service. |
| JLPT | Levels, placement, mock exams, attempt history, results and community exam import. |

## Run locally

1. Start the Spring Boot backend and add `http://localhost:3001` to its
   CORS allowlist. Set `EXPO_PUBLIC_WEB_API_BASE_URL=http://localhost:8080`
   in the Expo environment.
2. To send verification links to the Expo web app, set the backend's
   `NEXT_PUBLIC_APP_URL` or `EMAIL_VERIFICATION_WEB_BASE_URL` to
   `http://localhost:3001`.
3. Run `npm run web` and open `http://localhost:3001`. This command uses
   client rendering to keep Metro responsive during development. The
   production export uses Expo Router server rendering.
4. Set `EXPO_PUBLIC_VOICE_API_URL` for speech recognition and transcription.
   Allow the Expo origin on that service. Browser recording requires HTTPS
   or localhost.

Run `npm run typecheck`, `npm run lint` and `npm run web:build` before
publishing. The web export includes server routes. Use an Expo Router
server deployment to serve the pages and dictionary endpoint.
