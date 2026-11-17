/**
 * Từ khóa và nội dung SEO dùng chung. Mọi số liệu trong nội dung trang đích lấy từ config/pricing.ts,
 * config/free-video.ts và config/faq.ts. Khi đổi giá hay hạn mức, sửa ở đó trước rồi kiểm tra lại các trang này.
 */

type Bi<T> = { vi: T; en: T };

/** Cách viết tên thương hiệu. Các biến thể gõ nhầm được khai báo làm alternateName để Google nối chúng với SONNESTRA. */
export const BRAND_ALIASES: string[] = [
  'SONNESTRA',
  'Sonnestra AI',
  'Sonnestra Vietnam',
  'Sonestra',
  'Sonnesta',
  'Sonesta',
  'Sonnestr',
  'Sonnetra',
  'sonnestra.io.vn',
];

/** Từ khóa cho trang chủ. */
export const HOME_KEYWORDS: Bi<string[]> = {
  vi: [
    'SONNESTRA',
    'Sonnestra AI',
    'tạo video ai',
    'tạo video ai miễn phí',
    'free ai video',
    'phần mềm tạo video ai',
    'video ai miễn phí',
    'tạo video bằng ai',
    'ai video việt nam',
    'video ai tiktok',
    'video ai cho shop',
    'text to video',
    'image to video',
    'làm video quảng cáo bằng ai',
  ],
  en: [
    'SONNESTRA',
    'free ai video',
    'free ai video generator',
    'ai video generator',
    'ai video maker',
    'text to video',
    'image to video',
    'create ai video free',
    'ai video for tiktok',
    'cinematic ai video',
  ],
};

export interface KeywordPageSection {
  title: string;
  body: string[];
}

export interface KeywordPageFaq {
  q: string;
  a: string;
}

export interface KeywordPage {
  /** Đường dẫn dùng chung cho cả hai ngôn ngữ (bản tiếng Anh là /en/<path>). */
  path: string;
  title: Bi<string>;
  description: Bi<string>;
  keywords: Bi<string[]>;
  h1: Bi<string>;
  lead: Bi<string>;
  sections: Bi<KeywordPageSection[]>;
  faq: Bi<KeywordPageFaq[]>;
  ctaPrimary: Bi<string>;
  ctaSecondary: Bi<string>;
}

export const KEYWORD_PAGES: KeywordPage[] = [
  {
    path: '/free-ai-video',
    title: {
      vi: 'Tạo Video AI Miễn Phí Online | Free AI Video Generator - SONNESTRA',
      en: 'Free AI Video Generator Online - Create AI Videos Free | SONNESTRA',
    },
    description: {
      vi: 'Tạo video AI miễn phí ngay trên trình duyệt, không cần cài đặt. Mỗi tài khoản miễn phí được 2 video mỗi ngày. Cần thêm lượt thì nạp credit, không phí duy trì.',
      en: 'Create free AI videos in your browser, no installation needed. Free accounts get 2 videos per day. Top up credits when you need more, with no monthly fee.',
    },
    keywords: {
      vi: ['free ai video', 'tạo video ai miễn phí', 'làm video ai miễn phí', 'video ai miễn phí online', 'tạo video ai free', 'ai video miễn phí'],
      en: ['free ai video', 'free ai video generator', 'free ai video maker', 'create ai video free', 'ai video generator free online'],
    },
    h1: {
      vi: 'Tạo video AI miễn phí',
      en: 'Free AI video generator',
    },
    lead: {
      vi: 'SONNESTRA cho phép bạn tạo video AI ngắn chuẩn điện ảnh từ mô tả bằng chữ hoặc từ ảnh. Bản miễn phí đủ để bạn thử ý tưởng trước khi quyết định nạp thêm credit.',
      en: 'SONNESTRA lets you create short cinematic AI videos from a text description or a photo. The free plan lets you test your ideas before you top up credits.',
    },
    sections: {
      vi: [
        {
          title: 'Bản miễn phí hoạt động thế nào',
          body: [
            'Đăng ký tài khoản và xác nhận email, sau đó tạo video ngay trên trình duyệt. Không cần cài phần mềm.',
            'Mỗi tài khoản miễn phí tạo tối đa 2 video mỗi ngày, tính theo giờ Việt Nam. Video miễn phí dài 5 giây.',
            'Hàng chờ có thể lâu hơn và chất lượng thấp hơn bản trả phí. Nếu cần ổn định và nhiều lượt hơn, bạn có thể nạp credit.',
          ],
        },
        {
          title: 'Nâng cấp khi bạn cần nhiều hơn',
          body: [
            'Video ngắn 5 giây độ phân giải 720p tiêu tốn 10 credit.',
            'Gói Dùng Thử có 30 credit với giá 6.000đ, mỗi tài khoản mua một lần, đủ làm 3 video 5 giây.',
            'Hỗ trợ tỷ lệ 9:16 cho TikTok, Reels và Shorts, cùng 16:9 và 1:1. Credit bị trừ do lỗi hệ thống sẽ được hoàn tự động.',
          ],
        },
        {
          title: 'Phù hợp cho ai',
          body: [
            'Người làm nội dung TikTok, Facebook Reels, YouTube Shorts muốn thử ý tưởng nhanh.',
            'Chủ shop và đội marketing cần video quảng cáo ngắn từ mô tả hoặc ảnh sản phẩm.',
            'Người mới muốn hiểu cách làm video AI trước khi trả tiền.',
          ],
        },
      ],
      en: [
        {
          title: 'How the free plan works',
          body: [
            'Sign up and confirm your email, then create videos right in your browser. No software to install.',
            'Each free account can create up to 2 videos per day, counted by Vietnam time. Free videos are 5 seconds long.',
            'The queue can be longer and quality is lower than paid plans. For stability and more volume, top up credits.',
          ],
        },
        {
          title: 'Upgrade when you need more',
          body: [
            'A 5-second video in 720p costs 10 credits.',
            'The Trial pack gives 30 credits for 10,000 VND, one purchase per account, enough for 3 five-second videos.',
            'Aspect ratios 9:16 for TikTok, Reels and Shorts, plus 16:9 and 1:1. Credits lost to system errors are refunded automatically.',
          ],
        },
        {
          title: 'Who it is for',
          body: [
            'Creators making TikTok, Facebook Reels and YouTube Shorts who want to test ideas quickly.',
            'Shop owners and marketing teams who need short ad videos from a description or product photo.',
            'Beginners who want to understand AI video before paying.',
          ],
        },
      ],
    },
    faq: {
      vi: [
        {
          q: 'Tạo video AI miễn phí có cần thẻ ngân hàng không?',
          a: 'Bản miễn phí chỉ cần đăng ký và xác nhận email. Nạp credit là tùy chọn khi bạn cần thêm lượt.',
        },
        {
          q: 'Video làm bằng bản miễn phí có dùng thương mại được không?',
          a: 'Video do tài khoản của bạn tạo ra thuộc quyền sở hữu của bạn, kể cả khi dùng để quảng cáo. Bạn vẫn phải tuân theo tiêu chuẩn nội dung trước khi đăng.',
        },
        {
          q: 'Có cần cài phần mềm không?',
          a: 'Không. Bạn tạo video trực tiếp trên trình duyệt. Ứng dụng desktop cho Windows cũng có sẵn cho người dùng muốn làm việc trên máy tính.',
        },
      ],
      en: [
        {
          q: 'Do I need a bank card to create free AI videos?',
          a: 'The free plan only requires sign-up and email confirmation. Topping up credits is optional, for when you need more videos.',
        },
        {
          q: 'Can I use videos made on the free plan commercially?',
          a: 'Videos created by your account belong to you, including for advertising. You must still follow our content standards before publishing.',
        },
        {
          q: 'Do I need to install anything?',
          a: 'No. You create videos directly in your browser. A Windows desktop app is also available if you prefer to work on your computer.',
        },
      ],
    },
    ctaPrimary: { vi: 'Thử miễn phí ngay', en: 'Try it free now' },
    ctaSecondary: { vi: 'Xem bảng giá credit', en: 'See credit pricing' },
  },
  {
    path: '/tao-video-ai',
    title: {
      vi: 'Phần Mềm Tạo Video AI Từ Chữ Và Ảnh | SONNESTRA',
      en: 'AI Video Generator: Text to Video & Image to Video | SONNESTRA',
    },
    description: {
      vi: 'Phần mềm tạo video AI từ văn bản hoặc ảnh tham chiếu. Chọn thời lượng, tỷ lệ 9:16, 16:9 hoặc 1:1. Trả tiền theo credit, có gói dùng thử 6.000đ.',
      en: 'AI video generator that turns text or reference images into videos. Choose duration and 9:16, 16:9 or 1:1 aspect ratio. Pay per credit, with a 10,000 VND trial pack.',
    },
    keywords: {
      vi: ['tạo video ai', 'phần mềm tạo video ai', 'tạo video bằng ai', 'text to video', 'video ai từ văn bản', 'ai video generator việt nam'],
      en: ['ai video generator', 'text to video ai', 'ai video maker', 'text to video', 'ai video creation'],
    },
    h1: {
      vi: 'Tạo video AI từ chữ và ảnh',
      en: 'AI video generator: text to video and image to video',
    },
    lead: {
      vi: 'Mô tả cảnh bằng chữ, hoặc tải lên ảnh tham chiếu, rồi để SONNESTRA tạo video. Bạn có thể dùng cho TikTok, Reels, Shorts, quảng cáo sản phẩm và nội dung thương hiệu.',
      en: 'Describe a scene in words, or upload reference images, and SONNESTRA creates the video. Use it for TikTok, Reels, Shorts, product ads and brand content.',
    },
    sections: {
      vi: [
        {
          title: 'Tạo video từ chữ (text to video)',
          body: [
            'Viết mô tả cảnh, nhân vật, ánh sáng và chuyển động mong muốn. Mô tả càng cụ thể, kết quả càng sát ý bạn.',
            'Chọn thời lượng, tỷ lệ khung hình và độ phân giải, hệ thống sẽ hiển thị chi phí credit trước khi bạn xác nhận.',
          ],
        },
        {
          title: 'Tạo video từ ảnh (image to video)',
          body: [
            'Tải lên tối đa 3 ảnh tham chiếu để giữ nhân vật, sản phẩm hoặc bối cảnh nhất quán hơn.',
            'Ảnh đầu tiên có thể dùng làm khung hình mở đầu. Xem trang Ảnh thành video AI để biết cách chuẩn bị ảnh.',
          ],
        },
        {
          title: 'Chi phí và minh bạch',
          body: [
            'Video ngắn 5 giây 720p tiêu tốn 10 credit. Video 10 giây hoặc 1080p có chi phí cao hơn, được hiển thị trước khi tạo.',
            'Thời gian xử lý thường từ 60 đến 120 giây tùy độ phức tạp và lưu lượng hàng đợi. Tiến độ hiển thị ngay trên màn hình.',
            'Credit được hoàn tự động khi tác vụ gặp lỗi kỹ thuật hoặc hết thời gian xử lý.',
          ],
        },
      ],
      en: [
        {
          title: 'Text to video',
          body: [
            'Write the scene, characters, lighting and motion you want. The more specific the description, the closer the result.',
            'Choose duration, aspect ratio and resolution. The credit cost is shown before you confirm.',
          ],
        },
        {
          title: 'Image to video',
          body: [
            'Upload up to 3 reference images to keep characters, products or settings consistent.',
            'The first image can be used as the opening frame. See the image to video page for tips on preparing photos.',
          ],
        },
        {
          title: 'Cost and transparency',
          body: [
            'A 5-second 720p video costs 10 credits. Longer or 1080p videos cost more, and the price is shown before you generate.',
            'Processing usually takes 60 to 120 seconds, depending on complexity and queue load. Progress is shown on screen.',
            'Credits are refunded automatically when a job fails because of a system error or times out.',
          ],
        },
      ],
    },
    faq: {
      vi: [
        {
          q: 'Tạo video AI từ văn bản hoạt động như thế nào?',
          a: 'Bạn mô tả cảnh bằng chữ, chọn thời lượng và tỷ lệ khung hình, sau đó hệ thống tạo video. Bạn có thể thêm tối đa 3 ảnh tham chiếu để giữ nhân vật hoặc sản phẩm nhất quán.',
        },
        {
          q: 'Credit được tính thế nào khi tạo video?',
          a: 'Video ngắn tiêu chuẩn 5 giây 720p tiêu tốn 10 credit. Nếu chọn 10 giây hoặc 1080p, chi phí là 15 đến 30 credit. Chi phí luôn được hiển thị trước khi bạn xác nhận.',
        },
        {
          q: 'Mất bao lâu để có một video?',
          a: 'Thông thường video ngắn từ 5 đến 10 giây mất khoảng 60 đến 120 giây. Thời gian thực tế phụ thuộc vào độ phức tạp và hàng đợi tại thời điểm đó.',
        },
      ],
      en: [
        {
          q: 'How does text to video work?',
          a: 'You describe the scene in words, choose duration and aspect ratio, and the system generates the video. You can add up to 3 reference images to keep characters or products consistent.',
        },
        {
          q: 'How are credits counted for a video?',
          a: 'A standard 5-second 720p video costs 10 credits. A 10-second or 1080p video costs 15 to 30 credits. The cost is always shown before you confirm.',
        },
        {
          q: 'How long does one video take?',
          a: 'Short 5 to 10 second videos usually take about 60 to 120 seconds. Actual time depends on complexity and queue load at that moment.',
        },
      ],
    },
    ctaPrimary: { vi: 'Bắt đầu tạo video', en: 'Start creating videos' },
    ctaSecondary: { vi: 'Xem bảng giá credit', en: 'See credit pricing' },
  },
  {
    path: '/image-to-video-ai',
    title: {
      vi: 'Ảnh Thành Video AI (Image to Video) | SONNESTRA',
      en: 'Image to Video AI - Turn Photos into AI Videos | SONNESTRA',
    },
    description: {
      vi: 'Biến ảnh sản phẩm, ảnh chân dung hoặc ảnh phong cảnh thành video AI ngắn. Hỗ trợ PNG, JPEG, WebP. Tạo video từ ảnh bằng AI nhanh chóng, trả tiền theo credit.',
      en: 'Turn product, portrait or landscape photos into short AI videos. Supports PNG, JPEG and WebP. Fast image to video AI, paid per credit.',
    },
    keywords: {
      vi: ['image to video', 'ảnh thành video ai', 'tạo video từ ảnh ai', 'ảnh sang video ai', 'image to video ai miễn phí'],
      en: ['image to video', 'image to video ai', 'photo to video ai', 'turn image into video ai'],
    },
    h1: {
      vi: 'Ảnh thành video AI',
      en: 'Image to video AI',
    },
    lead: {
      vi: 'Tải lên một ảnh sản phẩm hoặc ảnh chân dung, mô tả chuyển động bạn muốn, và SONNESTRA tạo ra video ngắn từ chính bức ảnh đó.',
      en: 'Upload a product or portrait photo, describe the motion you want, and SONNESTRA turns that photo into a short video.',
    },
    sections: {
      vi: [
        {
          title: 'Cách hoạt động',
          body: [
            'Chọn ảnh có định dạng PNG, JPEG hoặc WebP. Ảnh sẽ được dùng làm khung hình mở đầu của video.',
            'Mô tả chuyển động mong muốn, ví dụ ánh sáng thay đổi, máy quay tiến về phía trước, hoặc sản phẩm xoay nhẹ.',
          ],
        },
        {
          title: 'Chuẩn bị ảnh cho kết quả tốt',
          body: [
            'Ảnh rõ nét, đủ sáng và bố cục gọn, với chủ thể nằm rõ ràng ở giữa hoặc theo quy tắc một phần ba.',
            'Ảnh sản phẩm nên có nền đơn giản. Ảnh chân dung nên có một người và khuôn mặt không bị che khuất.',
            'Kết quả có thể khác nhau giữa các lần tạo. Nếu chưa vừa ý, bạn có thể đổi mô tả và tạo lại.',
          ],
        },
        {
          title: 'Phù hợp với ai',
          body: [
            'Chủ shop muốn biến ảnh sản phẩm thành video quảng cáo ngắn cho TikTok và Facebook.',
            'Nhà sáng tạo nội dung muốn làm video từ ảnh có sẵn mà không cần quay phim.',
            'Đội marketing cần nhiều biến thể video từ cùng một bộ ảnh.',
          ],
        },
      ],
      en: [
        {
          title: 'How it works',
          body: [
            'Choose a PNG, JPEG or WebP image. It is used as the opening frame of the video.',
            'Describe the motion you want, such as changing light, a camera moving forward, or a product slowly rotating.',
          ],
        },
        {
          title: 'Prepare your photo for better results',
          body: [
            'Use sharp, well-lit images with a clean composition and a clear subject.',
            'Product photos work best on simple backgrounds. Portraits should show one person with an unobstructed face.',
            'Results can vary between runs. If you are not happy, change the description and generate again.',
          ],
        },
        {
          title: 'Who it is for',
          body: [
            'Shop owners who want to turn product photos into short ads for TikTok and Facebook.',
            'Creators who want video from existing photos without filming.',
            'Marketing teams that need several video variations from the same set of images.',
          ],
        },
      ],
    },
    faq: {
      vi: [
        {
          q: 'Ảnh đầu vào nên có định dạng nào?',
          a: 'SONNESTRA nhận ảnh PNG, JPEG và WebP. Ảnh rõ nét, đủ sáng và bố cục gọn sẽ cho kết quả tốt hơn.',
        },
        {
          q: 'Có thể giữ nguyên nhân vật hoặc sản phẩm trong ảnh không?',
          a: 'Bạn có thể dùng ảnh tham chiếu để giữ nhân vật, sản phẩm hoặc bối cảnh nhất quán hơn. Kết quả vẫn có thể khác nhau giữa các lần tạo, nên hãy xem lại video trước khi đăng.',
        },
        {
          q: 'Video từ ảnh có dùng thương mại được không?',
          a: 'Video do tài khoản của bạn tạo ra thuộc quyền sở hữu của bạn. Bạn cần chắc chắn ảnh đầu vào thuộc quyền sử dụng của bạn và tuân theo tiêu chuẩn nội dung.',
        },
      ],
      en: [
        {
          q: 'Which image formats can I upload?',
          a: 'SONNESTRA accepts PNG, JPEG and WebP images. Sharp, well-lit images with a clean composition give better results.',
        },
        {
          q: 'Can the product or person in my photo stay consistent?',
          a: 'You can use reference images to keep characters, products or settings more consistent. Results can still vary between runs, so review the video before publishing.',
        },
        {
          q: 'Can I use image to video results commercially?',
          a: 'Videos created by your account belong to you. Make sure you have the right to use the input photo, and follow our content standards.',
        },
      ],
    },
    ctaPrimary: { vi: 'Thử tạo video từ ảnh', en: 'Try image to video' },
    ctaSecondary: { vi: 'Xem bảng giá credit', en: 'See credit pricing' },
  },
];
