# Spec: Đăng nhập + Courses (T3–T6) [P]

## Auth
- Màn `login`, `register` (`src/app/`), logic ở `src/features/auth/`.
- Login: `POST /auth/authenticate` kèm header `X-Client-Type: mobile` (sau T2) → lưu `token` + `refreshToken`.
- Register xong → báo "kiểm tra email để xác thực"; nút gửi lại (`/verification/resend`). Chưa xác thực thì login lỗi → hiện thông báo rõ. Deep link xác thực: làm sau.
- Lưu token: `integrations/auth/auth-storage.ts` (thêm refresh token). `shared/utils/storage.ts` cần fallback web (localStorage) vì SecureStore không hỗ trợ web.
- zustand `auth-store` (status: loading/signedOut/signedIn, user từ `GET /users/me`). Route guard ở `src/app/_layout.tsx`.
- 401 → `api-client` gọi `/auth/refresh` đúng 1 lần rồi retry; thất bại → signOut.

## api-client
Bóc `ApiEnvelope.data`; validate zod theo từng feature; timeout; giữ `ApiError(message,status,errorCode)`.

## Courses
- `GET /courses?tree=true` → hook `useCourses()` (`features/courses/hooks`), schema zod theo DTO trong `backend-api.md`.
- Home: thay thẻ "Courses" tĩnh (`features/home/components/home-dashboard.tsx`) bằng danh sách thật; màn chi tiết course (chapters → sections → lessons, hiển thị `videoUrl`/`pdfUrl`).

## Kiểm thử (xong khi)
typecheck+lint sạch; trên emulator: login admin dev, Home có course thật, đóng/mở app vẫn đăng nhập, token hết hạn tự refresh.
