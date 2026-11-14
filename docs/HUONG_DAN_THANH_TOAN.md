# SONNESTRA: Hướng dẫn thanh toán (QR vietqr.app + SePay IPN) và backend Supabase

## 1. Luồng thanh toán

1. Khách chọn sản phẩm, website gọi `POST /api/orders`. Server tạo đơn với giá lấy từ database và trả về mã đơn dạng `SONxxxxxx`.
2. Website hiển thị ảnh QR lấy từ vietqr.app, có sẵn số tiền và nội dung chuyển khoản là mã đơn:
   `https://vietqr.app/img?bank=MBBank&acc=VQRQAFCMX0448&template=qronly&amount=...&des=SONxxxxxx&showinfo=true&fullacc=true&holder=DINH%20BAO%20DUC&store=SONNESTRA`
3. Khách quét QR và chuyển khoản.
4. SePay phát hiện biến động số dư và gọi IPN đến `POST /api/webhooks/sepay`. Server xác thực API key, ghi nhận giao dịch, khớp mã đơn và cộng tiền.
5. Website hỏi `POST /api/orders/status` để cập nhật trạng thái. Khi đã thanh toán đủ, khách bấm tải qua `POST /api/orders/download`.

## 2. Trạng thái đã kiểm thử

- **Schema SQL** (`supabase/schema.sql`): chạy trên PostgreSQL 18.6 thật, **47/47 kiểm thử đạt**, gồm chạy đua song song.
- **Logic QR và IPN** (`src/lib/payments/vietqr.ts`): **8/8 unit test đạt**.
- **API route** (`app/api/...`): đã kiểm tra kiểu TypeScript, **chưa chạy với Supabase cloud và SePay thật**.
- **Giao diện**: vẫn là bản demo `localStorage`, chưa nối API mới.

## 3. Thiết lập Supabase

1. Tạo project tại supabase.com.
2. SQL Editor: dán toàn bộ `supabase/schema.sql`, bấm **Run**. Chạy lại vẫn an toàn.
3. Storage: kiểm tra bucket `releases` đang ở chế độ **Private**.
4. Upload file cài đặt vào bucket, ví dụ `pos/3.4.1/sonnestra_pos_setup_v3.4.1.exe`.
5. Gắn file vào sản phẩm:

```sql
UPDATE public.products
SET file_path = 'pos/3.4.1/sonnestra_pos_setup_v3.4.1.exe',
    file_sha256 = 'SHA256_CUA_FILE'
WHERE slug = 'sonnestra-pos-desktop';
```

Lấy SHA-256: `Get-FileHash -Algorithm SHA256 ten_file.exe` (Windows) hoặc `shasum -a 256 ten_file.dmg` (macOS).

## 4. Biến môi trường

Sao chép `.env.example` thành `.env.local` và điền. Quan trọng:

- `SUPABASE_SECRET_KEY` (`sb_secret_...`) và `SEPAY_WEBHOOK_API_KEY` chỉ đặt trên máy chủ, không commit lên Git.
- Lấy key tại Supabase Dashboard → Project Settings → API Keys. Dùng key mới (publishable/secret), không dùng key `anon`/`service_role` cũ vì sẽ ngừng hoạt động đầu 2027.
- **Khóa bạn gửi trong cuộc trò chuyện (MERCHANT ID, SECRET KEY của môi trường test) đã bị lộ.** Hãy vào bảng điều khiển SePay tạo lại secret key, rồi chỉ lưu bản mới trong biến môi trường.
- Dự án này không cần SDK checkout PHP của SePay. Luồng QR + IPN ở trên không dùng SDK đó.

## 5. Cấu hình IPN trên SePay

- **URL IPN:** `https://sonnestra.tech/api/webhooks/sepay`
- **Xác thực:** SePay gửi header `Authorization: Apikey <SEPAY_WEBHOOK_API_KEY>`. Dùng đúng giá trị trong biến môi trường.
- **Tài khoản:** chọn tài khoản `VQRQAFCMX0448` để nhận IPN.

Các trường đang đọc từ payload: `id`, `transferType`, `transferAmount`, `content`, `code`, `accountNumber`. Nếu payload thực tế khác, chỉnh trong `parseSepayWebhook`.

Nếu `accountNumber` không có trong payload, server trả lỗi 400 `missing_account` và ghi log. Đây là chủ ý, để không bỏ sót tiền thật.

## 6. Quy tắc nghiệp vụ

| Tình huống | Kết quả |
|---|---|
| Chuyển đủ, đúng mã đơn | `paid`, mở quyền tải |
| Chuyển thiếu | `underpaid`, chưa mở quyền tải. Chuyển bù đủ thì thành `paid` |
| Chuyển thừa | `paid`, cờ `overpaid` |
| Chuyển sau khi hết hạn đơn | `paid`, cờ `late_payment` (vẫn mở quyền) |
| SePay gửi lại cùng `id` | `duplicate`, không cộng tiền lần 2 |
| Không có mã đơn trong nội dung | Lưu `unmatched` để đối soát |
| Tải file | Tối đa 5 lượt (theo sản phẩm), hết hạn 30 ngày, link có hiệu lực 5 phút |

Tải file cần **đúng cả mã đơn lẫn email**. Sai một trong hai sẽ trả về "không tìm thấy", để không ai dò được đơn của người khác.

## 7. Kiểm thử

```bash
npm run test:unit                       # 8 kiểm thử QR và IPN
PG_PORT=5432 PG_PASSWORD=... npm run test:sql   # 47 kiểm thử SQL (cần PostgreSQL local)
```

Giả lập IPN bằng curl (thay khóa thật):

```bash
curl -X POST https://sonnestra.tech/api/webhooks/sepay \
  -H "Authorization: Apikey $SEPAY_WEBHOOK_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"id":900001,"gateway":"MBBank","transferType":"in","transferAmount":1490000,
       "content":"MBBank CK SON89XK42","code":"SON89XK42","accountNumber":"VQRQAFCMX0448"}'
```

Gửi lần hai cùng `id` phải trả về `"result":"duplicate"`.

## 8. Việc còn lại

1. Nối giao diện: `CheckoutModal` gọi `POST /api/orders`, `PaymentScreen` hiển thị `qrImageUrl` và gọi `POST /api/orders/status` mỗi 3 giây, `LibraryScreen` gọi `POST /api/orders/download`.
2. Chạy thử với Supabase thật và IPN sandbox của SePay.
3. Giới hạn tần suất cho `/api/orders` và `/api/orders/download`.
4. Email xác nhận kèm mã đơn.
5. Trang admin: khớp tay giao dịch `unmatched`, bù lượt tải, đổi file sản phẩm.

## 9. Thêm sản phẩm thật (thay cho dữ liệu demo đã xóa)

Schema không còn sản phẩm mẫu. Thêm sản phẩm trong **SQL Editor**:

```sql
INSERT INTO public.products (slug, name, price_vnd, platforms, version, file_name, download_limit, expire_days)
VALUES ('ten-san-pham', 'Tên hiển thị', 1490000, ARRAY['windows'], '1.0.0', 'ten_file_setup_v1.0.0.exe', 5, 30);
```

Sau đó upload file vào bucket `releases` và gắn đường dẫn (mục 3). Ghi chú tương thích cho từng nền tảng:

```sql
INSERT INTO public.product_compatibility (product_id, platform, requirement, note, sort_order)
SELECT id, 'windows', 'Windows 10 22H2 trở lên, 64-bit', 'Cần .NET 8 Runtime', 1
FROM public.products WHERE slug = 'ten-san-pham';
```

Ghi chú hiển thị ở tab **Tải app** trên website (đường dẫn `/tai-app`). Khách nhập mã đơn và email để tải file.

Ghi chú: danh sách sản phẩm ở trang **Cửa hàng App** hiện sẽ trống cho đến khi nối trang này với bảng `products` trên Supabase. Tab **Tải app** đã đọc trực tiếp từ Supabase.
