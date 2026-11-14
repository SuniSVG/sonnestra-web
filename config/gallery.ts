export interface GallerySample {
  id: string;
  title: string;
  titleEn: string;
  prompt: string;
  promptEn: string;
  category: string;
  categoryEn: string;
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
    titleEn: 'Crystal Castle on a Misty Cloud Cliff',
    prompt: 'Lâu đài pha lê lấp lánh với các tháp nhọn ánh tím hồng trên vách đá giữa biển mây, thác nước đổ xuống vực sâu, ánh hoàng hôn vàng cam rọi xuống, góc flycam điện ảnh',
    promptEn: 'Crystal castle glowing with purple-pink spires on a cliff above a sea of clouds, waterfall pouring into the abyss, warm orange sunset light, cinematic flycam shot',
    category: 'Fantasy & Sáng tạo',
    categoryEn: 'Fantasy & Creative',
    aspectRatio: '16:9',
    resolution: '1344×768',
    thumbnailUrl: '/images/demo/castle-cloud-palace.jpg',
  },
  {
    id: 'sample_02',
    title: 'Mèo Con Phi Hành Gia Trong Trạm Vũ Trụ',
    titleEn: 'Kitten Astronauts in a Space Station',
    prompt: 'Hai chú mèo con mặc áo phi hành gia bay lơ lửng trong khoang trạm vũ trụ, một chú vươn chân đón miếng bánh rơi giữa không trung, sao và hành tinh lấp lánh ngoài cửa sổ, phong cách điện ảnh',
    promptEn: 'Two kittens in astronaut suits floating in a space station cabin, one stretching a paw to catch a falling treat in mid-air, stars and planets glowing outside the window, cinematic style',
    category: 'Hoạt hình & Giải trí',
    categoryEn: 'Animation & Entertainment',
    aspectRatio: '16:9',
    resolution: '1280×720',
    thumbnailUrl: '/images/demo/space-kittens.jpg',
  },
  {
    id: 'sample_03',
    title: 'Phòng Làm Việc Tương Lai Nhìn Ra Thành Phố',
    titleEn: 'Future Office Overlooking the City',
    prompt: 'Không gian làm việc bo cong hiện đại với cửa sổ kính toàn cảnh nhìn ra thành phố lúc chạng vạng, màn hình holographic phát sáng xanh trên bàn làm việc, ánh đèn viền cam ấm, kiến trúc tối giản',
    promptEn: 'Modern curved workspace with floor-to-ceiling windows overlooking the city at dusk, glowing blue holographic screens on the desk, warm orange rim lighting, minimalist architecture',
    category: 'Công nghệ & Kiến trúc',
    categoryEn: 'Tech & Architecture',
    aspectRatio: '16:9',
    resolution: '740×415',
    thumbnailUrl: '/images/demo/future-office.jpg',
  },
  {
    id: 'sample_04',
    title: 'Rồng Vàng Bay Giữa Núi Non Và Hoa Anh Đào',
    titleEn: 'Golden Dragon Flying Among Mountains and Cherry Blossoms',
    prompt: 'Rồng phương Đông vảy bạc bờm vàng uốn lượn giữa biển mây, bay ngang qua đỉnh núi có chùa cổ và thác nước, cánh hoa anh đào hồng bay trong nắng sớm, ánh sáng huyền ảo',
    promptEn: 'Eastern dragon with silver scales and golden mane winding through a sea of clouds, flying past a mountaintop with an old temple and a waterfall, pink cherry blossom petals drifting in morning sun, ethereal light',
    category: 'Fantasy & Sáng tạo',
    categoryEn: 'Fantasy & Creative',
    aspectRatio: '16:9',
    resolution: '1024×592',
    thumbnailUrl: '/images/demo/golden-dragon.jpg',
  },
  {
    id: 'sample_05',
    title: 'Thiếu Nữ Giữa Cánh Đồng Hoa Lúc Hoàng Hôn',
    titleEn: 'Young Woman in a Flower Field at Sunset',
    prompt: 'Cô gái tóc nâu gợn sóng ngồi giữa cánh đồng hoa dại, váy trắng trễ vai, quay đầu nhìn về phía ống kính trong ánh hoàng hôn vàng ấm, hậu cảnh xóa phông mềm mại',
    promptEn: 'Woman with wavy brown hair sitting in a field of wildflowers, white off-shoulder dress, turning her head toward the camera in warm golden sunset light, soft blurred background',
    category: 'Thời trang & Lifestyle',
    categoryEn: 'Fashion & Lifestyle',
    aspectRatio: '16:9',
    resolution: '835×470',
    thumbnailUrl: '/images/demo/flower-field-portrait.jpg',
  },
  {
    id: 'sample_06',
    title: 'Flat-lay Bộ Đồ Tweed Kem Tinh Tế',
    titleEn: 'Cream Tweed Set Flat-lay',
    prompt: 'Flat-lay bộ đồ tweed kem gồm áo blazer và chân váy chữ A cài nút ngọc trai, kèm tất trắng cao cổ, túi xách da kem, giày Mary Jane đen và nơ lụa, nền trắng studio sáng',
    promptEn: 'Flat-lay of a cream tweed set with a blazer and A-line skirt with pearl buttons, plus white high socks, cream leather tote, black Mary Jane shoes and silk bow, bright white studio background',
    category: 'Flat-lay Thời trang',
    categoryEn: 'Fashion Flat-lay',
    aspectRatio: '1:1',
    resolution: '1200×1200',
    thumbnailUrl: '/images/demo/flatlay-tweed-set.webp',
  },
  {
    id: 'sample_07',
    title: 'Áo Lông Xanh Pastel & Phụ Kiện Mùa Đông',
    titleEn: 'Pastel Blue Fur Jacket & Winter Accessories',
    prompt: 'Flat-lay áo khoác lông xanh pastel có mũ trùm, túi xách lông nâu, chân váy xếp ly kem, ủng lông nâu và tất trắng, nền trắng studio, bố cục gọn gàng nhìn từ trên xuống',
    promptEn: 'Flat-lay of a pastel blue fur jacket with hood, brown fur bag, cream pleated skirt, brown fur boots and white socks on a white studio background, neatly arranged from above',
    category: 'Flat-lay Thời trang',
    categoryEn: 'Fashion Flat-lay',
    aspectRatio: '1:1',
    resolution: '1200×1200',
    thumbnailUrl: '/images/demo/flatlay-fur-jacket.webp',
  },
  {
    id: 'sample_08',
    title: 'Áo Sherpa Xanh Mùa Đông & Phối Đồ Ấm Áp',
    titleEn: 'Smoky Blue Sherpa Jacket & Warm Winter Layers',
    prompt: 'Flat-lay áo sherpa xanh khói có mũ trùm và khóa kéo, túi xách da kem, găng tay len kem, chân váy da kem, ủng lông camel và tất trắng, nền trắng studio',
    promptEn: 'Flat-lay of a smoky blue sherpa jacket with hood and zipper, cream leather bag, cream knit gloves, cream leather skirt, camel fur boots and white socks on a white studio background',
    category: 'Flat-lay Thời trang',
    categoryEn: 'Fashion Flat-lay',
    aspectRatio: '1:1',
    resolution: '1200×1200',
    thumbnailUrl: '/images/demo/flatlay-sherpa-jacket.webp',
  },
  {
    id: 'sample_09',
    title: 'Phong Cách Đen Cá Tính Với Denim Wash',
    titleEn: 'Bold Black Style with Silver-Wash Denim',
    prompt: 'Flat-lay phối đồ đường phố gồm áo cropped đen cài nút bạc, áo thun trắng in họa tiết, quần jeans wash bạc wide-leg, mũ lưỡi trai đen, túi đeo vai bạc và bốt da đen, nền trắng studio',
    promptEn: 'Streetwear flat-lay with a black cropped jacket with silver buttons, white graphic tee, silver-wash wide-leg jeans, black cap, silver shoulder bag and black leather boots on a white studio background',
    category: 'Flat-lay Thời trang',
    categoryEn: 'Fashion Flat-lay',
    aspectRatio: '1:1',
    resolution: '1200×1200',
    thumbnailUrl: '/images/demo/flatlay-black-outfit.webp',
  },
  {
    id: 'sample_10',
    title: 'Nhân Vật Nhất Quán Qua Nhiều Góc Nhìn',
    titleEn: 'Consistent Character Across Multiple Angles',
    prompt: 'Bảng tham chiếu nhân vật với chân dung chính diện, nghiêng và từ phía sau, kèm toàn thân đứng trên nền xám trung tính, trang phục áo dài kem cổ đứng và quần nâu, giữ nguyên khuôn mặt và trang phục xuyên suốt các cảnh',
    promptEn: 'Character reference sheet with front, three-quarter and back portraits plus a full-body standing view on a neutral grey background, cream stand-collar Vietnamese áo dài and brown trousers, same face and outfit kept consistent across scenes',
    category: 'Nhân vật & Thiết kế',
    categoryEn: 'Character & Design',
    aspectRatio: '1:1',
    resolution: '1200×1200',
    thumbnailUrl: '/images/demo/character-reference-sheet.webp',
  },
  {
    id: 'sample_11',
    title: 'Review Loa Bluetooth Mini Đỏ Cùng Creator',
    titleEn: 'Creator Reviewing a Red Mini Bluetooth Speaker',
    prompt: 'Cận cảnh creator cười tươi cầm chiếc loa mini vỏ đỏ với màng loa đen, giơ lên trước ống kính trong không gian phòng có tường gạch vàng, phong cách vlog review sản phẩm tự nhiên',
    promptEn: 'Close-up of a smiling creator holding a small red Bluetooth speaker with a black grille up to the camera, in a room with yellow brick walls, natural product-review vlog style',
    category: 'Review & Quảng cáo',
    categoryEn: 'Review & Ads',
    aspectRatio: '1:1',
    resolution: '640×640',
    thumbnailUrl: '/images/demo/product-review-speaker.webp',
  },
];
