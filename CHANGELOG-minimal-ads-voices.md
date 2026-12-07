# Minimal Ads: 25 giọng VieNeu và thư viện shot

- Ô "Giọng đọc" liệt kê đủ 25 giọng từ `public/vieneu/voices.json`, nhóm theo Nữ/Nam, kèm vùng và phong cách. Thay thế ba lựa chọn cứng cũ (Mặc định / Nữ / Nam).
- Form gửi `minimalAds.voice` (tên giọng). Server chỉ nhận 25 tên trong `lib/vieneu/voice-ids.ts`. Trường `gender` vẫn được chấp nhận để tương thích job cũ.
- Mỗi shot dùng `ShotCard` chung, khung video đúng tỉ lệ của video (trước đây luôn 9:16), hiện giọng, mẫu, thời lượng và nhãn biểu đồ.
- Thư viện tổng: gom mọi shot của mọi video đã xong thành một lưới, lọc theo giọng, mẫu, tỉ lệ, và tìm theo câu hoặc prompt.
- Worker VPS (`engine/minimal-ads.ts`) phải đọc `voice` và dựng bằng đúng giọng đó. Trước khi worker được cập nhật, `voice` bị bỏ qua và worker dùng giọng mặc định.
