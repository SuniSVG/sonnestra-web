# Đưa thư viện video công khai lên Google (v114)

## Vấn đề trước đây
- `/videos` và `/videos/[id]` nằm trong layout `(app)` có `robots: noindex, nofollow`, nên Google bị cấm lập chỉ mục.
- Cả hai trang là client component: HTML gửi về chỉ có chữ "Đang tải...", không có tiêu đề, mô tả hay link.
- Không có ảnh bìa (Google không hiện video thiếu thumbnail), không có VideoObject, không có video sitemap.
- `sitemap.xml` không có `/videos`.

## Thay đổi
- **Trang server mới** `app/(app)/videos/page.tsx` và `app/(app)/videos/[id]/page.tsx`: tự khai báo `index, follow`
  (ghi đè layout), canonical + hreflang qua `withSeo`, Open Graph kiểu `video.other`, Twitter card có ảnh bìa.
- **Dựng sẵn nội dung ở server**: danh sách video trang đầu (thịnh hành, không cá nhân hóa) và tiêu đề, ảnh bìa,
  mô tả của video đang mở đã có trong HTML đầu tiên. Trình duyệt vẫn tải lại để cá nhân hóa như cũ.
  Giao diện cũ chuyển sang `components/public-videos/PublicVideosBrowser.tsx` và `PublicVideoViewer.tsx`, logic giữ nguyên.
- **Dữ liệu có cấu trúc**: `VideoObject` (chỉ xuất khi có ảnh bìa và file), `BreadcrumbList`, `CollectionPage` + `ItemList`.
  JSON-LD được thoát ký tự `<` (`lib/seo/json-ld.ts`).
- **Trang chi tiết** có thêm khối "Muốn có video như thế này?" (dẫn tới /create) và lưới 12 "Video khác" bằng link thường,
  để Google đi tiếp sang các video khác (trình xem vuốt ngang không có thẻ `<a>`).
- **Video sitemap** `/video-sitemap.xml`: mỗi video 2 URL (vi, en) có `video:video` và hreflang. Làm mới mỗi giờ.
  Video thiếu ảnh bìa bị bỏ qua. `robots.txt` khai báo cả hai sitemap. `sitemap.xml` thêm `/videos`.
- **Ảnh bìa**: cột `thumbnail_path`, bucket công khai `public-video-thumbs` (migration 037).
  Admin đăng video mới: trình duyệt lấy khung hình ở giây thứ 1 và thời lượng từ file, tự lưu sau khi đăng.
  Video cũ: mục "Ảnh bìa cho video cũ" trong trang admin tạo hàng loạt.
- Ngày giờ ở thẻ video cố định múi giờ `Asia/Ho_Chi_Minh` để HTML server khớp với trình duyệt.

## Việc cần làm khi deploy
1. Chạy `supabase/migrations/037_public_video_seo.sql` trong Supabase SQL Editor.
2. Trên VPS, bật CORS cho thư mục video công khai (cần cho việc tạo ảnh bìa video cũ), rồi `sudo nginx -t && sudo systemctl reload nginx`:
   ```nginx
   location /public/ {
       # ... cấu hình hiện có ...
       add_header Access-Control-Allow-Origin "https://sonnestra.io.vn" always;  # thay bằng tên miền web thật
   }
   ```
3. Kiểm tra media server KHÔNG chặn Googlebot: `https://<media-domain>/robots.txt` không được `Disallow: /public/`,
   và nginx trả được `206 Partial Content` khi có header `Range` (Google cần để đọc video).
4. Deploy web, vào `/admin` → "Ảnh bìa cho video cũ" → "Tạo ảnh bìa".
5. Google Search Console: gửi `https://<domain>/video-sitemap.xml`, rồi dùng "Kiểm tra URL" cho một trang `/videos/<id>`
   để xem mục "Video" được nhận.

## Kiểm thử
- `tests/public-video-seo.test.ts`: link ảnh bìa, `toPublicVideo` tương thích ngược, thời lượng ISO 8601, cắt mô tả meta, JSON-LD an toàn.
- `tsc --noEmit` sạch, eslint không lỗi ở các file đã sửa.

---

# Đường dẫn có tên video và trình phát nhúng (v115)

## Đường dẫn chuẩn dạng `/videos/<slug>-<uuid>`
- Ví dụ: `/videos/meo-con-phi-hanh-gia-trong-tram-vu-tru-3f2a1b4c-...`. Từ khóa trong URL giúp xếp hạng và tăng tỷ lệ bấm.
- Slug lấy từ tiêu đề: bỏ dấu tiếng Việt, đ → d, tối đa 70 ký tự, cắt ở ranh giới từ (`videoSlug` trong `lib/public-videos/contract.ts`).
  Tiêu đề không có chữ Latin thì đường dẫn chỉ có UUID.
- Link cũ `/videos/<uuid>` và link có slug cũ (sau khi đổi tiêu đề) chuyển **301** sang đường dẫn chuẩn, giữ `?sort=&q=`.
  Mọi link đã chia sẻ vẫn chạy và Google chuyển toàn bộ giá trị sang URL mới.
- Canonical, hreflang, Open Graph, JSON-LD, video sitemap, lưới "Video khác" và thẻ video ở `/videos` đều dùng đường dẫn mới.
  Trình xem vuốt ngang cập nhật thanh địa chỉ theo đường dẫn có slug của video đang xem.
- Nút "Chia sẻ" sao chép link sạch (không kèm `?sort=&q=`), để lượt chia sẻ dồn về một URL.

## Trình phát nhúng `/embed/video/<uuid>`
- Trang chỉ có video, ảnh bìa và một dòng dẫn về trang gốc (mở tab mới). `noindex`, canonical trỏ về trang video.
- Khai báo trong `VideoObject.embedUrl` và `video:player_loc` của video sitemap.
- Nút "Nhúng vào web" trong trình xem: sao chép mã `<iframe>`. Mỗi site nhúng là một liên kết trỏ về Sonnestra.
- `next.config.ts`: trang nhúng không có `X-Frame-Options: DENY` và dùng `frame-ancestors *`; mọi trang khác giữ nguyên chặn iframe.
- Banner cookie không hiện trong trang nhúng (analytics giữ mặc định "denied").

## Kiểm thử
- Thêm vào `tests/public-video-seo.test.ts`: slug tiếng Việt, cắt slug dài, `videoPath`, `parseVideoSegment` (dạng cũ, dạng mới, chữ hoa, sai định dạng, mã hóa URL lỗi).

## Sau khi deploy
- Mở một link cũ `/videos/<uuid>`: phải chuyển 301 sang link có slug.
- Mở `/embed/video/<uuid>` trong một iframe trên site khác (ví dụ codepen.io): video phải phát được.
- Search Console → Sitemaps: gửi lại `video-sitemap.xml` để Google nhận URL mới.
