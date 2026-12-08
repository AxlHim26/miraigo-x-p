# lab/ — Knowledge base cho Claude Code

Mục đích: mở phiên mới, đọc file này, làm tiếp ngay mà không phải khảo sát lại.

## Đọc theo thứ tự (mỗi phiên)
1. `sessions/CURRENT_STATE.md` — đang ở đâu, bước kế tiếp. **Luôn đọc.**
2. `TASK_BOARD.md` — chọn task `NEXT`/`DOING`. **Luôn đọc.**
3. `PROJECT_CONTEXT.md` — chỉ đọc nếu phiên đầu hoặc cần nhớ phạm vi/chạy môi trường.
4. Chỉ đọc thêm tài liệu được task trỏ tới (cột "Docs"):

| Cần gì | Đọc |
|---|---|
| Cấu trúc code, luồng dữ liệu | `ARCHITECTURE.md` |
| Vì sao chọn X | `DECISIONS.md` |
| Thứ tự làm, phạm vi | `ROADMAP.md` |
| Endpoint, DTO, auth của backend | `research/technical/backend-api.md` |
| Chạy app + backend + emulator | `research/technical/run-environment.md` |
| Đặc tả login/courses | `specifications/auth-courses.md` |
| **AI platform**: kiến trúc / quyết định chọn công nghệ | `AI_ARCHITECTURE.md`, `AI_TECHNOLOGY_ATLAS.md` |
| AI: model nào, vì sao, số đo | `MODEL_REGISTRY.md`, `EXPERIMENT_RESULTS.md` |
| AI: giá nhà cung cấp, tính năng, lộ trình tích hợp | `PROVIDER_COMPARISON.md`, `FEATURE_CATALOG.md`, `INTEGRATION_ROADMAP.md` |
| AI: nghiên cứu thô | `research/speech-ai/`, `research/pronunciation/` |
| AI: API, auth, lỗi, triển khai | `../japanese-ai-platform/docs/` |

## Quy tắc
- Không dump source/log vào context; đọc đúng file cần dùng.
- Đã có kết luận trong lab thì không nghiên cứu lại (trừ khi có thông tin mới).
- Nhãn độ tin cậy: **[V]** đã xác minh (đã chạy/đọc code), **[H]** giả thuyết, **[P]** đề xuất.
- Cập nhật tài liệu hiện có, không tạo file trùng. Chỉ tạo `experiments/` hoặc `research/<chủ đề>` khi thật sự có nội dung.
- Không đổi roadmap nếu chưa ghi tác động vào `DECISIONS.md`.
- Kết thúc phiên: cập nhật `sessions/CURRENT_STATE.md` + `TASK_BOARD.md` (file đổi, task xong, bước kế tiếp).

Quy trình: Research → Document → Implement → Verify → Update lab.
