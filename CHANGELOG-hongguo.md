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

## Tìm kiếm theo tên (v18)
- Ô tìm kiếm trên `/hongguo` (`components/hongguo/HongguoSearch.tsx`, client). Gõ được tìm theo tên, debounce 300 ms.
  Khi có từ khóa, kết quả thay các mục bằng một lưới phim, có cuộn để tải thêm như các mục. Xóa từ khóa (nút ×, phím Esc) thì hiện lại các mục.
- Từ khóa lưu trên URL (`/hongguo?q=...`, dùng replaceState) nên tải lại hoặc quay lại vẫn giữ kết quả, và đường dẫn có thể chia sẻ.
- `app/api/hongguo/route.ts`: thêm `?q=` (không cần `section`). Gọi `searchSeries` trong `lib/hongguo/store.ts`,
  tìm trên `title` và `title_vi` (ilike, không phân biệt hoa thường) trên toàn bảng `hongguo_series`.
- `normalizeSearchQuery` trong `lib/hongguo/format.ts`: bỏ ký tự đặc biệt của cú pháp lọc PostgREST và wildcard, cắt tối đa 60 ký tự.
- Test: `tests/hongguo-search.test.ts`.
- Giới hạn hiện tại:
  - Không khớp không dấu: gõ "tong tai" không tìm ra "Tổng tài". Muốn có cần bật extension `unaccent` trên Supabase và đổi bộ lọc.
  - Chỉ tìm theo tên. Không tìm theo thẻ (tags) hay mô tả.
- Cache: `/api/hongguo` vẫn dùng `s-maxage=900` theo từng URL, nên mỗi từ khóa được CDN cache riêng. HTML của trang không đổi theo `q`.

## Skeleton khi server không đọc được dữ liệu (v19)
- Trước đây khi `loadSectionPages` lỗi, trang hiện "Chưa đọc được dữ liệu. Thử lại sau.".
- Giờ mỗi mục vẫn render skeleton. `HongguoSection` có prop `deferred`: mục tự gọi `/api/hongguo` để lấy trang đầu ở trình duyệt.
  Lỗi thì thử lại với độ trễ tăng dần (2 s, 4 s, ... tối đa 30 s) và skeleton vẫn hiện.
- `app/(app)/hongguo/page.tsx`: bỏ nhánh thông báo lỗi. Thanh mục và tìm kiếm vẫn hiển thị.

## Cache dữ liệu trang (v20)
- Nguyên nhân chậm: trang gọi `headers()` nên là trang động. Mỗi lượt mở trang chạy 7 truy vấn mục (có `count: exact`) và 1 truy vấn trạng thái đồng bộ, rồi mới trả HTML.
- `lib/hongguo/store.ts`: `loadSectionPagesCached` và `getSyncStatusCached` bọc bằng `unstable_cache`, giữ 15 phút (`revalidate: 900`). Lỗi không được cache.
- `app/(app)/hongguo/page.tsx` dùng bản có cache.

## Giảm còn 20 phim mỗi thể loại (v21)
- `lib/hongguo/format.ts`: `PAGE_STEP` từ 50 xuống 20. Áp dụng cho lượt tải đầu của mỗi mục, lượt tải thêm khi cuộn, tìm kiếm và giới hạn của API.

## Sửa lỗi build (v22)
- `app/(app)/hongguo/page.tsx`: kiểu của `bySection` vẫn tham chiếu `loadSectionPages` sau khi import đổi sang `loadSectionPagesCached` (v20), gây lỗi `Cannot find name 'loadSectionPages'` khi build trên Netlify. Đã sửa.

## Sửa truy vấn lọc theo mục (v23)
- `lib/hongguo/store.ts` (`loadSectionItems`): đổi `.contains('sections', JSON.stringify([slug]))` thành `.contains('sections', [slug])`.
  Chuỗi JSON bị supabase-js ghép thành `cs.["slug"]`, PostgREST không hiểu cú pháp mảng nên trả lỗi. API trả 500 và trang hiện "Chưa đọc được dữ liệu".
  Lỗi này có từ trước các thay đổi về tìm kiếm và cache, không phải do cấu hình môi trường.

## Sửa lỗi render server sau khi cache (v24)
- v20 cache kết quả `loadSectionPages` (một `Map`) bằng `unstable_cache`. Cache lưu bằng JSON nên `Map` biến thành `{}`,
  đọc lại thì `bySection.get(...)` lỗi và trang báo "An error occurred in the Server Components render".
- `lib/hongguo/store.ts`: `loadSectionPagesCached` cache mảng cặp `[slug, page]` và dựng lại `Map` bên ngoài cache.

## Sửa lỗi hydration React #418 (v25)
- `components/hongguo/HongguoCards.tsx`: `PosterCard` bọc toàn bộ thẻ trong `<Link>`, bên trong có `EpisodeList` chứa các `<a>` đánh số tập.
  `<a>` lồng trong `<a>` không hợp lệ. Trình duyệt tự sửa DOM khi parse HTML từ server nên React báo lỗi #418 (hydration mismatch).
  Giờ link chỉ bao poster và tiêu đề, danh sách tập nằm ngoài link.

## Hiển thị song ngữ trên thẻ phim (v26)
- `lib/hongguo/store.ts`: `HongguoItem` có thêm `titleOriginal` và `tagsOriginal` (tên và thẻ gốc tiếng Trung).
- `components/hongguo/HongguoCards.tsx`: thẻ phim hiện tên tiếng Việt, tên gốc tiếng Trung ngay dưới. Mỗi thẻ thể loại hiện dạng "Việt · 中文".
  Cache cũ có thể thiếu trường mới nên mọi chỗ dùng đều kiểm tra trước.

## Rút ngắn cache CDN (v27)
- Phát hiện: CDN trả bản `/api/hongguo` đã cũ 82 phút (header `age: 4948`, `ttl` âm). Cấu hình cũ `s-maxage=900, stale-while-revalidate=86400` cho phép dùng bản cũ tới một ngày, nên số tập đã đồng bộ không hiện ra trên web.
- `next.config.ts` (mọi đường dẫn /hongguo và /api/hongguo) và `app/api/hongguo/route.ts`: đổi thành `s-maxage=300, stale-while-revalidate=60`.
