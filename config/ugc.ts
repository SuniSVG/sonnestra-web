// Cấu hình AI UGC: thư viện prompt, kiểu chuyển cảnh, hàng đợi và giới hạn gửi lên VPS.
// File này nằm trong mã trình duyệt nên KHÔNG chứa khóa hay địa chỉ VPS. Khóa VPS chỉ đọc ở máy chủ (lib/ugc/vps.ts).

export const UGC_CATEGORIES = [
  { id: 'beauty', vi: 'Làm đẹp', en: 'Beauty' },
  { id: 'food', vi: 'Đồ ăn - uống', en: 'Food & drink' },
  { id: 'fashion', vi: 'Thời trang', en: 'Fashion' },
  { id: 'home', vi: 'Nhà cửa', en: 'Home' },
  { id: 'tech', vi: 'Công nghệ', en: 'Tech' },
  { id: 'baby', vi: 'Mẹ & bé', en: 'Mom & baby' },
  { id: 'pet', vi: 'Thú cưng', en: 'Pets' },
] as const;

export type UgcCategory = (typeof UGC_CATEGORIES)[number]['id'];

export const UGC_DURATIONS = [5, 10, 15, 20] as const;
export type UgcDuration = (typeof UGC_DURATIONS)[number];

export interface UgcPromptItem {
  id: string;
  category: UgcCategory;
  title: string;
  durationSec: UgcDuration;
  /** Mô tả cảnh chính. Phần phong cách chung được nối thêm khi tạo prompt đầy đủ. */
  scene: string;
}

/** Phong cách chung: video kiểu người dùng thật, không logo, không chữ chèn. */
export const UGC_STYLE_SUFFIX =
  'Quay cầm tay kiểu người dùng thật, ánh sáng tự nhiên, khung dọc 9:16, không logo, không chữ chèn trên hình.';

export const UGC_PROMPTS: UgcPromptItem[] = [
  // Làm đẹp
  { id: 'ugc-01', category: 'beauty', title: 'Serum dưỡng ẩm buổi sáng', durationSec: 15, scene: 'Cô gái thoa serum lên má trước gương, kể da mềm hơn sau một tuần dùng.' },
  { id: 'ugc-02', category: 'beauty', title: 'Son lì bền màu', durationSec: 10, scene: 'Người mẫu thoa son lì, cười nhẹ rồi đưa môi gần camera để thấy màu lên thật.' },
  { id: 'ugc-03', category: 'beauty', title: 'Kem chống nắng không bết', durationSec: 15, scene: 'Thoa kem chống nắng ra tay, xoa đều, nói không bị bết khi đi nắng cả buổi.' },
  { id: 'ugc-04', category: 'beauty', title: 'Dầu gội giảm rụng tóc', durationSec: 20, scene: 'Vò tóc đầy bọt trong phòng tắm, đưa lọn tóc cho camera xem và nói về cảm giác chắc tóc hơn.' },
  { id: 'ugc-05', category: 'beauty', title: 'Nước hoa nhẹ đi làm', durationSec: 10, scene: 'Xịt nước hoa vào cổ tay rồi đưa lên mũi, nói mùi nhẹ, hợp đi làm.' },
  { id: 'ugc-06', category: 'beauty', title: 'Tẩy trang dịu nhẹ', durationSec: 15, scene: 'Thấm tẩy trang lên bông, lau mắt và môi, cho camera thấy bông sạch màu trang điểm.' },
  { id: 'ugc-07', category: 'beauty', title: 'Mặt nạ đất sét', durationSec: 10, scene: 'Đắp mặt nạ đất sét, ngồi chờ khô rồi rửa đi, nói da sáng và se khít lỗ chân lông hơn.' },
  { id: 'ugc-08', category: 'beauty', title: 'Kem dưỡng mắt dân văn phòng', durationSec: 15, scene: 'Ngồi trước máy tính, chấm kem dưới mắt, nói về quầng thâm sau nhiều giờ làm việc.' },
  // Đồ ăn - uống
  { id: 'ugc-09', category: 'food', title: 'Cà phê hòa tan ít đường', durationSec: 10, scene: 'Pha ly cà phê nóng, khuấy nhẹ, nhấp một ngụm và nói vị vừa, ít đường.' },
  { id: 'ugc-10', category: 'food', title: 'Snack rong biển giòn', durationSec: 10, scene: 'Bóc gói snack, bẻ một miếng cho camera nghe tiếng giòn, rồi cười nói rất nghiện.' },
  { id: 'ugc-11', category: 'food', title: 'Mì tôm hải sản', durationSec: 15, scene: 'Xé gói mì, cho vào tô nước sôi, đậy nắp đợi ba phút rồi gắp thử một đũa.' },
  { id: 'ugc-12', category: 'food', title: 'Trà thảo mộc buổi tối', durationSec: 15, scene: 'Rót trà thảo mộc vào ly, để hơi bốc lên, nói uống trước khi ngủ thấy thư giãn.' },
  { id: 'ugc-13', category: 'food', title: 'Trái cây sấy không đường', durationSec: 10, scene: 'Lấy vài miếng trái cây sấy từ túi, đưa cho camera, nói không đường và ăn vặt được.' },
  { id: 'ugc-14', category: 'food', title: 'Bánh bông lan buổi chiều', durationSec: 15, scene: 'Cắt miếng bánh bông lan trên đĩa, đặt cạnh ly trà, nói mềm và không ngọt gắt.' },
  { id: 'ugc-15', category: 'food', title: 'Gia vị nêm sẵn', durationSec: 10, scene: 'Mở gói gia vị, rắc vào nồi canh đang nấu, nếm thử và gật đầu hài lòng.' },
  { id: 'ugc-16', category: 'food', title: 'Nước ép đóng chai', durationSec: 15, scene: 'Lắc chai nước ép, mở nắp, rót ra ly đá và uống một hơi, nói vị tươi.' },
  // Thời trang
  { id: 'ugc-17', category: 'fashion', title: 'Váy midi đi biển', durationSec: 15, scene: 'Xoay một vòng nhẹ trên bãi biển với váy midi, chỉnh lại vạt váy và nói chất vải mát.' },
  { id: 'ugc-18', category: 'fashion', title: 'Sneaker đi cả ngày', durationSec: 15, scene: 'Buộc dây giày, đi bộ vài bước trên phố, nói đế êm và đi lâu không mỏi chân.' },
  { id: 'ugc-19', category: 'fashion', title: 'Túi tote đựng laptop', durationSec: 10, scene: 'Bỏ laptop và sách vào túi tote, kéo khóa, cho camera thấy túi vẫn còn chỗ.' },
  { id: 'ugc-20', category: 'fashion', title: 'Kính râm chống UV', durationSec: 10, scene: 'Đeo kính râm đứng dưới nắng, quay sang camera cười và nói tròng kính chống tia UV.' },
  { id: 'ugc-21', category: 'fashion', title: 'Áo sơ mi linen', durationSec: 15, scene: 'Xắn tay áo sơ mi linen, sờ vạt áo cho camera thấy chất vải, nói mặc mát và ít nhăn.' },
  { id: 'ugc-22', category: 'fashion', title: 'Áo khoác gió mỏng', durationSec: 10, scene: 'Khoác áo gió lên người, kéo khóa, nói gọn nhẹ, bỏ vào túi được.' },
  { id: 'ugc-23', category: 'fashion', title: 'Mũ bucket', durationSec: 10, scene: 'Đội mũ bucket, chỉnh vành trước gương, nói mũ che nắng tốt và dễ phối đồ.' },
  { id: 'ugc-24', category: 'fashion', title: 'Tất thể thao cổ ngắn', durationSec: 10, scene: 'Kéo tất thể thao lên chân, đi giày chạy vài bước, nói ôm chân và thoáng.' },
  // Nhà cửa
  { id: 'ugc-25', category: 'home', title: 'Cây lau nhà tự vắt', durationSec: 20, scene: 'Lau sàn nhà bếp, ấn đầu lau để vắt nước, cho camera thấy sàn sạch và khô nhanh.' },
  { id: 'ugc-26', category: 'home', title: 'Dao bếp thép không gỉ', durationSec: 15, scene: 'Thái rau củ trên thớt, cho camera thấy lát mỏng đều, nói dao sắc và dễ rửa.' },
  { id: 'ugc-27', category: 'home', title: 'Đèn ngủ cảm ứng', durationSec: 15, scene: 'Chạm nhẹ vào đèn ngủ trong phòng tối, đèn sáng dịu, chạm lần nữa thì tắt.' },
  { id: 'ugc-28', category: 'home', title: 'Gối ôm ngủ ngon', durationSec: 15, scene: 'Ôm gối nằm xuống giường, xoay người thử, nói gối đỡ cổ và ôm vừa tay.' },
  { id: 'ugc-29', category: 'home', title: 'Hộp đựng tiết kiệm chỗ', durationSec: 15, scene: 'Xếp đồ vào hộp trong tủ, đóng nắp lại, cho camera thấy tủ gọn gàng hơn hẳn.' },
  { id: 'ugc-30', category: 'home', title: 'Nước lau kính', durationSec: 10, scene: 'Xịt nước lau kính lên cửa sổ, lau bằng khăn, cho camera thấy kính trong không vệt.' },
  { id: 'ugc-31', category: 'home', title: 'Khăn tắm cotton', durationSec: 10, scene: 'Quấn khăn tắm quanh người sau khi tắm, sờ vải và nói thấm nhanh, mềm.' },
  { id: 'ugc-32', category: 'home', title: 'Quạt mini để bàn', durationSec: 10, scene: 'Bật quạt mini đặt trên bàn học, đưa tay hứng gió và nói êm, mang đi được.' },
  // Công nghệ
  { id: 'ugc-33', category: 'tech', title: 'Tai nghe chống ồn', durationSec: 15, scene: 'Đeo tai nghe vào, bật chế độ chống ồn giữa quán đông, nói tiếng xung quanh gần như biến mất.' },
  { id: 'ugc-34', category: 'tech', title: 'Ốp lưng chống sốc', durationSec: 10, scene: 'Lắp ốp vào điện thoại, thả nhẹ từ tay xuống bàn, nhặt lên cho camera thấy máy vẫn ổn.' },
  { id: 'ugc-35', category: 'tech', title: 'Sạc dự phòng 20000mAh', durationSec: 15, scene: 'Cắm sạc dự phòng vào điện thoại đang hết pin, cho camera thấy pin tăng dần và nói đủ dùng cả ngày.' },
  { id: 'ugc-36', category: 'tech', title: 'Củ sạc nhanh 65W', durationSec: 10, scene: 'Cắm củ sạc vào ổ, nối cáp vào laptop, cho camera thấy phần trăm pin tăng nhanh.' },
  { id: 'ugc-37', category: 'tech', title: 'Đồng hồ theo dõi giấc ngủ', durationSec: 20, scene: 'Đeo đồng hồ buổi sáng, mở app xem thời lượng ngủ, nói số liệu giúp hiểu giấc ngủ hơn.' },
  { id: 'ugc-38', category: 'tech', title: 'Bàn phím cơ mini', durationSec: 15, scene: 'Gõ vài câu trên bàn phím cơ mini, nghe tiếng gõ rõ, nói gọn và đẹp trên bàn làm việc.' },
  { id: 'ugc-39', category: 'tech', title: 'Webcam học online', durationSec: 10, scene: 'Ngồi trước webcam, bật lên, cho camera thấy hình rõ nét trong phòng hơi tối.' },
  { id: 'ugc-40', category: 'tech', title: 'Loa bluetooth bỏ túi', durationSec: 10, scene: 'Đặt loa nhỏ lên bàn dã ngoại, bật nhạc, nói bass đủ đầy so với kích thước.' },
  // Mẹ & bé
  { id: 'ugc-41', category: 'baby', title: 'Bỉm ôm sát không hằn', durationSec: 15, scene: 'Mặc bỉm cho bé trên giường, dán khóa chắc, nói ôm sát và không hằn đỏ.' },
  { id: 'ugc-42', category: 'baby', title: 'Sữa tắm gội cho bé', durationSec: 10, scene: 'Mẹ nhỏ sữa tắm lên tay, xoa bọt cho bé trong chậu tắm, nói dịu nhẹ với da bé.' },
  { id: 'ugc-43', category: 'baby', title: 'Xe đẩy gấp gọn', durationSec: 20, scene: 'Gấp xe đẩy một tay trước cửa, cho camera thấy gọn nhanh, cất vào cốp xe.' },
  { id: 'ugc-44', category: 'baby', title: 'Đồ chơi xếp hình', durationSec: 15, scene: 'Bé xếp các khối hình lên sàn, mẹ đưa camera xem và nói bé thích và chơi lâu.' },
  { id: 'ugc-45', category: 'baby', title: 'Bình sữa chống sặc', durationSec: 15, scene: 'Lắp núm bình, rót sữa ấm, lắc nhẹ cho camera thấy sữa không bọt nhiều.' },
  { id: 'ugc-46', category: 'baby', title: 'Kem dưỡng da cho bé', durationSec: 10, scene: 'Chấm kem lên má bé, xoa đều, nói kem thấm nhanh và không nhờn dính.' },
  { id: 'ugc-47', category: 'baby', title: 'Chăn muslin cho bé', durationSec: 10, scene: 'Trải chăn muslin lên nôi, sờ vải cho camera thấy mềm, thoáng và dễ giặt.' },
  { id: 'ugc-48', category: 'baby', title: 'Yếm ăn tự đặt', durationSec: 10, scene: 'Đeo yếm cho bé ngồi ăn, lau miệng cho bé, cho camera thấy yếm giữ sạch quần áo.' },
  // Thú cưng
  { id: 'ugc-49', category: 'pet', title: 'Thức ăn hạt cho mèo', durationSec: 15, scene: 'Đổ hạt vào bát, mèo chạy tới ăn, chủ nhân cười và nói mèo ăn ngon và khỏe.' },
  { id: 'ugc-50', category: 'pet', title: 'Đồ chơi cắn cho chó', durationSec: 10, scene: 'Ném đồ chơi cho chó đuổi theo, chó ngậm về, nói đồ chơi bền và chó thích.' },
  { id: 'ugc-51', category: 'pet', title: 'Nệm nằm cho thú cưng', durationSec: 15, scene: 'Đặt nệm lên sàn, chú chó nhảy vào nằm xuống, chủ nói nệm êm và dễ giặt.' },
  { id: 'ugc-52', category: 'pet', title: 'Cát vệ sinh cho mèo', durationSec: 15, scene: 'Đổ cát vào khay, mèo vào dùng, chủ cho camera thấy cát vón nhanh và ít bụi.' },
  { id: 'ugc-53', category: 'pet', title: 'Dây dắt chó chắc chắn', durationSec: 10, scene: 'Gắn dây dắt vào vòng cổ chó, dắt đi dạo, nói khóa chắc và dây nhẹ.' },
  { id: 'ugc-54', category: 'pet', title: 'Sữa tắm cho chó', durationSec: 15, scene: 'Xả nước và xoa bọt cho chó trong nhà tắm, lau khô, nói lông mềm và ít mùi.' },
  { id: 'ugc-55', category: 'pet', title: 'Snack thưởng cho mèo', durationSec: 10, scene: 'Đưa một miếng snack cho mèo, mèo đứng dậy đón, chủ nói mèo mê snack này.' },
  { id: 'ugc-56', category: 'pet', title: 'Bát ăn chống trượt', durationSec: 10, scene: 'Đặt bát lên sàn, chó húc nhẹ vẫn không trượt, chủ cho camera xem.' },
];

export function buildUgcPrompt(item: Pick<UgcPromptItem, 'scene'>): string {
  return `${item.scene} ${UGC_STYLE_SUFFIX}`;
}

/** Kiểu chuyển cảnh. `enter` là cách cảnh hiện vào khung hình. */
export const UGC_TRANSITIONS = [
  { id: 'cut', vi: 'Cắt', en: 'Cut' },
  { id: 'fade', vi: 'Mờ dần', en: 'Fade' },
  { id: 'slide', vi: 'Trượt', en: 'Slide' },
  { id: 'zoom', vi: 'Phóng to', en: 'Zoom' },
  { id: 'wipe', vi: 'Quét', en: 'Wipe' },
] as const;

export type UgcTransition = (typeof UGC_TRANSITIONS)[number]['id'];

export interface UgcScene {
  id: string;
  vi: string;
  en: string;
  caption: string;
  seconds: number;
  enter: UgcTransition;
  color: string;
}

/** Cảnh mẫu của một video UGC: mở đầu → giới thiệu → kêu gọi mua. */
export const UGC_SCENES: UgcScene[] = [
  { id: 'hook', vi: 'Mở đầu', en: 'Hook', caption: 'Gây chú ý trong 2 giây đầu', seconds: 2, enter: 'cut', color: '#0F766E' },
  { id: 'demo', vi: 'Giới thiệu', en: 'Demo', caption: 'Đưa sản phẩm vào khung hình', seconds: 4, enter: 'slide', color: '#1E3A8A' },
  { id: 'cta', vi: 'Kêu gọi', en: 'Call to action', caption: 'Lời chốt và cách mua', seconds: 3, enter: 'zoom', color: '#7C2D12' },
];

/** Giới hạn hàng đợi gửi lên VPS (theo mô hình của Kurumi: chỉ chạy một việc mỗi lúc). */
export const UGC_QUEUE_LIMIT = 10;
export const UGC_JOB_TIMEOUT_MS = 30_000;

/** Video mẫu cho lượt demo (file có sẵn trong public/videos). Lượt demo không trừ token và không gọi VPS. */
export const UGC_DEMO_VIDEO_SRC = '/videos/login-bg.mp4';
