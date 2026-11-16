# Mã quà tặng token (web v49)

**Mới**
- `supabase/migrations/026_redeem_codes.sql`: bảng `redeem_codes`, `redeem_code_uses`, `redeem_attempts`, `redeem_settings`; hàm `redeem_code`, `normalize_redeem_code`; thêm loại `redeem` cho `token_grants`.
- `POST /api/redeem` (nhập mã), `GET /api/redeem` (đã từng mua chưa, mã đã nhận gần đây).
- `GET/POST/PATCH /api/admin/redeem-codes` và tab **Mã quà tặng** trong `/admin`.
- Ô **Nhập mã nhận token** trên `/profile`, có đếm ngược khi bị khóa tạm.
- Nhãn sổ cái `redeem_code`, mục Cập nhật v5.8, test `tests/redeem.test.ts` và `supabase/tests/026_redeem_codes_test.sql`.

**Cần làm khi nâng cấp**
1. Chạy `026_redeem_codes.sql` trong Supabase SQL Editor (sau 025).
2. Deploy web. Không cần đổi VPS, không cần biến môi trường mới.
3. Vào `/admin` > Mã quà tặng để tạo mã đầu tiên.

**Lưu ý**
- Mã mới mặc định yêu cầu đã từng có đơn thanh toán. Muốn mã công khai, bỏ chọn "Phải từng mua hàng".
- Không thay đổi hành vi nào của hệ thống token, đơn hàng hay thanh toán hiện có.
