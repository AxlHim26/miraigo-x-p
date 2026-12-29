# MiraiGo Admin

MiraiGo Admin is the internal management console for operating MiraiGo content and users.

## Responsibilities

- User management for admin and learner accounts
- Content maintenance workflows for grammar, vocabulary, kanji, reading, and listening sections
- Operational control for published learning resources

## Tech Stack

- **Next.js 16**
- **TypeScript**
- **Material UI**
- **TanStack Query**
- **Tailwind CSS**

## Key Capabilities

- Route-driven course management screens
- CRUD dialogs for all hierarchy levels
- API-first architecture connected to MiraiGo Backend

## Project Structure

```text
src/
  app/                      # Route entries (courses, users, login, ...)
  components/modules/       # Feature modules for admin screens
  components/common/        # Shared admin dialogs and controls
  lib/                      # API client, query keys, shared types
```

## Integration Note

MiraiGo Admin depends on `nihongo-master-be` for authentication, course APIs, and user APIs.  
No backend service is hosted inside this repository.

## Learning data

Run npm run dev to serve the console on http://localhost:3002. The server gateway uses API_BASE_URL, defaulting to https://api.tranphanminhtien.id.vn, and validates the ADMIN role through the backend. Tokens are kept in HTTP-only cookies.

The /learning workspace shows aggregate learner activity, manages shared resource records, and lists JLPT review states. It uses existing backend tables. The reading, listening, grammar, vocabulary and Kanji routes also link to the corresponding course content. Packaged X-P catalogs continue to be sourced from the application until their screens switch to the resource API.
