# Tạo nhạc chuyển sang Artes 1.0 Music

## Thay đổi (web)
- Đổi tên model nhạc hiển thị từ MiniMax-Music3 sang **Artes 1.0 Music** ở trang `/music`, trang MCP, trang API (`docs/API-V1.md`) và mô tả SEO.
- `config/pricing.ts`: thêm `MUSIC_MODEL_NAME = 'Artes 1.0 Music'`. `musicProviderLabel()` trả về `artes-1.0-music` (trước là `minimax-music-3`), nhãn này được lưu vào job.
- Không đổi schema, API route, giá credit (`musicCreditCost`) hay luồng tạo job. Job vẫn là `kind: 'music'` với cùng cấu trúc `music` options.

## Chưa làm trong repo này (cần làm phía worker)
- Việc sinh nhạc thực tế chạy ở worker/VPS bên ngoài repo. Repo này không chứa code gọi model nhạc. Worker phải đọc job `kind = 'music'` và gọi **Artes 1.0 Music** thay cho MiniMax-Music3.
- Cầu nối Progen (`lib/progen`, `/progen`) hiện chỉ hỗ trợ video và ảnh Google Flow, chưa có đường nhạc.
- `public/downloads/` chứa file MCP zip có `sonnestra_music_mcp.py` gọi MiniMax. Cần cập nhật và đóng gói lại file đó.
- Migration `035_music_kind.sql` giữ nguyên vì là lịch sử migration (chỉ đổi comment nếu muốn).
