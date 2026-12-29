# Architecture (trạng thái thực tế) [V]

## App `src/`
```
app/            _layout.tsx (providers + hydrate auth + Stack.Protected), login.tsx, course/[id].tsx, vocabulary/{index,[id],study}.tsx, (tabs)/{_layout(AppTabs), index, explore}.tsx
features/
  vocabulary/{api/vocab-api.ts (zod), hooks/use-vocab.ts, utils/study-session.ts (reducer thuần + test), components/{vocabulary-home,vocab-course-detail,flashcard-session,study-screen}.tsx}
  courses/{api/courses-api.ts (zod, nullish), hooks/use-courses.ts (useCourses, useCourse đọc chung cache), components/{course-list,course-detail}.tsx, utils/course-stats.ts}
  auth/{api/auth-api.ts, store/auth-store.ts (zustand), components/login-screen.tsx}
  home/components/home-dashboard.tsx   progress tĩnh 0/30; mục Courses thật (CourseList); 3 thẻ tĩnh không onPress
  explore/ (explore-hub, data/explore-items.ts, types)   UI tĩnh, 6 item hardcode
core/
  config/env.ts        EXPO_PUBLIC_API_BASE_URL (mặc định http://localhost:8080), EXPO_PUBLIC_APP_ENV
  query/query-client.ts  staleTime 30s, gcTime 5m, query retry 1, mutation retry 0
  providers/app-providers.tsx  QueryClientProvider dùng singleton `queryClient` (clear khi sign-out)
integrations/
  api/api-client.ts    bóc envelope, zod schema, timeout, 401→refresh single-flight, setUnauthorizedHandler
  auth/auth-storage.ts access + refresh token (SecureStore; web: localStorage)
shared/ types/api.ts, utils/api-error.ts, utils/storage.ts (SecureStore; web fallback localStorage)
components/ primary-button.tsx, app-tabs(.web).tsx (NativeTabs Home/Explore), themed-*, animated-icon*
```
Template thừa (không ai import): `web-badge.tsx`, `hint-row.tsx`, `ui/collapsible.tsx`. (`external-link.tsx` được `app-tabs.web.tsx` dùng, giữ lại.)

## Auth flow [V]
Khởi động: `hydrate()` đọc token → `/users/me` → signedIn/signedOut (lỗi mạng/5xx KHÔNG đăng xuất). Splash giữ đến khi biết phiên. 401 không cứu được → handler ở module scope của auth-store: clear query cache + signedOut. Sign out: gọi `/auth/logout` (best effort) → clear storage + cache.

## Khoảng trống đã biết
- zod/zustand đã dùng cho auth; chưa có test runner (T7). Courses + Vocabulary đã nối API; JLPT/game/grammar chưa.

## Luồng dữ liệu đích [P]
UI → hook React Query (`features/*/hooks`) → `api-client` → backend `/api/v1/*`.
Auth state: zustand store + token ở SecureStore (web: fallback localStorage).

## Backend
Controller → Service → Repository (JPA). Envelope `ApiResponse<T>`. Chi tiết: `research/technical/backend-api.md`.
