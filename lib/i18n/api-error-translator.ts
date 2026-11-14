'use client';

/**
 * Dịch thông báo lỗi của API sang tiếng Anh khi người dùng chọn EN.
 *
 * Máy chủ trả lỗi bằng tiếng Việt (log và mã lỗi vẫn giữ nguyên). Module này chỉ đổi trường
 * `error.message` của phản hồi lỗi từ /api/ ở phía trình duyệt, theo từ điển bên dưới.
 * Thông báo chưa có trong từ điển được giữ nguyên, nên không bao giờ mất thông tin.
 */

const EXACT: Record<string, string> = {
  'Tên hiển thị không được để trống.': 'Display name cannot be empty.',
  'Tên hiển thị tối đa 60 ký tự.': 'Display name can be at most 60 characters.',
  'Tên hiển thị cần ít nhất 2 ký tự.': 'Display name must be at least 2 characters.',
  'Lĩnh vực không được chọn trùng nhau.': 'Creative fields cannot be selected twice.',
  'Cần ít nhất 1 bộ đồ hoặc một graph lookbook': 'At least one outfit or a lookbook graph is required',
  'Tên khóa không hợp lệ': 'Invalid key name',
  'Ảnh vượt quá 10 MB': 'Image exceeds 10 MB',
  'Ảnh vượt quá 10MB': 'Image exceeds 10MB',
  'Trình duyệt chưa hỗ trợ giải nén gzip. Hãy dùng Chrome, Edge, Firefox hoặc Safari bản mới.':
    'This browser does not support gzip decompression. Please use the latest Chrome, Edge, Firefox or Safari.',
  'Trình duyệt này không hỗ trợ Web Worker nên không thể tạo giọng.': 'This browser does not support Web Workers, so voices cannot be generated.',
  'Trình duyệt chưa hỗ trợ DecompressionStream': 'This browser does not support DecompressionStream',
  'Không tìm thấy giọng': 'Voice not found',
  'Không tải được giọng': 'Could not load the voice',
  'Không tạo được giọng': 'Could not generate the voice',
  'Đã dừng tạo giọng': 'Voice generation stopped',
  'Không phải mảng .npy': 'Not a .npy array',
  'Header .npy không đọc được': 'Could not read the .npy header',
  'Mảng .npy theo thứ tự cột (Fortran) chưa được hỗ trợ': 'Column-major (Fortran) .npy arrays are not supported yet',
  'Không tải được danh sách giọng': 'Could not load the voice list',
  'Vui lòng cung cấp mã đơn hàng và lý do xác nhận': 'Please provide the order code and the confirmation reason',
  'Không tìm thấy đơn hàng': 'Order not found',
  'Không tìm thấy đơn hàng.': 'Order not found.',
  'Đơn hàng này đã được xác nhận thanh toán rồi': 'This order has already been confirmed as paid',
  'Đơn này đã được thanh toán rồi.': 'This order has already been paid.',
  'Không tìm thấy giao dịch.': 'Payment not found.',
  'Giao dịch này đã được ghép với đơn khác.': 'This payment has already been matched to another order.',
  'Đơn này không ở trạng thái có thể thanh toán.': 'This order is not in a payable state.',
  'Số tiền chuyển ít hơn số tiền của đơn. Không thể ghép.': 'The transferred amount is less than the order amount. Cannot match.',
  'Dữ liệu không đúng định dạng.': 'Data is not in the correct format.',
  'Dữ liệu không hợp lệ.': 'Invalid data.',
  'Dữ liệu không hợp lệ': 'Invalid data',
  'Không ghép được giao dịch.': 'Could not match the payment.',
  'Không ghép được giao dịch. Vui lòng thử lại.': 'Could not match the payment. Please try again.',
  'Lỗi ghép giao dịch': 'Payment matching error',
  'Dữ liệu điều chỉnh không hợp lệ': 'Invalid adjustment data',
  'Lỗi điều chỉnh credit': 'Credit adjustment error',
  'Lỗi tải dữ liệu quản trị': 'Error loading admin data',
  'Lỗi tải giao dịch': 'Error loading payments',
  'Lỗi xử lý xác nhận đơn': 'Error confirming the order',
  'Không tải được danh sách tác vụ. Xem log máy chủ để biết chi tiết.': 'Could not load the job list. Check the server log for details.',
  'Không tìm thấy tác vụ video này': 'This video job could not be found',
  'Bạn không có quyền truy cập tác vụ này': 'You do not have access to this job',
  'Lỗi khi lấy thông tin tác vụ': 'Error loading job details',
  'Không thể hủy tác vụ': 'Could not cancel the job',
  'Đã hủy tác vụ trong hàng đợi và hoàn lại credit thành công': 'Job cancelled from the queue and credits refunded',
  'Không tìm thấy video này': 'Video not found',
  'Video chưa sẵn sàng': 'Video is not ready yet',
  'Lỗi phục vụ video': 'Video serving error',
  'Vui lòng xác nhận email của bạn trước khi dùng bản miễn phí.': 'Please confirm your email before using the free plan.',
  'Không tải được số lượt còn lại.': 'Could not load remaining quota.',
  'Bạn thao tác quá nhanh. Vui lòng đợi một chút rồi thử lại.': 'You are acting too quickly. Please wait a moment and try again.',
  'Không thể xác nhận lượt miễn phí. Vui lòng thử lại.': 'Could not confirm your free quota. Please try again.',
  'Bạn tạo đơn quá nhanh (tối đa 5 đơn mỗi phút). Vui lòng thử lại sau ít phút.': 'You are creating orders too quickly (max 5 per minute). Please try again in a few minutes.',
  'Tài khoản của bạn đã sử dụng gói dùng thử trước đó. Mỗi tài khoản chỉ được mua gói dùng thử 1 lần duy nhất.':
    'This account has already used the trial pack. Each account can buy the trial pack only once.',
  'Gói credit không hợp lệ': 'Invalid credit pack',
  'Không tìm thấy hồ sơ. Vui lòng đăng xuất rồi đăng nhập lại.': 'Profile not found. Please sign out and sign in again.',
  'Không tải được hồ sơ. Vui lòng thử lại.': 'Could not load your profile. Please try again.',
  'Không tải được hồ sơ.': 'Could not load your profile.',
  'Bạn cập nhật quá nhanh. Vui lòng thử lại sau ít phút.': 'You are updating too quickly. Please try again in a few minutes.',
  'Dữ liệu gửi lên không đúng định dạng.': 'The submitted data is not in the correct format.',
  'Không lưu được thay đổi. Vui lòng thử lại.': 'Could not save changes. Please try again.',
  'Không lưu được thay đổi.': 'Could not save changes.',
  'Ảnh vượt quá 10MB': 'Image exceeds 10MB',
  'Bạn tải ảnh quá nhanh. Vui lòng đợi một chút.': 'You are uploading too quickly. Please wait a moment.',
  'Không chuẩn bị được việc tải ảnh lên. Vui lòng thử lại.': 'Could not prepare the image upload. Please try again.',
  'Không tải được danh sách API key.': 'Could not load the API key list.',
  'Tạo API key quá nhanh. Vui lòng thử lại sau ít phút.': 'Creating API keys too quickly. Please try again in a few minutes.',
  'Tên khóa không hợp lệ': 'Invalid key name',
  'Không tạo được API key.': 'Could not create the API key.',
  'Không tìm thấy API key này.': 'API key not found.',
  'Không thu hồi được API key.': 'Could not revoke the API key.',
  'Không tải được số dư token.': 'Could not load token balance.',
  'Không tìm thấy lookbook này': 'Lookbook not found',
  'Bạn không có quyền xem lookbook này': 'You do not have access to this lookbook',
  'Bạn không có quyền với lookbook này': 'You do not have access to this lookbook',
  'Hãy đợi lookbook tạo xong ảnh rồi mới dựng phim.': 'Wait until the lookbook has finished generating images before building the film.',
  'Lookbook chưa có node Tạo video nào.': 'The lookbook has no video node yet.',
  'Không có ảnh nào để dựng phim.': 'There are no images to build a film from.',
  'Lookbook này đã có yêu cầu dựng phim.': 'This lookbook already has a film request.',
  'Không gửi được yêu cầu dựng phim.': 'Could not send the film request.',
  'Không trừ được token dựng phim.': 'Could not deduct tokens for the film.',
  'Chưa kết nối được hệ thống dựng phim. Vui lòng thử lại sau.': 'Could not connect to the film system yet. Please try again later.',
  'Không thể tạo đơn hàng': 'Could not create the order',
  'Không tải được kết quả': 'Could not load the result',
  'Không tạo được tác vụ.': 'Could not create the job.',
  'Không thể tạo tác vụ video.': 'Could not create the video job.',
  'Không thể hủy tác vụ này.': 'Could not cancel this job.',
  'Không tạo được kịch bản.': 'Could not create the script.',
  'Không tạo được ảnh. Thử lại sau.': 'Could not create the image. Please try again later.',
  'Không tải được danh sách.': 'Could not load the list.',
  'Không tải được ảnh tham chiếu.': 'Could not load the reference images.',
  'Không thể bắt đầu tạo video.': 'Could not start the video.',
  'Không thể bắt đầu tạo ảnh.': 'Could not start the image.',
  'Không tạo được giọng': 'Could not generate the voice',
  'Lỗi kết nối máy chủ.': 'Server connection error.',
  'Lỗi kết nối khi tải dữ liệu tác vụ': 'Connection error while loading job data',
  'Lỗi khi khởi tạo video': 'Error creating the video',
  'Lỗi khi tải danh sách tác vụ': 'Error loading the job list',
  'Lỗi tạo đơn hàng': 'Error creating the order',
  'Lỗi lấy danh sách đơn hàng': 'Error loading the order list',
  'Lỗi kiểm tra trạng thái': 'Error checking the status',
  'Lỗi khi tải danh sách': 'Error loading the list',
  'Không tải được hồ sơ': 'Could not load your profile',
  'Chỉ nhận file ảnh (JPG, PNG, WEBP).': 'Only image files are accepted (JPG, PNG, WEBP).',
  'Ảnh tối đa 10 MB.': 'Images must be 10 MB or smaller.',
  'Đã có lỗi xảy ra. Vui lòng thử lại.': 'Something went wrong. Please try again.',
  'Đã có lỗi xảy ra.': 'Something went wrong.',
  'Thiếu thông tin': 'Missing information',
  'Không tìm thấy': 'Not found',
  'Không có quyền truy cập': 'Access denied',
  'Yêu cầu không hợp lệ': 'Invalid request',
  'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.': 'Your session has expired. Please sign in again.',
  'Vui lòng đăng nhập để tiếp tục.': 'Please sign in to continue.',
};

/** Thông báo có số liệu: giữ phần số, dịch phần chữ. */
const PATTERNS: Array<[RegExp, (m: RegExpMatchArray) => string]> = [
  [/^Giới thiệu tối đa (\d+) ký tự\.$/, (m) => `Bio can be at most ${m[1]} characters.`],
  [/^Chọn tối đa (\d+) lĩnh vực\.$/, (m) => `You can select at most ${m[1]} creative fields.`],
  [/^Không tải được (.+) \(HTTP (\d+)\)$/, (m) => `Could not download ${m[1]} (HTTP ${m[2]})`],
  [/^Không tải được danh sách giọng \((\d+)\)$/, (m) => `Could not load the voice list (${m[1]})`],
  [/^Không khởi tạo được sea-g2p \(mã (-?\d+)\): (.*)$/, (m) => `Could not initialize sea-g2p (code ${m[1]}): ${m[2]}`],
  [/^sea-g2p lỗi: (.*)$/, (m) => `sea-g2p error: ${m[1]}`],
  [/^punc_norm lỗi: (.*)$/, (m) => `punc_norm error: ${m[1]}`],
  [/^File npz không hợp lệ \((.*)\)$/, (m) => `Invalid npz file (${m[1]})`],
  [/^Phương thức nén (\d+) chưa được hỗ trợ$/, (m) => `Compression method ${m[1]} is not supported`],
  [/^Kiểu dữ liệu \.npy (.+) chưa được hỗ trợ$/, (m) => `.npy data type ${m[1]} is not supported`],
  [/^(\S+) có (\d+) chiều, cần (\d+)$/, (m) => `${m[1]} has ${m[2]} dimensions, expected ${m[3]}`],
  [/^Bạn đang tạo tác vụ quá nhanh\. Vui lòng đợi (\d+) giây\.$/, (m) => `You are creating jobs too quickly. Please wait ${m[1]} seconds.`],
  [/^Bạn thao tác quá nhanh\. Vui lòng đợi (\d+) giây\.$/, (m) => `You are acting too quickly. Please wait ${m[1]} seconds.`],
  [/^Vui lòng đợi (\d+) giây\.$/, (m) => `Please wait ${m[1]} seconds.`],
  [/^Mỗi tài khoản tối đa (\d+) API key đang dùng\. Hãy thu hồi bớt khóa cũ\.$/, (m) => `Each account can have at most ${m[1]} active API keys. Please revoke an old key first.`],
  [/^Không đủ token để dựng phim \(cần (\d+) token\)\. Vui lòng nạp thêm\.$/, (m) => `Not enough tokens to build the film (${m[1]} tokens needed). Please top up.`],
  [/^Bạn đã dùng hết (\d+) lượt (tạo ảnh )?miễn phí hôm nay\. Lượt mới được cấp vào 00:00 giờ Việt Nam\.$/, (m) =>
    `You have used all ${m[1]} free ${m[2] ? 'image ' : ''}uses today. New quota is granted at 00:00 Vietnam time.`],
];

export function translateApiMessage(message: string): string {
  if (EXACT[message]) return EXACT[message];
  for (const [re, fn] of PATTERNS) {
    const m = message.match(re);
    if (m) return fn(m);
  }
  return message;
}

let currentEn = false;
let installed = false;

/** Gọi khi ngôn ngữ thay đổi hoặc khi render lần đầu. Idempotent. */
export function installApiErrorTranslation(en: boolean) {
  currentEn = en;
  if (installed || typeof window === 'undefined') return;
  installed = true;

  const originalFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const response = await originalFetch(input, init);
    if (!currentEn || response.ok) return response;

    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const sameApi = url.startsWith('/api/') || url.startsWith(window.location.origin + '/api/');
    if (!sameApi || !response.headers.get('content-type')?.includes('application/json')) return response;

    const body = await response.clone().json().catch(() => null);
    const message = body?.error?.message;
    if (typeof message !== 'string') return response;

    const translated = { ...body, error: { ...body.error, message: translateApiMessage(message) } };
    return new Response(JSON.stringify(translated), {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
  };
}
