# Project Context

**MiraiGo** — ứng dụng học tiếng Nhật đa nền tảng (Android/iOS/web). Không phải hệ thống enterprise; giữ đơn giản.

## Hai repo (cùng thư mục cha `/home/jun/projects/`)
- `miraigo-x-p` — app Expo (repo này). [V]
- `miraigo-be` — backend Spring Boot (github.com/AxlHim26/miraigo-be, clone cục bộ). [V]
- README app nhắc `../miraigo-fe` (web app tham chiếu hành vi/hợp đồng backend); chưa có trên máy. [V]

## Công nghệ
- App: Expo SDK 58, expo-router (root `src/app`), React 19.3, RN 0.88, React Compiler bật, React Query, zustand (auth store), zod (schema API), expo-secure-store. TypeScript strict, alias `@/*`, `@/assets/*` → `./assets/*`. [V]
- Backend: Java 21, Spring Boot 3.2.5, Spring Security JWT, JPA/PostgreSQL 16, Redis 7, Maven, Docker Compose. [V]

## Phạm vi (README app)
Lessons (video/PDF), grammar/vocab/kanji, AI practice chat, practice modes, JLPT, theme sáng/tối lưu bền. Tách state: server (React Query) / UI cục bộ / preference bền.

## Hiện trạng (2026-11-11)
- App chạy trên Android emulator (đăng nhập/giữ phiên/đăng xuất đã kiểm); web: bundle compile được, UI chưa kiểm sau T4 [H]; backend chạy Docker :8080. [V]
- Đã có đăng nhập thật; Home + Explore vẫn là UI tĩnh, chưa gọi API dữ liệu. [V]
- Chi tiết tiến độ: `sessions/CURRENT_STATE.md`, `TASK_BOARD.md`.

## Môi trường dev
Xem `research/technical/run-environment.md`.

## AI Platform (từ 2026-11-12)
- `japanese-ai-platform/` ở gốc repo này: dịch vụ AI độc lập (Python/FastAPI), chạy riêng, **không** thuộc bundle Expo. Lý do đặt ở đây: D-007. [V]
- Client thật là **Expo/React Native** (web + Android + iOS). **Không có app Flutter**; web app `miraigo-fe` không có trên máy. Ví dụ Flutter vẫn được cung cấp theo yêu cầu. [V]
- Backend không có code AI nào (grep sạch). Auth: JWT HS256 + kiểm `token_type=ACCESS` + key Redis `auth:access:<jti>`; `sub` là **username** (không phải id). → nền tảng AI xác thực bằng cách hỏi lại `GET /api/v1/users/me` (D-009). [V]
- Dữ liệu học có sẵn ở BE: vocab + SRS SM-2 (`user_learning_progress`), grammar (book/chapter/point/example, `sentenceJp`/`sentenceVn`/`audioUrl`), JLPT mock (đề, lượt làm, đáp án), course/lesson (`videoUrl`, `pdfUrl`). Người học chính nói **tiếng Việt** (trường `sentenceVn`, tiêu đề section tiếng Việt). [V]
- **Prototype AI cũ** đang chạy: container `miraigo-ai-server` cổng **8000** ("VoiceAI": nhận diện 5 ngôn ngữ ECAPA-TDNN + Whisper **Base** qua `transformers`, FastAPI `/predict`, `/predict-stream`). Source: https://github.com/JunCodera1/speech-language-model (user cung cấp 2026-11-13; clone đọc ở `~/.local/share/japanese-ai-platform/reference/`). Checkpoint LID (`results/`) bị git-ignore, chỉ có trong image → **không prune Docker, không dừng container**. README của nó ghi "Whisper Small" nhưng code nạp Base; con số 98.03% là của tác giả, chưa kiểm. [V đọc code trong container]
- Deploy BE: push `main` → GitHub Actions SSH vào EC2 → `docker compose up -d --build`. Máy EC2 chưa rõ cấu hình [H: nhỏ, không GPU].
- Tài liệu AI: bắt đầu từ `AI_ARCHITECTURE.md`, `MODEL_REGISTRY.md`; bản đồ đầy đủ ở `README.md`.

## Máy dev (ràng buộc cho AI) [V 2026-11-12]
Ryzen 5 7535HS (12 luồng), RAM 15 GB **thường gần đầy, swap 4 GB đầy**, RTX 2050 **4 GB VRAM**, Python **3.14** (không có bản khác), Docker **không có buildx** (builder classic), ffmpeg 9, Flutter/Dart có sẵn, **không có API key LLM nào** trong môi trường. `/tmp` là tmpfs (= RAM). Quy tắc an toàn bộ nhớ: D-010.
