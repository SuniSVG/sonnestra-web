# Affiliate Ads (web)

- Thêm tab **Affiliate Ads** trong Studio, chuyển sang `/affiliate`.
- Giao diện ở `components/ads/AdsPage.tsx`.
- Mode, giá và giới hạn lấy từ `config/affiliate.ts`, khớp với `engine/first-model.ts` bên VPS.
- Nút Xem trước đang vô hiệu, nhãn "sắp có", vì API preview và job `affiliate_ads` chưa được nối.
