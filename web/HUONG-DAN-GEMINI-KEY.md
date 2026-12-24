# Hướng dẫn đặt lại Gemini API key và chuỗi model cho Artes

Áp dụng cho bản web v118 và VPS v0.13.0. Thứ tự làm: lấy key, kiểm tra model, nhập key lên VPS, đặt biến môi trường, khởi động lại, kiểm tra.

## 1. Lấy key mới

1. Đăng nhập Google AI Studio bằng tài khoản dùng cho dự án.
2. Vào mục **Get API key**, bấm **Create API key**, chọn project Google Cloud đang dùng.
3. Đảm bảo project đã bật **Generative Language API**. Nếu chưa, Google sẽ báo khi kiểm tra key.
4. Sao chép key (bắt đầu bằng `AIza`) và lưu vào trình quản lý mật khẩu.

Nếu key cũ bị lộ, vào trang quản lý key của Google và **xóa** key đó trước khi thêm key mới.

## 2. Kiểm tra key và tên model

Đặt key vào biến tạm để không lưu vào lịch sử lệnh. Không gõ key trực tiếp vào URL.

```bash
export GEMINI_KEY='AIza...dán-key-vào-đây'
curl -s "https://generativelanguage.googleapis.com/v1beta/models" \
  -H "x-goog-api-key: $GEMINI_KEY" \
  | grep -o '"name": *"models/[^"]*"'
unset GEMINI_KEY
```

- Lệnh trả về danh sách `models/...` là key hợp lệ.
- Trả về `API key not valid` thì key sai hoặc chưa được sao chép đủ.
- Trả về `403` thì Generative Language API chưa bật cho project.

**Quan trọng về tên model.** Ba tên `gemini-4-neon`, `gemini-4-heli`, `gemini-4-hydro` là tên bạn đặt cho các model. Mình không xác minh được tên thật trong API của Google từ môi trường build. Hãy đối chiếu danh sách trên với tên bạn muốn dùng, rồi điền tên đúng vào `ARTES_GEMINI_MODELS` ở bước 4. Tên không tồn tại sẽ trả 404 và bị bỏ qua tự động, nên chuỗi vẫn chạy tiếp với các model còn lại. Tên thật thường có dạng `gemini-…` hoặc `gemma-…`.

## 3. Nhập key lên VPS (nơi chat Artes chạy)

Kho khóa là bảng `provider_keys` trong Supabase. Khóa được mã hóa bằng `HF_KEYS_ENCRYPTION_KEY`, nên phải dùng đúng khóa mã hóa đã dùng khi nhập lần đầu.

Xem các khóa Gemini đang có (khóa đã được che):

```bash
cd /opt/sonnestra-vps
npm run keys -- list --provider gemini
```

Xóa key cũ theo nhãn (lấy nhãn từ lệnh trên, dạng `gemini-k_xxxxxxxxxx`):

```bash
npm run keys -- remove --provider gemini --label gemini-k_xxxxxxxxxx
```

Thêm key mới. Cách an toàn nhất là đưa key qua stdin, không để lại file:

```bash
# macOS:  pbpaste | npm run keys -- add --provider gemini -
# Linux:  nhập key rồi Ctrl+D:
npm run keys -- add --provider gemini -
```

Nếu dùng file tạm, xóa file ngay sau khi nhập: `shred -u /root/gemini.txt`.

Có thể thêm nhiều key để xoay vòng khi một key hết quota. Mỗi dòng một key, hoặc cách nhau bằng dấu phẩy. Script tự bỏ khóa trùng và kiểm tra từng khóa trước khi lưu.

Kiểm tra lại:

```bash
npm run keys -- check
npm run keys -- list --provider gemini
```

## 4. Đặt chuỗi model trên VPS

Mở file cấu hình worker:

```bash
sudo nano /etc/sonnestra/worker.env
```

Thêm hoặc sửa các dòng sau (phần này đã có trong `worker.env.example`):

```bash
ARTES_CHAT_PROVIDER=gemini
ARTES_GEMINI_MODELS=gemini-4-neon,gemini-4-heli,gemini-4-hydro,gemini-3.5-flash-lite,gemma-3-27b-it
```

Thứ tự trong danh sách là thứ tự thử. Muốn bỏ một model thì xóa tên đó khỏi danh sách. Muốn đổi Gemma 3 27B thành 12B thì thay `gemma-3-27b-it` bằng `gemma-3-12b-it`.

## 5. Khởi động lại worker

```bash
sudo systemctl restart sonnestra-artes-worker
sudo systemctl status sonnestra-artes-worker --no-pager
journalctl -u sonnestra-artes-worker -n 50 --no-pager
```

Trong log, các dòng bắt đầu bằng `[artes/gemini]` cho biết chuyện gì đang xảy ra:

- `… (404), chuyển model`: tên model không tồn tại hoặc chưa bật. Sửa `ARTES_GEMINI_MODELS`.
- `… hết quota trên khóa …, thử khóa khác`: bình thường. Nếu lặp lại nhiều lần, thêm key.
- `khóa … bị từ chối`: key sai hoặc bị thu hồi. Xóa và nhập lại (bước 3).

Log không bao giờ in key đầy đủ.

## 6. Cấu hình web (Netlify)

Nếu web tự xử lý chat (không dùng worker VPS), đặt biến môi trường trên Netlify:

- Site settings → Environment variables → thêm `GEMINI_API_KEY` (một hoặc nhiều key, cách nhau bằng dấu phẩy).
- Thêm `ARTES_CHAT_PROVIDER=gemini` và, nếu muốn, `ARTES_GEMINI_MODELS` với cùng giá trị như trên.
- Sau khi lưu, deploy lại site (Trigger deploy).

Nếu chỉ dùng VPS thì có thể bỏ qua mục này. Key trên Netlify và key trong `provider_keys` là hai nơi khác nhau.

## 7. Quay lại cấu hình cũ nếu cần

Đặt `ARTES_CHAT_PROVIDER=gradio` trong `worker.env` (và trên Netlify nếu có), rồi khởi động lại. Artes sẽ dùng lại Space Gemma 3 12B như trước.

## 8. Kiểm tra nhanh sau khi xong

1. Mở Artes, gửi một câu hỏi ngắn như "xin chào".
2. Nếu trả lời được, xem log để biết model nào đã trả lời. Dòng log chỉ hiện khi có chuyện bất thường (404, hết quota, khóa bị từ chối).
3. Nếu tin nhắn báo lỗi, xem log từ bước 5 và đối chiếu với bảng ở trên.

## Các lỗi thường gặp

| Hiện tượng | Nguyên nhân thường gặp | Cách xử lý |
|---|---|---|
| "Artes chưa được cấu hình" | Không có key trong `provider_keys` (VPS) hoặc thiếu `GEMINI_API_KEY` (web) | Làm bước 3 hoặc bước 6 |
| "Máy chủ Artes đang khởi động hoặc bận" | Mọi model trong chuỗi đều lỗi (hết quota hoặc Google quá tải) | Thêm key, hoặc đợi vài phút |
| Model đầu không bao giờ được dùng | Tên trong `ARTES_GEMINI_MODELS` sai (404) | Sửa tên theo danh sách ở bước 2 |
| Key vừa thêm vẫn bị bỏ qua | Key đang nghỉ 24 giờ sau lần bị từ chối trước | Xóa rồi thêm lại key đó |
