# Spec: Vocabulary (T10) [V — đã làm và kiểm trên emulator]

## Mô hình backend [V]
- Từ chỉ vào hàng ôn SRS sau lần `POST /vocab/review` đầu tiên (`getOrCreateProgress`). `GET /vocab/review` chỉ trả từ ĐÃ học và đến hạn (rỗng với người mới).
- Rating: 0 Again, 1 Hard, 2 Good, 3 Easy. Response: `{vocabId, nextReviewAt, intervalDays, message}`.
- `GET /vocab/courses?page&size` → `Page` (`content[]`, `last`, `number`, `totalElements`); `GET /vocab/courses/{id}` → course + `entries[]` (`id, term, reading, meaning, example, level`).
- `GET /vocab/stats` → `{totalLearning, dueForReview}`.
- Import xlsx (`POST /admin/vocab/import`, cột Term/Reading/Meaning/Example/Level, cần course có sẵn) — API không có endpoint tạo vocab course. DB dev seed bằng SQL (xem CURRENT_STATE).

## App
Routes (stack, cần đăng nhập): `vocabulary/index` (stats + nút "Review N due" + danh sách course, phân trang "Load more"), `vocabulary/[id]` (danh sách từ + nút "Study"), `vocabulary/study?courseId=|mode=due` (flashcard).
Flashcard: hiện term → "Show answer" → reading/meaning/example → 4 nút rating → `POST /vocab/review` rồi sang thẻ kế; lỗi mạng thì ở lại thẻ và báo lỗi. Phiên chụp danh sách lúc bắt đầu (tối đa 20 thẻ), cuối phiên có tổng kết.
Logic phiên là reducer thuần (`study-session.ts`) có unit test. Sau mỗi rating: invalidate `['vocab','stats']`, `['vocab','due']`.
Home: thẻ Vocabulary → `/vocabulary`.

## Ngoài phạm vi
Tạo/nhập từ vựng từ app, phát âm, tìm kiếm, kanji.
