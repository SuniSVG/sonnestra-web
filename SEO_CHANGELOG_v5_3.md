# SONNESTRA web v5.3 — SEO & favicon

## Nguyên nhân logo không hiển thị trên Google
- favicon.ico chỉ có 16px và 32px. Google yêu cầu icon >= 48px và là bội số của 48 — icon bị bỏ qua, hiển thị quả cầu mặc định.
- icon.png là 512x512 (không phải bội số của 48) và được khai báo trùng.
- Organization schema trỏ logo về icon.png; logo nên là ảnh vuông riêng.

## Đã sửa
- app/favicon.ico: chứa 48, 32, 16px; 48px được khai báo đầu tiên.
- app/icon.png: 192x192 (bội số của 48).
- public/brand/favicon-96.png, favicon-144.png: icon phụ cho thiết bị khác.
- public/brand/logo-square.png (512x512): logo cho JSON-LD Organization và manifest.
- layout.tsx: khai báo icon đúng kích thước; JSON-LD logo + image trỏ tới logo-square.png.
- manifest.ts: icon 192 và 512 đúng kích thước.

## Việc cần làm sau khi deploy
1. Kiểm tra: mở https://<domain>/favicon.ico và /icon.png, phải trả về ảnh (HTTP 200).
2. Google Search Console: kiểm tra URL trang chủ, chọn "Yêu cầu lập chỉ mục" (Request indexing).
3. Favicon trên kết quả tìm kiếm thường cập nhật sau vài ngày đến vài tuần. Không thể ép Google cập nhật ngay.
4. Đặt APP_URL=https://sonnestra.io.vn trên server. Nếu sai, canonical, og:image, sitemap và favicon đều trỏ sai domain.
5. Rich Results Test (search.google.com/test/rich-results) để kiểm tra JSON-LD.

## Về "rating"
- Không thêm AggregateRating/Review giả. Google xử lý đây là spam có cấu trúc và có thể bị phạt thủ công.
- Chỉ dùng đánh giá thật từ khách hàng, có nguồn và có thể kiểm chứng.

## v5.4 — đổi domain về sonnestra.io.vn
- config/brand.ts: domain = sonnestra.io.vn
- config/seo-keywords.ts: alias domain = sonnestra.io.vn
- Email (hotro@, noreply@sonnestra.vn) giữ nguyên vì có thể là hộp thư thật; đổi khi đã có email trên .io.vn.
