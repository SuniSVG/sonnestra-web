# Minimal Ads: 47 shot mẫu và thư viện xem trước

- Danh sách chuyển động có 47 shot (7 cũ + 40 mới), cộng `auto`. `lib/minimal-ads/contract.ts` được sinh từ `engine/shot-presets.ts` trên VPS, cùng bản với `MOTION_GROUPS` và `MOTION_NAME`. Đừng sửa tay: sửa bên VPS rồi sinh lại.
- Nút **Xem thư viện shot mẫu (47)** nằm dưới ô "Chuyển động shot" trong Studio. Bấm một lần để mở thư viện.
- Thư viện là hộp thoại (modal) với:
  - Lưới 47 shot. Mỗi shot hiện hai khung ảnh: khung đầu và khung cuối, để thấy hướng chuyển động. Không dùng video.
  - Lọc theo nhóm (Cơ bản, Máy quay, Khung & nhấn, Nhịp & cảm xúc) và tìm theo tên hoặc mô tả.
  - Nút **Thêm vào video** đặt chuyển động đó cho video đang tạo và đóng thư viện. Shot đang chọn hiện "Đang dùng".
  - Esc hoặc bấm nền ngoài để đóng.
- Khung mẫu nằm ở `public/shot-samples/frames/<id>-start.jpg` và `<id>-end.jpg` (94 ảnh 360×640, khoảng 1.5 MB). Đây là ảnh chai serum mô phỏng để xem chuyển động, không phải sản phẩm thật.
- Thêm vào video vẫn dùng một chuyển động cho toàn bộ cảnh, như trước. Chưa hỗ trợ chọn chuyển động riêng cho từng cảnh.

**Đồng bộ với VPS:** web và VPS phải được cập nhật cùng lúc. Nếu web gửi một chuyển động mà VPS chưa có, engine sẽ từ chối và job lỗi.

**Kiểm thử:** tests/minimal-ads.test.ts đã đếm 47 shot và 48 mục nhóm. Thư viện được kiểm tra bằng render thử: 94 ảnh khung, không có thẻ video.
