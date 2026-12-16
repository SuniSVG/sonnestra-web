# Hồng Quả page: upgrade

- `lib/hongguo/format.ts` (new): `formatDuration` (m:ss / h:mm:ss) and `formatApproxTotal`.
- `lib/hongguo/catalog.ts`: `HongguoItem.epDurationSec` read from the source when present
  (tries several field names; values in ms are converted; 0 when unknown).
- `app/hongguo/page.tsx`:
  - Each title shows episode count, per-episode duration and approximate total in a meta line.
  - Duration badge at bottom-left of the poster when known.
  - Sticky section nav with per-section counts.
- Playback is still on the official Hongguo site. No video is embedded or hosted.
- Open item: the exact duration field name in Hongguo's JSON is unverified. Until confirmed,
  duration only shows if the source provides it.

## Episode list
- `EpisodeList` in `app/hongguo/page.tsx`: collapsible numbered list (1..episodeCount) per title.
  Each number links to the official title page. No video is embedded or hosted.

## Detail page
- `app/hongguo/[id]/page.tsx` (new): per-title page with poster, score, episode count,
  per-episode and approximate total duration, tags, synopsis, a "watch on official site"
  button and a numbered episode grid that opens the official page. No video is embedded.
- `findSeries` in `lib/hongguo/catalog.ts` looks a title up by id in the configured sections.
- List cards now link to `/hongguo/<id>` instead of the external site.
- Not shown: cast, release date, hot score and reviews, because the list data does not include them.

## Đọc từ Supabase (v9)
- Trang `/hongguo` và `/hongguo/[id]` không còn gọi hongguoduanju.com khi người dùng mở trang.
  Dữ liệu đọc từ bảng `hongguo_series`, do VPS đồng bộ mỗi 6 giờ.
- `lib/hongguo/store.ts` (mới): đọc danh sách, tìm phim theo id và trạng thái đồng bộ.
- Đã xóa `lib/hongguo/catalog.ts` và `lib/hongguo/translate.ts`. Việc lấy và dịch dữ liệu chuyển sang VPS.
- Trang hiện thời gian cập nhật gần nhất. Vẫn không có video.

## Đưa vào khung ứng dụng (v10)
- Trang `/hongguo` và `/hongguo/[id]` chuyển vào group `app/(app)`, dùng chung thanh bên và thanh trên như các trang khác (ví dụ Artes 1.0, Video công khai).
- Bỏ Navbar và Footer riêng. Nền và tiêu đề theo `/videos`.
- Bật lại index cho hai trang (layout `(app)` mặc định chặn lập chỉ mục).

## Danh sách đầy đủ (v11)
- `loadSeriesBySection` đọc hết mọi dòng theo trang 1000 (giới hạn mặc định của Supabase).

## Hiển thị tiếng Trung khi chưa dịch (v14)
- `lib/hongguo/store.ts`: thẻ (tags) được dịch từng cái. Thẻ chưa dịch hiện chữ gốc, không còn chip trống.
- Tên cột khớp với VPS v0.7.4: `description` và `description_vi` (trước đây VPS ghi `desc`).
- Tiêu đề, mô tả chưa dịch vẫn hiện tiếng Trung gốc, trang không bị lỗi.

## Preload ảnh bìa và cache HTML (v15)
- `lib/hongguo/preload.ts` (mới): `primeCovers` preconnect tới máy chủ ảnh bìa và preload 6 ảnh đầu với `fetchPriority="high"`.
  Dùng ở trang danh sách (mục đầu tiên) và trang chi tiết.
- Ảnh bìa 6 phim đầu của mục đầu tiên tải eager; phần còn lại vẫn lazy.
- Cache HTML: `revalidate = 900` trước đây không có tác dụng vì trang gọi `headers()` (qua `getLocale`), nên là trang động.
  Đã bỏ khai báo này và thay bằng `Cache-Control: public, s-maxage=900, stale-while-revalidate=86400` cho `/hongguo`, `/en/hongguo`, `/zh/hongguo` (trong `next.config.ts`).
- `middleware.ts`, chỉ với đường dẫn /hongguo: không `Vary: Cookie`, không chuyển hướng theo cookie ngôn ngữ.
  Với các trang khác: cookie `sn_locale` chỉ được ghi khi giá trị thay đổi (ít `Set-Cookie` hơn).
- Đánh đổi: người dùng đã chọn tiếng Anh/Trung nhưng mở `/hongguo` (không tiền tố) sẽ không bị chuyển sang `/en/hongguo` tự động.
  Liên kết trong trang vẫn giữ đúng ngôn ngữ.

## Tải theo lượt 50 phim (v16)
- `lib/hongguo/store.ts`: `loadSectionPages` thay cho `loadSeriesBySection`. Mỗi mục chỉ truy vấn `limit` phim đầu
  (sắp theo số tập giảm dần) và lấy tổng số bằng `count: exact`. Không còn đọc cả bảng.
- `lib/hongguo/format.ts`: `PAGE_STEP = 50`, `MAX_LIMIT = 500`, `clampLimit` đọc `?n=` thành bội của 50.
- Trang `/hongguo`: mỗi mục hiện 50 phim, hiển thị "Hiển thị X / Y phim". Nút "Xem thêm 50 phim mỗi mục" dùng `?n=` tăng dần.
  URL có tham số nên CDN cache riêng từng mức.

## Cuộn vô hạn và skeleton (v17)
- Bỏ nút "Xem thêm" và tham số `?n=`. Trang đầu render 50 phim mỗi mục. Cuộn gần cuối mục thì tải thêm 50 phim.
- `components/hongguo/HongguoSection.tsx` (client): IntersectionObserver với `rootMargin` 600px. Observer tạo lại sau mỗi lần tải nên điểm cuối vẫn đang gần màn hình thì lượt kế tiếp chạy ngay.
  Khi lỗi có nút "Tải lại phần còn lại".
- `app/api/hongguo/route.ts`: `GET /api/hongguo?section=&locale=&offset=&limit=` (limit tối đa 50). Cache CDN 15 phút.
- `components/hongguo/HongguoCards.tsx`: thẻ phim và `PosterSkeleton` (tách từ trang).
- `app/(app)/hongguo/loading.tsx`: skeleton hiện ngay khi trang đang tải, trước khi danh sách xuất hiện.
- Skeleton 6 thẻ hiện ở cuối mục trong lúc tải thêm.
- `middleware.ts` và `next.config.ts`: `/api/hongguo` cũng không có `Vary: Cookie` và có Cache-Control giống trang.
