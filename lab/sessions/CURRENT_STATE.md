# Current State (cập nhật: 2026-11-11, hoàn tác: 2026-11-14)

> ⚠ **2026-11-14: code đã được hoàn tác.** Theo yêu cầu của user, các commit chưa push ở cả app (10 commit) lẫn `../miraigo-be` (3 commit) bị reset về `origin/main`; chỉ giữ `lab/` và `japanese-ai-platform/`. Mọi mục "DONE/Đã xong" bên dưới (T1–T10, sửa BE) mô tả công việc **chỉ còn trên nhánh local `backup/pre-revert-20261114`** của mỗi repo (`git checkout backup/pre-revert-20261114` hoặc cherry-pick để lấy lại). Trên `main` hiện KHÔNG có login, courses, vocabulary, jest, assets Expo, đổi tên app. Bản sao `lab/` + `japanese-ai-platform/`: scratchpad `backup-lab-and-ai-platform-20261114.tgz` (phiên cũ).

## 2026-11-26: kho video và thẻ Tiến độ (mới nhất)
- Đã push (trước đợt này): app fork `feat/study-experience`, AI platform `feat/youtube-translation`, BE `fix/vocab-review-and-jlpt-answers`.
- Đợt này **chưa push**: app `feat/video-library`, AI platform `feat/video-library` (thêm `category`, `level`, `views`, `isShort`; 10 kênh trong `channels.yaml`; cấp độ kênh do mình ước lượng).
- Tab: Trang chủ, Video, Khóa học, Luyện tập, Từ vựng, Cá nhân. "Tiến độ" là thẻ ở trang chủ, chi tiết ở `/progress`. Đường dẫn video đổi `/practice/youtube` → `/videos`.
- Chỉ có 15 video mới nhất mỗi kênh (RSS). "Đang thịnh hành" = lượt xem/ngày trong số đó.
- [V] trên điện thoại: thư viện, khám phá, kênh, danh sách, link dán, tìm từ khoá, Shorts (phụ đề, vuốt, Học ngay), thẻ Tiến độ. CHƯA thử: lưu/chia sẻ Short, iOS.
- Shorts đổi sang dạng cuộn dọc kiểu YouTube (vuốt ngay trên video chạy [V], theo dõi/lưu/ẩn phụ đề [V]). Không phủ gì lên trình phát.
- ⚠ Lỗi BE có sẵn [V]: token hết hạn (24h) → `JwtAuthenticationFilter` ném lỗi, không trả 401 → app không tự refresh, mọi tính năng lỗi tới khi đăng nhập lại. Bản sửa cũ nằm ở `backup/pre-revert-20261114` (a3642b5), chưa áp dụng.

## 2026-11-26: khóa học đóng gói trong app
- App `../miraigo-x-p-main`, nhánh `feat/course-tracks` (trên `feat/vocabulary-tab`). Chưa push.
- Quyết định của user: nội dung bài **đóng gói trong app** (không sửa BE), làm toàn bộ luồng với 1 khóa mẫu N5 (3 bài × từ vựng/ngữ pháp/kiểm tra) do mình soạn, chưa được người biết tiếng Nhật duyệt.
- Code `src/features/tracks/` (nội dung `data/n5-starter.ts`; thêm khóa vào `data/catalog.ts`). Tiến độ lưu file trên máy. Khóa video của BE nằm ở mục "Video" trong tab Khóa học.
- [V] trên điện thoại: danh sách, lộ trình, khóa bài, bài từ vựng/ngữ pháp, chọn nghĩa, gõ từ, điền câu, kiểm tra 9/10 → mở Bài 2, lịch sử. Bàn phím Telex làm hỏng romaji → ô trả lời mặc định chữ Latin (`visible-password`).
- CHƯA thử: ghi âm chấm phát âm ở màn này, chính tả trả lời đúng/sai trong dạng nghe, iOS.

## 2026-11-26: tab Từ vựng
- App `../miraigo-x-p-main`, nhánh `feat/vocabulary-tab` (trên `feat/watch-progress`). Chưa push.
- Tab thứ 6 "Từ vựng" (route chuyển sang nhóm `(vocabulary)`), trang Flashcards theo mẫu Corodomo, màn học bộ từ `/vocabulary/deck/[id]`, công cụ `/vocabulary/tools` (thêm/tạo/nhập/xuất CSV).
- "Đã thuộc": từ khoá học = có lần ôn thành công (SRS backend); từ trong bộ tự tạo = đánh dấu lưu trên máy.
- [V] trên điện thoại: tab, trang tổng, lật/phân trang/xáo/đánh dấu, tạo bộ, thêm từ, nhập danh sách dán tay, bài tập, huỷ hộp chọn thư mục khi xuất, xoá bộ.
- CHƯA thử: chọn file CSV, lưu file CSV thật, bộ cộng đồng (chưa có dữ liệu), iOS (6 tab sẽ gom vào "More").
- BE giữ thứ tự từ trong bộ theo ID ngẫu nhiên (`findByIdSetIdOrderByIdWordIdAsc`), nên thứ tự nhập không được giữ.

## 2026-11-26: shadowing mới và tiến độ xem
- App `../miraigo-x-p-main`: nhánh `feat/shadowing-layout` (bố cục mới theo mẫu Corodomo) → `feat/watch-progress` (mục "Xem gần đây", hộp thoại "Tiếp tục xem?"). Chưa push. Đã push trước đó: fork `JunCodera1/miraigo-x-p` nhánh `feat/ai-youtube-shadowing`; BE `fix/vocab-review-and-jlpt-answers`.
- AI platform: nhánh `feat/youtube-translation` (phụ đề Việt do kênh làm). Chưa push.
- Tiến độ xem chỉ lưu trên máy (file JSON theo tài khoản), không đồng bộ backend.
- [V] trên điện thoại: lưu qua lần đóng app, tiếp tục đúng chỗ, xem lại từ đầu, đóng hộp thoại, 2 video xếp mới nhất trước.
- Lỗi có sẵn của app: mở lại app luôn vào màn đăng nhập dù phiên còn hiệu lực (`app/_layout.tsx` `initialRouteName: 'login'`).

## 2026-11-26: thử luồng thi JLPT trên điện thoại
- App: worktree `../miraigo-x-p-main`, nhánh `feat/youtube-shadowing` (chồng trên `feat/ai-platform-integration`). BE: nhánh `local/dev-run` = `fix/vocab-review-lazy-init` + `fix/jlpt-answer-upsert`. Chưa push gì.
- Lỗi chặn, đã sửa [V]: BE không lưu được đáp án (thiếu unique `(attempt_id, question_id)`; migration không được chạy). Nhánh `fix/jlpt-answer-upsert` (từ `main`), test `JlptSaveAnswersTest`. Chạy test: `JAVA_HOME=/usr/lib/jvm/java-21-openjdk ./mvnw test -DargLine="-Dapi.version=1.44"`.
- Đã qua [V] (đề N5): mở đề, làm 2 phần, đổi đáp án, đóng app rồi làm tiếp, nộp, điểm 36+30=66 khớp tính tay, xem đáp án, lịch sử, luyện từ vựng, xếp lớp.
- Còn tồn: đồng hồ cộng thêm 5 phút (phần thi +2); đề ghi 90 phút nhưng 2 phần cộng 45; ngưỡng đậu N5 (80 tổng, 38 mỗi phần) áp lên đề tối đa 120; nút bị khoá trông như bật; không có câu nghe/đọc hiểu; xếp lớp không bao giờ ra N1; index V25 (một lượt thi đang mở) chưa có.
- Chưa thử: hết giờ, cấp N4–N1.

## Đã xong
- Chạy được app (web + Android emulator Pixel_4) và backend Docker. Đăng nhập admin qua `POST /auth/authenticate` OK.
- Chép `assets/` từ template Expo vào gốc repo (đã commit).
- Khảo sát app + backend; kế hoạch đã duyệt; tạo `lab/` (phiên này).

- T2 xong: BE sửa `AuthController.java`, `AuthResponse.java`; image đã build lại, curl xác minh (web không đổi; mobile có refreshToken; refresh bằng header; xoay vòng; token cũ bị 401).

- T3 xong: `src/integrations/api/api-client.ts` (bóc envelope `data`, zod `schema`, timeout 15s, 401→refresh single-flight rồi retry, `setUnauthorizedHandler`, header `X-Client-Type: mobile`), `auth-storage.ts` (+refresh token, `setTokens`, `clear`), `shared/utils/storage.ts` (fallback localStorage cho web), `shared/types/api.ts`.
- BE thêm 401 entry point (D-005) vì T3 cần.
- Xác minh [V]: typecheck + eslint sạch; script chạy client thật với backend: token hợp lệ, 2 request song song với token hết hạn cùng refresh 1 lần, schema sai → INVALID_RESPONSE, login sai → 401 không signOut, session chết → clear + handler, timeout → TIMEOUT. Chưa chạy trên emulator/UI (chưa có màn dùng nó).

- T4 xong (đã gộp login tối thiểu): route group `(tabs)` + `login`, `Stack.Protected`, `features/auth/*`, singleton `queryClient`, nút Sign out ở Home. Xác minh [V] trên emulator Pixel_4: chưa đăng nhập → màn login; login admin dev → Home hiện "MIRAI GO · admin"; force-stop + mở lại → vào thẳng Home; Sign out → về login. typecheck + eslint sạch. Logout thu hồi cả refresh lẫn access token (curl: 401/401). Bundle web trả 200 nhưng UI web CHƯA kiểm sau khi đổi sang `(tabs)`.
- Ghi chú nhỏ: nếu `/auth/logout` từng trả 401, client sẽ refresh (xoay token) rồi retry với `X-Refresh-Token` cũ → token mới không bị thu hồi. Chưa xử lý.

- T6 xong: `features/courses/*`, route `course/[id]`, mục Courses ở Home (loading/lỗi+thử lại/rỗng/danh sách), màn chi tiết (chapter → section có lesson → lesson, hiện nhãn Video/PDF). Xác minh [V] trên emulator: Home hiện 2 course thật, chạm vào course mở chi tiết đúng, nút back OK. typecheck + eslint sạch. Chưa kiểm: trạng thái lỗi mạng/rỗng trên UI, web.

- T1 xong: đổi tên (`miraigo-app`, app `MiraiGo`, slug `miraigo`, scheme `miraigo`), xoá `web-badge`, `hint-row`, `ui/collapsible`, `scripts/reset-project.js` (+ npm script), README cập nhật. `external-link.tsx` GIỮ (web tabs dùng).
- T7 xong: `npm test` (jest-expo 58, jest 30). 15 test: `integrations/api/__tests__/api-client.test.ts` (envelope, zod, lỗi, refresh 1 lần + xoay token, refresh chung khi song song, refresh hỏng → clear + handler, skipAuth, network/timeout) và `features/auth/store/__tests__/auth-store.test.ts` (hydrate 4 nhánh, signIn, signOut). Mutation check: phá logic 401 → 3 test fail. typecheck + eslint + jest đều sạch. `tsconfig.json` thêm `types: ["jest","node"]`. Helper test: `src/test/memory-storage.ts`.

- T10 xong (Vocabulary): xem `specifications/vocabulary.md`, `features/vocabulary/*`, routes `vocabulary/{index,[id],study}`, thẻ Vocabulary ở Home. Xác minh [V] trên emulator: stats (0→12 học), mở course 12 từ, flashcard đủ 12 thẻ (11 nhớ/1 lặp lại), ôn 3 từ đến hạn (3/3), backend `dueForReview` 3→0. Tìm và sửa bug BE `/vocab/review` (commit BE `3852791`). typecheck + eslint + jest (19 test) sạch.

## Đang dở
- **AI Platform (2026-11-12 → 14)**: nền tảng chạy được, xem mục "AI Platform" bên dưới.

## Tiến trình đang chạy nền (có thể còn)
Emulator Pixel_4, Metro :8081 (pid ở scratchpad/metro.pid), backend Docker :8080. Có thể đã tắt khi mở phiên mới (xem run-environment.md).

## ⚠ Phụ thuộc backend CHƯA PUSH
App phụ thuộc 3 commit chỉ có ở clone cục bộ `../miraigo-be` (origin `AxlHim26/miraigo-be`, **ahead 3**, repo không phải của user): `b97a9f9` (refresh token mobile), `a3642b5` (401 thay vì 403), `3852791` (sửa `/vocab/review` 500). Với backend upstream chưa có chúng: không có `refreshToken`, token hết hạn trả 403 (client không refresh), ôn tập từ đến hạn lỗi 500. Cần hỏi user: push / mở PR / giữ fork.

## File đã đổi chưa commit
Không có ở cả hai repo.

## Bước kế tiếp
Còn lại: T5 (đăng ký/resend email), T9/T11 (hoàn thiện Home, nền xám, hành động lesson/entry), T8 (test BE). Tính năng lớn kế: Grammar (`/grammar-books` public, `/chapters/{id}`), JLPT mock exam, game, Explore thật. Hỏi user chọn; nhắc push backend.

## Vấn đề tồn đọng
- SMTP giả → không gửi được email xác thực; test login dùng tài khoản admin dev.
- Lỗi bảo mật BE ghi nhận ở `research/technical/backend-api.md` (ngoài phạm vi).

## AI Platform — trạng thái (cập nhật 2026-11-14)
- Code: `japanese-ai-platform/` (Python/FastAPI). Chạy: `~/.local/share/japanese-ai-platform/venv/bin/japanese-ai` (cổng 8090). Venv, model (~1.7 GB), dữ liệu eval, báo cáo eval đều ở `~/.local/share/japanese-ai-platform/` (ngoài repo).
- Đã làm [V]: `/speech/transcribe` (JSON/SRT/VTT), `WS /speech/stream`, `/pronunciation/evaluate` (mora v0, tuyến model riêng D-016), `/language/analyze`, `/models`, `/health/*`, `/admin/usage`. 104 test pytest xanh (2 test dùng model thật). ruff sạch. `docker compose up` với `.env` mẫu: healthy, read-only. Client Expo: typecheck trong app + chạy thật bằng Node; client Dart chạy thật.
- Đo [V]: E-001 (ASR), E-002 (độ khắt khe chấm phát âm), E-003 (kiểm tra sống) trong `EXPERIMENT_RESULTS.md`.
- CHƯA làm/CHƯA kiểm: token hợp lệ thật (bị chặn đọc mật khẩu admin — A7), LLM, TTS, pitch accent, giọng người học, tải đồng thời, GPU, triển khai EC2.
- Không có file nào được commit. Không sửa app hay backend (chỉ thêm `japanese-ai-platform/` + tài liệu lab).
- Bước kế: A7, A8 (user) → A9/A10.
- Tiến trình nền: không còn server nào chạy (8090–8092 trống; compose đã `down`). Còn lại trên máy: image `miraigo-ai-platform:dev` + `:latest` (~1.3 GB mỗi bản, chung layer) và image cũ không tag từ lần build đầu; `~/.local/share/japanese-ai-platform/` (~3.7 GB: venv, model, FLEURS 542 MB, báo cáo eval). Container cũ `miraigo-ai-server` (cổng 8000) vẫn chạy, không dừng; sau khi chạy eval nó chiếm ~490–810 MiB RAM (trước ~26 MiB, phần còn lại ở swap).
