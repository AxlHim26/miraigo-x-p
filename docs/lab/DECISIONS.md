# Decisions

## D-001 Đặt `lab/` trong repo app (2026-11-11)
Knowledge base cho Claude Code, giảm token giữa các phiên. Lab nhắc cả BE nhưng chỉ nằm ở repo APP.

## D-002 Sửa backend để mobile dùng refresh token (2026-11-11, user chọn)
Vấn đề [V]: refresh token chỉ nằm trong cookie HttpOnly `nm_refresh_token` (path `/api/v1/auth`); `/refresh` chỉ đọc cookie; `AuthResponse` chỉ có `{token}`.
Chọn: mobile gửi `X-Client-Type: mobile` → `data.refreshToken` có trong body của `/authenticate`, `/refresh`, `/verification/confirm`; `/refresh` và `/logout` nhận token qua header `X-Refresh-Token` khi thiếu cookie (đơn giản hơn body, không cần DTO mới). Web giữ nguyên.
Đã loại: chỉ dùng access token 24h; tự xử lý cookie ở app (mong manh).

## D-003 Lát dọc đầu tiên = Đăng nhập + Courses (2026-11-11, user chọn)
Nền cho mọi tính năng cần JWT. Vocabulary/JLPT/game làm sau.

## D-004 Môi trường dev cục bộ
DB container map cổng 5433 (5432 bị Postgres máy chiếm), volume `miraigo_dev_pg` (volume cũ giữ mật khẩu khác), qua `compose.override.yaml` + `.env` không commit ở BE. Không đụng Postgres/volume cũ của user.

## D-005 Backend trả 401 cho request chưa xác thực (2026-11-11)
Vấn đề [V]: thiếu `authenticationEntryPoint` nên token thiếu/hỏng/hết hạn trả **403** body rỗng → client không phân biệt được với "không đủ quyền", 401→refresh không chạy.
Chọn: `SecurityConfig` thêm entry point trả 401 + envelope `errorCode 1003`. 403 chỉ còn cho user đã đăng nhập nhưng thiếu quyền (ADMIN).

## D-006 Backend là fork cục bộ chưa push (2026-11-11)
Các sửa BE (D-002, D-005, và sửa `/vocab/review`) nằm trong 3 commit cục bộ (`b97a9f9`, `a3642b5`, `3852791`) của repo không thuộc user. App phụ thuộc chúng. Chưa push/PR; chờ user quyết.

## D-007 `japanese-ai-platform/` đặt ở gốc repo app (2026-11-12)
Master prompt yêu cầu thư mục ở "gốc repo hiện có", nhưng dự án có 2 repo. Chọn `miraigo-x-p` vì: `lab/` đã ở đây (D-001); `miraigo-be` là repo chung của nhóm và **tự deploy khi push main**; builder Docker classic của BE sẽ nén cả thư mục vào build context.
Hệ quả: tsconfig của app quét `**/*.ts`, eslint chỉ bỏ `dist/*`, Metro theo dõi cả cây → (a) venv, model, audio eval đặt **ngoài repo** (`~/.local/share/japanese-ai-platform/`); (b) ví dụ TS phải qua được typecheck/lint của app; (c) sau khi thêm file phải chạy lại `npm run typecheck && npm run lint && npm test`.
Thư mục không phụ thuộc đường dẫn: chuyển sang repo riêng chỉ cần `mv`.
Đã loại: gốc `miraigo-be` (lý do trên); thư mục anh em ngoài repo (trái yêu cầu).

## D-008 Mở rộng `lab/` hiện có, không tạo lab thứ hai (2026-11-12)
Một file trạng thái (`sessions/CURRENT_STATE.md` = `CURRENT_STATE.md` trong master prompt), một task board, một file quyết định; tiếp tục đánh số D-/T- và nhãn [V]/[H]/[P]. Tài liệu AI mới viết bằng tiếng Anh (theo master prompt), phần thêm vào file cũ giữ tiếng Việt.

## D-009 Nền tảng AI xác thực bằng introspection qua backend (2026-11-12)
Vấn đề [V]: token hợp lệ ở BE = chữ ký HS256 đúng **và** `token_type=ACCESS` **và** còn key Redis `auth:access:<jti>`. Chỉ kiểm chữ ký sẽ nhận cả refresh token lẫn token đã logout.
Chọn: gọi `GET {BACKEND}/api/v1/users/me` với Bearer token của client; 200 → lấy `{id, username, role}`; cache kết quả dương tính TTL ngắn (mặc định 60s, cấu hình được); BE không tới được → 503 (fail closed).
Ưu: không chia sẻ JWT secret, không phụ thuộc định dạng Redis của BE, có luôn user id. Nhược: thêm 1 hop khi cache trượt; token logout còn dùng được tối đa TTL.
Đã loại: tự kiểm JWT + Redis (nhân đôi logic BE, phải chia sẻ secret).

## D-010 Quy tắc an toàn bộ nhớ khi chạy model trên máy dev (2026-11-12)
RAM thường gần đầy, swap đầy, user mở ứng dụng desktop. Mọi lần nạp model chạy qua `japanese-ai-platform/scripts/run-capped.sh <MiB> …` (cgroup `MemoryMax`, `MemorySwapMax=0`, `oom_score_adj=1000`; đã thử: cấp 300 MiB dưới trần 128 MiB bị kill 137). Mỗi lần một model. Ưu tiên CTranslate2/ONNX, không cài torch. File lớn không để ở `/tmp` (tmpfs): dùng `TMPDIR=~/.local/share/japanese-ai-platform/tmp`. Ứng viên không chạy nổi thì ghi "not run: memory", không ngoại suy.

## D-011 Stack của nền tảng AI: Python 3.12+ / FastAPI, không torch (2026-11-14)
Hệ sinh thái model (ONNX Runtime, CTranslate2, Sudachi) là Python; async FastAPI đủ cho I/O, việc nặng chạy trong thread. Không cài torch (máy dev thiếu RAM, image nhỏ hơn): mọi model local chạy qua sherpa-onnx/CTranslate2. Đã loại: Java trong BE (thiếu thư viện), Node.

## D-012 ASR mặc định = SenseVoice Small int8, fallback ReazonSpeech → Parakeet → OpenAI (2026-11-14)
Bằng chứng E-001 (FLEURS ja, 100 câu, CPU): SenseVoice CER 8.5 %, RTF 0.023, 370 MB; Parakeet hòa CER nhưng chậm 2×, RAM 3×; ReazonSpeech 10.0 %, Apache-2.0, có timestamp token. Moonshine ja bị tắt (giấy phép phi thương mại). Rủi ro: giấy phép FunASR v1.1 là giấy phép riêng (ghi nguồn, giữ tên model, không nói rõ về thương mại) → **chủ dự án cần duyệt**; nếu không chấp nhận: `JAI_ASR_MODEL=reazonspeech-zipformer-ja` (không đổi code).

## D-013 Đánh giá phát âm v0 = so khớp mora từ kết quả ASR (2026-11-14)
Làm được ngay, giải thích được, đo được (E-002: người bản xứ đọc đúng → trung vị 96–99). Không chấm pitch accent; ASR có thể "sửa giùm" lỗi nhỏ. Kế tiếp: GOP từ model phoneme CTC (v1), F0 cho trọng âm (v2). Đã loại: Azure (ja-JP không có prosody, dữ liệu rời hệ thống).

## D-014 Envelope giống backend + `requestId`; client riêng cho multipart (2026-11-14)
App bóc `data` một kiểu cho cả hai dịch vụ. `api-client.ts` của app luôn JSON-encode body nên client AI là module riêng (`examples/expo/ai-client.ts`), cùng quy ước lỗi.

## D-015 Không lưu dữ liệu người học trong nền tảng AI (2026-11-14)
File tải lên → file tạm 0600 → xóa ngay sau khi giải mã; log không chứa audio/văn bản/token. Cá nhân hóa (I-7) cần quyết định nơi lưu kết quả — đề xuất: backend.

## D-016 Hai tuyến model riêng: `asr` (phiên âm) và `pronunciation` (chấm phát âm) (2026-11-14)
Theo số đo: SenseVoice tốt hơn cho phiên âm (CER 8.5 % vs 10.0 %, có dấu câu) nhưng với chấm phát âm thì ReazonSpeech ngang về kana CER (5.3 %), cao hơn ở E-002 (90 vs 86/100 câu đúng đạt ≥ 90), nhỏ hơn và Apache-2.0 → tính năng phát âm không vướng câu hỏi giấy phép của D-012. Registry có `routing.pronunciation` (ReazonSpeech → SenseVoice → Parakeet); ghi đè: `JAI_PRONUNCIATION_MODEL`.
