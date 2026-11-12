export interface GallerySample {
  id: string;
  title: string;
  prompt: string;
  category: string;
  duration: string;
  aspectRatio: '16:9' | '9:16' | '1:1';
  resolution: string;
  thumbnailUrl: string;
  videoPreviewUrl: string;
}

export const GALLERY_SAMPLES: GallerySample[] = [
  {
    id: 'sample_01',
    title: 'Quảng cáo Serum Dưỡng Da Hoa Cúc',
    prompt: 'Cận cảnh giọt serum vàng óng rơi trên cánh hoa cúc trắng tinh khiết, ánh nắng ban mai lấp lánh, quay slow-motion 120fps, phong cách điện ảnh cao cấp',
    category: 'Thương mại điện tử',
    duration: '5s',
    aspectRatio: '9:16',
    resolution: '1080p',
    thumbnailUrl: 'https://picsum.photos/seed/cosmetics_serum/720/1280',
    videoPreviewUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
  },
  {
    id: 'sample_02',
    title: 'Bộ Sưu Tập Áo Dài Phố Cổ Hà Nội',
    prompt: 'Cô gái mặc áo dài lụa truyền thống tà bay nhẹ bước qua phố cổ Hà Nội mùa thu lá vàng, góc quay ngang điện ảnh 4K mượt mà',
    category: 'Thời trang & Lifestyle',
    duration: '10s',
    aspectRatio: '16:9',
    resolution: '1080p',
    thumbnailUrl: 'https://picsum.photos/seed/aodai_fashion/1280/720',
    videoPreviewUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
  },
  {
    id: 'sample_03',
    title: 'Ly Cà Phê Phin Nhỏ Giọt Ban Sáng',
    prompt: 'Cận cảnh từng giọt cà phê đen sánh rơi xuống lớp sữa đặc béo ngậy, khói bay nghi ngút ấm áp trong quán cà phê gỗ cổ điển Sài Gòn',
    category: 'Ẩm thực F&B',
    duration: '5s',
    aspectRatio: '1:1',
    resolution: '1080p',
    thumbnailUrl: 'https://picsum.photos/seed/coffee_vietnam/800/800',
    videoPreviewUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
  },
  {
    id: 'sample_04',
    title: 'Giày Thể Thao Chạy Bộ Trong Mưa Đèn Neon',
    prompt: 'Đôi sneaker phát quang đạp vỡ vũng nước trên mặt đường ướt đêm mưa, ánh đèn neon tím và xanh phản chiếu rực rỡ, hiệu ứng chuyển động năng động',
    category: 'Quảng cáo Thể thao',
    duration: '5s',
    aspectRatio: '9:16',
    resolution: '1080p',
    thumbnailUrl: 'https://picsum.photos/seed/sneaker_action/720/1280',
    videoPreviewUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4',
  },
  {
    id: 'sample_05',
    title: 'Biệt Thự Nghỉ Dưỡng Bên Bờ Biển Phú Quốc',
    prompt: 'Flycam góc cao từ biển bay vào hồ bơi vô cực của villa sang trọng lúc hoàng hôn tím hồng, sóng vỗ bờ cát trắng mịn',
    category: 'Bất động sản & Du lịch',
    duration: '10s',
    aspectRatio: '16:9',
    resolution: '1080p',
    thumbnailUrl: 'https://picsum.photos/seed/phuquoc_resort/1280/720',
    videoPreviewUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
  },
  {
    id: 'sample_06',
    title: 'Món Bánh Mì Giòn Rụm Kẹp Thịt Nướng',
    prompt: 'Cắt đôi ổ bánh mì giòn tan phát ra tiếng rôm rốp, bên trong ăm ắp thịt nướng thơm lừng, pate béo ngậy và rau dưa tươi mát',
    category: 'Ẩm thực F&B',
    duration: '5s',
    aspectRatio: '9:16',
    resolution: '1080p',
    thumbnailUrl: 'https://picsum.photos/seed/banhmi_crispy/720/1280',
    videoPreviewUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
  },
];
