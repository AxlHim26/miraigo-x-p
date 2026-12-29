# Backend API (miraigo-be) [V — đọc source; /authenticate + /actuator đã chạy thật]

Base `/api/v1`. Mọi response: `{status, message, errorCode?, data?, errors?, path, timestamp}` (null bị bỏ). Lỗi cùng envelope (`errorCode` vd `AUTH_TOKEN_INVALID`). Phân trang: Spring `Page<T>` trong `data`. Swagger: `/swagger-ui.html`, `/v3/api-docs` [H chưa mở thử].

## Auth (public) — `/auth`
- `POST /register` `{username 3-50, email, password ≥6}` → 201 `{email, expiresInMinutes}`; tài khoản chưa xác thực.
- `POST /authenticate` `{username, password}` → `{token}` + cookie refresh. **Lỗi nếu email chưa xác thực.** Route `/login` KHÔNG tồn tại (trả 500).
- `POST /refresh` (không body, cần cookie) → `{token}` + cookie mới (xoay vòng, token cũ bị thu hồi).
- `POST /logout` (Bearer + cookie) → thu hồi cả hai, xoá cookie.
- `POST /verification/confirm` `{token}` → `{token}` + cookie. `POST /verification/resend` `{email}`.
- Link xác thực trỏ web `NEXT_PUBLIC_APP_URL/verify-email`; mobile cần deep link sau.
- Access 24h, refresh 7d. Cookie dev: Secure=false, SameSite=Lax; prod: Secure, None.

## Mã lỗi xác thực [V]
Thiếu/hỏng/hết hạn token → **401** `errorCode 1003` (sau D-005; trước đó là 403 rỗng). 403 = đã đăng nhập nhưng thiếu quyền.

## Mobile (sau T2) [V]
Gửi `X-Client-Type: mobile` → `data.refreshToken` có trong `/authenticate`, `/refresh`, `/verification/confirm` (web không có trường này). `/refresh` và `/logout` đọc cookie trước, rồi header `X-Refresh-Token`. Token xoay vòng; dùng lại token cũ → 401 `errorCode 1003`.

## Cần JWT (Bearer)
- `GET /users/me` → `{id, username, email, role}`.
- Courses: `GET /courses?tree=true`, `GET /courses/{id}`; `GET /chapters`, `GET /sections?type=`, `GET /lessons`. Ghi (POST/PUT/DELETE) cần ADMIN.
  - `CourseDTO{id,thumbnailUrl,name,description,createdAt,updatedAt,chapters[]}` → `CourseChapterDTO{id,courseId,title,description,chapterOrder,sections[]}` → `CourseSectionDTO{id,chapterId,type,title,sectionOrder,lessons[]}` → `CourseLessonDTO{id,sectionId,title,videoUrl,pdfUrl,lessonOrder}`.
- Vocab `/vocab`: `GET /courses?page&size` (≤100), `/courses/{id}`, `GET /review?limit`, `POST /review {vocabId, rating 0..3}`, `GET /stats`.
- JLPT `/jlpt`: `/exams`, `/exams/{id}`, `POST /exams/{id}/attempts`, `/attempts/{id}` (+`/sections/{sid}/start|submit`, `PATCH /answers`, `POST /submit`, `GET /result`), `/attempts/history`, `/practice`, `POST /placement`.
- `GET /dashboard/latest`; game: `POST /game/start {courseId}`, `POST /game/answer`.
- Grammar (public GET): `/grammar-books`, `/chapters/{id}`.
- Admin `/admin/**` cần ADMIN.

## Hành vi đã quan sát khi làm Courses [V]
- Tạo chapter tự sinh 5 section mặc định (GRAMMAR/VOCABULARY/KANJI/READING/LISTENING, tiêu đề tiếng Việt, rỗng). App ẩn section không có lesson.
- Trường có thể null: `thumbnailUrl`, `description`, `videoUrl`, `pdfUrl` → schema zod dùng `nullish`. `createdAt` không kèm múi giờ (app không dùng).
- DB dev ban đầu RỖNG. Đã seed 2 course mẫu (JLPT N5 Foundations: 2 chapter/4 lesson; Everyday Conversation: rỗng) bằng POST admin: `/courses`, `/courses/{id}/chapters`, `/chapters/{id}/sections {type}`, `/sections/{id}/lessons`. Volume `miraigo_dev_pg` mất thì phải seed lại.

## Vocabulary [V]
- `GET /vocab/review` từng trả 500 (`LazyInitializationException`) khi có từ đến hạn; đã sửa ở BE bằng `@Transactional(readOnly = true)` (commit `3852791`, chưa push).
- DB dev seed bằng SQL (API không có endpoint tạo vocab course; import xlsx cần course có sẵn + cột Term/Reading/Meaning/Example/Level): 1 course "N5 Essential Verbs & Nouns" (12 từ N5). Từ mới chỉ vào hàng ôn sau lần review đầu tiên; sau review "Good" từ chưa đến hạn ngay (đặt `user_learning_progress.next_review_at` về quá khứ để thử luồng ôn tập).
- Bảng: `vocab_courses(title, level, type SYSTEM|COMMUNITY, total_words, created_at)`, `vocab_entries(course_id, term, reading, meaning, example, level, random_key NOT NULL, created_at)`.

## Lưu ý bảo mật (ngoài phạm vi, ghi nhận)
`GET /chapters/**` public ngoài ý muốn; `POST /jlpt/community-exams/import` thiếu ADMIN.

## Code đáng nhớ (BE, `src/main/java/com/example/japanweb/`)
`controller/AuthController.java` (withRefreshCookie, extractBearerToken), `security/RefreshTokenCookieService.java` (extractRefreshToken), `service/AuthenticationService` (IssuedTokens(accessToken, refreshToken)), `dto/response/auth/AuthResponse.java` (chỉ `token`), `security/SecurityConfig.java`.
