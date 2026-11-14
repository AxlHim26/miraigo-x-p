# Roadmap (từ kế hoạch đã duyệt trong phiên 2026-11-11)

Mục tiêu: nối app với backend bằng lát dọc **Đăng nhập + Courses**, rồi mở rộng. Không đổi kiến trúc.

| Phase | Nội dung | Task |
|---|---|---|
| 0 | Dọn nền: commit assets, đổi tên, xoá template thừa, typecheck/lint, README | T1 |
| 1 | Backend: refresh token cho mobile (quyết định D-002) | T2 |
| 2 | api-client: bóc envelope, zod, timeout, 401→refresh | T3 |
| 3 | Đăng nhập/đăng ký, auth store, route guard, storage web | T4, T5 |
| 4 | Courses thật ở Home + màn chi tiết | T6 |
| 5 | Vocabulary (`/vocab/*`), JLPT, game | sau |
| 6 | Chất lượng: jest, project skill chạy 2 repo | T7 |

Thay đổi roadmap: ghi tác động vào `DECISIONS.md` trước.
