# Task Board
Trạng thái: TODO | NEXT | DOING | DONE | BLOCKED. Repo: APP = miraigo-x-p, BE = miraigo-be.

| ID | Việc | Repo | Ưu tiên | Trạng thái | Phụ thuộc | Xong khi | Docs |
|---|---|---|---|---|---|---|---|
| T0 | Chạy được app + backend + emulator | both | — | DONE | — | Home hiện trên emulator, login admin OK | research/technical/run-environment.md |
| T2 | Refresh token cho mobile: header `X-Client-Type: mobile` → trả `refreshToken` trong `data`; `/refresh`,`/logout` nhận token từ header `X-Refresh-Token` khi không có cookie; web giữ cookie | BE | P0 | DONE (BE commit `b97a9f9`, chưa push) | — | curl authenticate (mobile) có `refreshToken`; `/refresh` bằng header `X-Refresh-Token` trả token mới, token cũ bị thu hồi; web không đổi | backend-api.md, DECISIONS D-002 |
| T1 | Dọn nền: commit `assets/`, đổi name `my-app`, xoá file template thừa: `web-badge.tsx`, `hint-row.tsx`, `ui/collapsible.tsx` (KHÔNG xoá `external-link.tsx`: `app-tabs.web.tsx` đang dùng), typecheck+lint sạch, README | APP | P1 | DONE | — | `npm run typecheck && npm run lint` sạch | ARCHITECTURE.md |
| T3 | api-client: bóc `data`, zod, timeout, 401→refresh 1 lần | APP | P0 | DONE | T2 | gọi `/users/me` đúng kiểu; 401 tự refresh | specifications/auth-courses.md |
| T4 | Zustand auth store + route guard `Stack.Protected` + `/users/me` + login tối thiểu (username/password) + Sign out ở Home (đã gộp một phần T5) | APP | P0 | DONE | T3 | tắt/mở app vẫn đăng nhập | specifications/auth-courses.md |
| T5 | Đăng ký + gửi lại email xác thực + thông báo chưa xác thực (login tối thiểu đã có từ T4) | APP | P1 | NEXT | T4 | login admin dev trên emulator | specifications/auth-courses.md |
| T6 | Courses: hook React Query + Home thật + chi tiết course | APP | P0 | DONE | T4 | Home hiện course thật từ `GET /courses?tree=true` | specifications/auth-courses.md |
| T8 | BE: test cho `AuthController` mobile + entry point 401 (chưa có test Maven nào được chạy) | BE | P2 | TODO | T2 | `./mvnw test` hoặc test trong Docker xanh | backend-api.md |
| T10 | Vocabulary: stats + danh sách course + chi tiết + flashcard (course & từ đến hạn) | APP | P0 | DONE | T6 | xem CURRENT_STATE | specifications/vocabulary.md |
| T11 | UI: vùng nền xám dưới nội dung ở màn Stack (ScrollView không phủ hết, nền theme ≠ nền ThemedView); chạm lesson/entry chưa có hành động; web chưa kiểm | APP | P2 | TODO | — | nền đồng nhất | — |
| T9 | Home: thẻ Practice/Vocabulary/Kanji chưa có onPress; layout lưới còn 3 thẻ (Kanji chiếm cả hàng); bấm lesson chưa làm gì (mở video/PDF) | APP | P2 | TODO | T6 | mỗi thẻ dẫn tới màn thật | — |
| T7 | jest (jest-expo) + test api-client/auth store. testing-library CHƯA cài (thêm khi có test component đầu tiên); project skill chạy 2 repo chưa làm | APP | P2 | DONE | T3 | test api-client + auth store chạy | — |

Ghi chú: T2 trước T1 vì T3–T5 phụ thuộc T2; T1 có thể xen bất cứ lúc nào.

## AI Platform (repo APP, thư mục `japanese-ai-platform/`; chi tiết `INTEGRATION_ROADMAP.md`)
| ID | Việc | Ưu tiên | Trạng thái | Xong khi | Docs |
|---|---|---|---|---|---|
| A1 | Khảo sát + lab + nghiên cứu ASR/phát âm/nhà cung cấp | P0 | DONE | — | AI_TECHNOLOGY_ATLAS, PROVIDER_COMPARISON |
| A2 | Nền tảng: config, envelope, lỗi, log, auth (introspection), rate limit, registry, router, Docker | P0 | DONE | 102 test xanh, image chạy | AI_ARCHITECTURE |
| A3 | ASR + phụ đề + WebSocket stream | P0 | DONE | E-001, E-003 | EXPERIMENT_RESULTS |
| A4 | Phân tích tiếng Nhật (Sudachi, furigana, romaji) | P0 | DONE | test + live | — |
| A5 | Phát âm v0 (mora) | P0 | DONE | E-002 | research/pronunciation |
| A6 | Ví dụ client Expo + Flutter | P1 | DONE | tsc app sạch; dart smoke OK | docs/INTEGRATION.md |
| A7 | Kiểm token hợp lệ thật với backend | P0 | NEXT (user) | `curl` có token → 200 | docs/AUTH.md |
| A8 | Chủ dự án duyệt giấy phép SenseVoice (FunASR v1.1) | P0 | NEXT (user) | D-012 cập nhật | MODEL_REGISTRY |
| A9 | Thu ~100 clip người học (có đồng ý) + nhãn → đo độ nhạy phát âm | P1 | TODO | E-00x | research/pronunciation |
| A10 | Năng lực LLM: sửa ngữ pháp + giải thích (adapter Anthropic/OpenAI-compatible, bộ eval) | P1 | TODO (cần API key) | eval chạy | AI_ARCHITECTURE |
| A11 | Phát âm v1: GOP phoneme CTC + thời lượng mora | P1 | TODO | đo trên A9 | — |
| A12 | Đánh giá Qwen3-ASR-0.6B, Whisper turbo (GPU) cho media dài | P2 | TODO | E-00x | MODEL_REGISTRY |
| A13 | Job queue cho video dài + sinh từ vựng/bài tập | P2 | TODO | — | FEATURE_CATALOG |
| A14 | Tích hợp vào app (I-3, I-4) | P1 | TODO (cần duyệt) | màn luyện phát âm chạy emulator | INTEGRATION_ROADMAP |
| A15 | Load test + rate limit dùng Redis khi >1 replica | P2 | TODO | — | docs/DEPLOYMENT.md |
