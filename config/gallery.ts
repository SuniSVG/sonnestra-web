export interface GallerySample {
  id: string;
  title: string;
  prompt: string;
  category: string;
  /** Thời lượng video (bỏ trống với mẫu là ảnh tĩnh) */
  duration?: string;
  aspectRatio: '16:9' | '9:16' | '1:1';
  resolution: string;
  /** Ảnh hiển thị trên thẻ (hoặc poster khi có video) */
  thumbnailUrl: string;
  /** Video xem trước (bỏ trống với mẫu là ảnh tĩnh) */
  videoPreviewUrl?: string;
}

export const GALLERY_SAMPLES: GallerySample[] = [
  {
    id: 'sample_01',
    title: 'Lâu Đài Pha Lê Trên Vách Đá Mây Mù',
    prompt: 'Lâu đài pha lê lấp lánh với các tháp nhọn ánh tím hồng trên vách đá giữa biển mây, thác nước đổ xuống vực sâu, ánh hoàng hôn vàng cam rọi xuống, góc flycam điện ảnh',
    category: 'Fantasy & Sáng tạo',
    aspectRatio: '16:9',
    resolution: '1344×768',
    thumbnailUrl: '/images/demo/castle-cloud-palace.jpg',
  },
  {
    id: 'sample_02',
    title: 'Mèo Con Phi Hành Gia Trong Trạm Vũ Trụ',
    prompt: 'Hai chú mèo con mặc áo phi hành gia bay lơ lửng trong khoang trạm vũ trụ, một chú vươn chân đón miếng bánh rơi giữa không trung, sao và hành tinh lấp lánh ngoài cửa sổ, phong cách điện ảnh',
    category: 'Hoạt hình & Giải trí',
    aspectRatio: '16:9',
    resolution: '1280×720',
    thumbnailUrl: '/images/demo/space-kittens.jpg',
  },
  {
    id: 'sample_03',
    title: 'Phòng Làm Việc Tương Lai Nhìn Ra Thành Phố',
    prompt: 'Không gian làm việc bo cong hiện đại với cửa sổ kính toàn cảnh nhìn ra thành phố lúc chạng vạng, màn hình holographic phát sáng xanh trên bàn làm việc, ánh đèn viền cam ấm, kiến trúc tối giản',
    category: 'Công nghệ & Kiến trúc',
    aspectRatio: '16:9',
    resolution: '740×415',
    thumbnailUrl: '/images/demo/future-office.jpg',
  },
  {
    id: 'sample_04',
    title: 'Rồng Vàng Bay Giữa Núi Non Và Hoa Anh Đào',
    prompt: 'Rồng phương Đông vảy bạc bờm vàng uốn lượn giữa biển mây, bay ngang qua đỉnh núi có chùa cổ và thác nước, cánh hoa anh đào hồng bay trong nắng sớm, ánh sáng huyền ảo',
    category: 'Fantasy & Sáng tạo',
    aspectRatio: '16:9',
    resolution: '1024×592',
    thumbnailUrl: '/images/demo/golden-dragon.jpg',
  },
  {
    id: 'sample_05',
    title: 'Thiếu Nữ Giữa Cánh Đồng Hoa Lúc Hoàng Hôn',
    prompt: 'Cô gái tóc nâu gợn sóng ngồi giữa cánh đồng hoa dại, váy trắng trễ vai, quay đầu nhìn về phía ống kính trong ánh hoàng hôn vàng ấm, hậu cảnh xóa phông mềm mại',
    category: 'Thời trang & Lifestyle',
    aspectRatio: '16:9',
    resolution: '835×470',
    thumbnailUrl: '/images/demo/flower-field-portrait.jpg',
  },
  {
    id: 'sample_06',
    title: 'Flat-lay Bộ Đồ Tweed Kem Tinh Tế',
    prompt: 'Flat-lay bộ đồ tweed kem gồm áo blazer và chân váy chữ A cài nút ngọc trai, kèm tất trắng cao cổ, túi xách da kem, giày Mary Jane đen và nơ lụa, nền trắng studio sáng',
    category: 'Flat-lay Thời trang',
    aspectRatio: '1:1',
    resolution: '1200×1200',
    thumbnailUrl: '/images/demo/flatlay-tweed-set.webp',
  },
  {
    id: 'sample_07',
    title: 'Áo Lông Xanh Pastel & Phụ Kiện Mùa Đông',
    prompt: 'Flat-lay áo khoác lông xanh pastel có mũ trùm, túi xách lông nâu, chân váy xếp ly kem, ủng lông nâu và tất trắng, nền trắng studio, bố cục gọn gàng nhìn từ trên xuống',
    category: 'Flat-lay Thời trang',
    aspectRatio: '1:1',
    resolution: '1200×1200',
    thumbnailUrl: '/images/demo/flatlay-fur-jacket.webp',
  },
  {
    id: 'sample_08',
    title: 'Áo Sherpa Xanh Mùa Đông & Phối Đồ Ấm Áp',
    prompt: 'Flat-lay áo sherpa xanh khói có mũ trùm và khóa kéo, túi xách da kem, găng tay len kem, chân váy da kem, ủng lông camel và tất trắng, nền trắng studio',
    category: 'Flat-lay Thời trang',
    aspectRatio: '1:1',
    resolution: '1200×1200',
    thumbnailUrl: '/images/demo/flatlay-sherpa-jacket.webp',
  },
  {
    id: 'sample_09',
    title: 'Phong Cách Đen Cá Tính Với Denim Wash',
    prompt: 'Flat-lay phối đồ đường phố gồm áo cropped đen cài nút bạc, áo thun trắng in họa tiết, quần jeans wash bạc wide-leg, mũ lưỡi trai đen, túi đeo vai bạc và bốt da đen, nền trắng studio',
    category: 'Flat-lay Thời trang',
    aspectRatio: '1:1',
    resolution: '1200×1200',
    thumbnailUrl: '/images/demo/flatlay-black-outfit.webp',
  },
  {
    id: 'sample_10',
    title: 'Nhân Vật Nhất Quán Qua Nhiều Góc Nhìn',
    prompt: 'Bảng tham chiếu nhân vật với chân dung chính diện, nghiêng và từ phía sau, kèm toàn thân đứng trên nền xám trung tính, trang phục áo dài kem cổ đứng và quần nâu, giữ nguyên khuôn mặt và trang phục xuyên suốt các cảnh',
    category: 'Nhân vật & Thiết kế',
    aspectRatio: '1:1',
    resolution: '1200×1200',
    thumbnailUrl: '/images/demo/character-reference-sheet.webp',
  },
  {
    id: 'sample_11',
    title: 'Review Loa Bluetooth Mini Đỏ Cùng Creator',
    prompt: 'Cận cảnh creator cười tươi cầm chiếc loa mini vỏ đỏ với màng loa đen, giơ lên trước ống kính trong không gian phòng có tường gạch vàng, phong cách vlog review sản phẩm tự nhiên',
    category: 'Review & Quảng cáo',
    aspectRatio: '1:1',
    resolution: '640×640',
    thumbnailUrl: '/images/demo/product-review-speaker.webp',
  },
];
