import { BRAND } from '@/config/brand';
import { HTML_LANG, LOCALE_PREFIX, type Locale } from '@/lib/i18n/config';

/**
 * Trang dịch vụ công khai (/services/<slug>): mỗi dịch vụ có nội dung SEO riêng cho vi, en, zh.
 * Nội dung chỉ mô tả những gì sản phẩm thực sự làm. Số liệu (ví dụ 5 giây, 1024×1024) lấy từ cấu hình.
 * `target` là trang dùng thật của dịch vụ. `free` = có bản miễn phí thật (dùng để đánh dấu Offer giá 0).
 */

export interface ServiceFaq {
  q: string;
  a: string;
}

export interface ServiceCopy {
  title: string;
  description: string;
  h1: string;
  intro: string;
  benefits: [string, string, string];
  steps: [string, string, string];
  faqs: [ServiceFaq, ServiceFaq];
}

export interface ServiceDef {
  slug: string;
  target: string;
  free: boolean;
  /** Nhóm trong trang hub */
  group: 'video' | 'image' | 'audio' | 'free';
  related: string[];
  copy: Record<Locale, ServiceCopy>;
}

export const SERVICES: ServiceDef[] = [
  {
    slug: 'ai-video-generator',
    target: '/create',
    free: false,
    group: 'video',
    related: ['free-ai-video-generator', 'product-ad-maker', 'ai-script-writer'],
    copy: {
      vi: {
        title: 'Tạo video AI từ văn bản và ảnh - SONNESTRA',
        description: 'Tạo video AI chuẩn điện ảnh từ mô tả hoặc ảnh tham chiếu. Tính phí theo credit, không phí duy trì hằng tháng.',
        h1: 'Tạo video AI từ văn bản và ảnh',
        intro: 'Viết mô tả hoặc tải ảnh tham chiếu, SONNESTRA tạo video ngắn chuẩn điện ảnh cho sản phẩm, thời trang và nội dung mạng xã hội.',
        benefits: [
          'Tạo từ văn bản hoặc từ ảnh tham chiếu của sản phẩm.',
          'Trả theo credit, nạp qua chuyển khoản tự động, không có phí hằng tháng bắt buộc.',
          'Có thể dùng ảnh tạo trước làm khung hình đầu cho video.',
        ],
        steps: [
          'Nạp credit hoặc chọn gói phù hợp ở trang bảng giá.',
          'Nhập mô tả cảnh quay hoặc tải ảnh tham chiếu lên.',
          'Chờ video hoàn tất rồi tải về để đăng.',
        ],
        faqs: [
          { q: 'Cần chuẩn bị gì để tạo video?', a: 'Chỉ cần một mô tả ngắn bằng tiếng Việt hoặc tiếng Anh. Ảnh tham chiếu là tùy chọn nhưng giúp video giữ đúng sản phẩm.' },
          { q: 'Tính phí như thế nào?', a: 'Mỗi video trừ credit theo thời lượng và mô hình đã chọn. Bảng giá credit được công khai trên trang Bảng giá.' },
        ],
      },
      en: {
        title: 'AI Video Generator from Text and Images - SONNESTRA',
        description: 'Create cinematic AI videos from text prompts or reference images. Pay per credit, with no monthly maintenance fee.',
        h1: 'AI Video Generator from Text and Images',
        intro: 'Write a prompt or upload a reference image and SONNESTRA creates a cinematic short video for products, fashion and social content.',
        benefits: [
          'Generate from a text prompt or from a product reference image.',
          'Pay per credit with automatic bank-transfer top-ups and no required monthly fee.',
          'Use an image generated first as the opening frame of a video.',
        ],
        steps: [
          'Top up credits or pick a plan on the pricing page.',
          'Write the shot description or upload a reference image.',
          'Wait for the video to finish, then download it.',
        ],
        faqs: [
          { q: 'What do I need to create a video?', a: 'A short prompt in Vietnamese or English. A reference image is optional but helps keep the product consistent.' },
          { q: 'How is it priced?', a: 'Each video uses credits based on its length and the model you choose. The credit price list is published on the pricing page.' },
        ],
      },
      zh: {
        title: 'AI 视频生成 - 文字与图片生成电影级视频 | SONNESTRA',
        description: '根据文字描述或参考图片生成电影级 AI 视频。按 credit 计费，无每月维护费。',
        h1: '根据文字与图片生成 AI 视频',
        intro: '输入描述或上传参考图片，SONNESTRA 即可为产品、时尚和社交媒体内容生成电影质感的短视频。',
        benefits: [
          '可用文字描述或产品参考图片生成视频。',
          '按 credit 付费，支持自动银行转账充值，没有强制的每月费用。',
          '可先生成图片，再将其作为视频的首帧。',
        ],
        steps: [
          '在价格页面充值 credit 或选择套餐。',
          '输入镜头描述或上传参考图片。',
          '等待视频生成完成，下载后即可发布。',
        ],
        faqs: [
          { q: '生成视频需要准备什么？', a: '只需一段简短的越南语或英语描述。参考图片是可选的，但有助于保持产品外观一致。' },
          { q: '如何计费？', a: '每个视频会根据时长和所选模型消耗相应 credit。credit 价格表公开在价格页面。' },
        ],
      },
    },
  },
  {
    slug: 'free-ai-video-generator',
    target: '/create/free',
    free: true,
    group: 'free',
    related: ['ai-video-generator', 'free-ai-image-generator', 'free-image-compressor'],
    copy: {
      vi: {
        title: 'Tạo video AI miễn phí, không cần đăng ký - SONNESTRA',
        description: 'Thử tạo video AI miễn phí dài 5 giây từ mô tả hoặc ảnh, không cần đăng ký. Có hạn mức mỗi ngày.',
        h1: 'Tạo video AI miễn phí, không cần đăng ký',
        intro: 'Dùng thử ngay: nhập mô tả hoặc tải một ảnh để tạo video 5 giây miễn phí. Không cần tạo tài khoản; đăng nhập để có thêm lượt mỗi ngày.',
        benefits: [
          'Không cần đăng ký. Thiết bị của bạn được cấp lượt miễn phí mỗi ngày.',
          'Video dài 5 giây, phù hợp để thử ý tưởng trước khi trả phí.',
          'Hạn mức đặt lại vào 00:00 giờ Việt Nam.',
        ],
        steps: [
          'Mở trang và nhập mô tả, hoặc tải ảnh tham chiếu.',
          'Bấm tạo video và chờ hàng đợi xử lý.',
          'Tải video về. Lượt được tính khi bắt đầu tạo.',
        ],
        faqs: [
          { q: 'Có thật sự miễn phí không?', a: 'Có. Bản miễn phí có hạn mức mỗi ngày. Hàng chờ có thể lâu và chất lượng thấp hơn bản trả phí.' },
          { q: 'Cần đăng ký không?', a: 'Không. Đăng nhập chỉ để có thêm lượt và dùng các tính năng khác của SONNESTRA.' },
        ],
      },
      en: {
        title: 'Free AI Video Generator, No Sign-Up - SONNESTRA',
        description: 'Try a free 5-second AI video from a text prompt or image, no sign-up needed. A daily free limit applies.',
        h1: 'Free AI Video Generator, No Sign-Up',
        intro: 'Try it now: enter a prompt or upload an image to make a free 5-second video. No account is needed; sign in to get more uses each day.',
        benefits: [
          'No sign-up needed. Your device gets a daily free allowance.',
          'The video is 5 seconds long, which is good for testing an idea before paying.',
          'The daily allowance resets at 00:00 Vietnam time.',
        ],
        steps: [
          'Open the page and write a prompt, or upload a reference image.',
          'Start generation and wait in the queue.',
          'Download the video. A use is counted when generation starts.',
        ],
        faqs: [
          { q: 'Is it really free?', a: 'Yes. The free plan has a daily limit. Queues can be long and quality is lower than the paid version.' },
          { q: 'Do I need an account?', a: 'No. Signing in only gives you more uses and access to the other SONNESTRA tools.' },
        ],
      },
      zh: {
        title: '免费 AI 视频生成，无需注册 - SONNESTRA',
        description: '无需注册，即可用文字描述或一张图片免费生成 5 秒 AI 视频，适合先测试创意再决定是否付费。每日有免费次数限制。',
        h1: '免费 AI 视频生成，无需注册',
        intro: '立即试用：输入描述或上传一张图片，即可免费生成 5 秒视频。无需创建账户；登录后每天可获得更多次数。',
        benefits: [
          '无需注册，您的设备每天可获得免费次数。',
          '视频时长为 5 秒，适合在付费前测试创意。',
          '每日次数于越南时间 00:00 重置。',
        ],
        steps: [
          '打开页面，输入描述或上传参考图片。',
          '开始生成，等待排队处理。',
          '下载视频。开始生成时即计入一次使用。',
        ],
        faqs: [
          { q: '真的免费吗？', a: '是的。免费版有每日次数限制。排队时间可能较长，画质低于付费版本。' },
          { q: '需要注册账户吗？', a: '不需要。登录仅用于获得更多次数，并可使用 SONNESTRA 的其他工具。' },
        ],
      },
    },
  },
  {
    slug: 'ai-image-generator',
    target: '/image',
    free: false,
    group: 'image',
    related: ['free-ai-image-generator', 'ai-video-generator', 'product-ad-maker'],
    copy: {
      vi: {
        title: 'Tạo ảnh AI từ mô tả - SONNESTRA',
        description: 'Tạo ảnh AI từ mô tả bằng chữ, dùng làm ảnh quảng cáo, ảnh sản phẩm hoặc khung hình đầu cho video. Tính phí theo credit.',
        h1: 'Tạo ảnh AI từ mô tả',
        intro: 'Biến mô tả thành ảnh sản phẩm, ảnh quảng cáo và ảnh nhân vật. Ảnh có thể dùng trực tiếp hoặc làm khung hình đầu cho video.',
        benefits: [
          'Tạo ảnh từ mô tả bằng chữ, nhiều phong cách khác nhau.',
          'Ảnh tạo ra có thể làm khung hình đầu để tạo video.',
          'Trả theo credit, xem mức phí theo từng tác vụ trên trang Sản phẩm.',
        ],
        steps: [
          'Viết mô tả ngắn gọn về chủ thể, bối cảnh và ánh sáng.',
          'Chọn mô hình và bấm tạo ảnh.',
          'Tải ảnh về hoặc chuyển sang tạo video.',
        ],
        faqs: [
          { q: 'Ảnh AI có dùng để quảng cáo được không?', a: 'Bạn chịu trách nhiệm về nội dung đăng tải. Xem thêm Tiêu chuẩn nội dung AI và Minh bạch nội dung AI của SONNESTRA.' },
          { q: 'Muốn thử miễn phí thì sao?', a: 'Dùng công cụ tạo ảnh miễn phí (1024 x 1024 px) mà không cần đăng ký.' },
        ],
      },
      en: {
        title: 'AI Image Generator from Text - SONNESTRA',
        description: 'Generate AI images from text prompts for ads, product shots or the first frame of a video. Pay per credit.',
        h1: 'AI Image Generator from Text',
        intro: 'Turn a written description into product shots, ad visuals and character images. Use them directly or as the opening frame of a video.',
        benefits: [
          'Generate images from text in several visual styles.',
          'Use a generated image as the first frame of a video.',
          'Pay per credit. Each task’s cost is listed on the products page.',
        ],
        steps: [
          'Describe the subject, setting and lighting in a few sentences.',
          'Choose a model and start generation.',
          'Download the image, or turn it into a video.',
        ],
        faqs: [
          { q: 'Can I use AI images in ads?', a: 'You are responsible for what you publish. See SONNESTRA’s AI content standards and AI content disclosure pages.' },
          { q: 'Can I try it for free first?', a: 'Yes. The free image tool makes 1024 x 1024 px images without sign-up.' },
        ],
      },
      zh: {
        title: 'AI 图片生成 - 根据文字生成图片 | SONNESTRA',
        description: '根据文字描述生成 AI 图片，用于广告、产品图或视频首帧。按 credit 计费。',
        h1: '根据文字生成 AI 图片',
        intro: '将文字描述变成产品图、广告视觉和角色图片。可直接使用，也可作为视频的首帧。',
        benefits: [
          '根据文字描述生成图片，支持多种视觉风格。',
          '生成的图片可作为视频的首帧。',
          '按 credit 付费，各项功能的消耗在产品页面列出。',
        ],
        steps: [
          '用几句话描述主体、场景和光线。',
          '选择模型并开始生成。',
          '下载图片，或继续转换为视频。',
        ],
        faqs: [
          { q: 'AI 图片可以用于广告吗？', a: '您需对发布的内容负责。请参阅 SONNESTRA 的 AI 内容标准与 AI 内容披露页面。' },
          { q: '可以先免费试用吗？', a: '可以。免费图片工具无需注册即可生成 1024 x 1024 像素的图片。' },
        ],
      },
    },
  },
  {
    slug: 'free-ai-image-generator',
    target: '/create/free/image',
    free: true,
    group: 'free',
    related: ['ai-image-generator', 'free-ai-video-generator', 'free-pixel-art-tool'],
    copy: {
      vi: {
        title: 'Tạo ảnh AI miễn phí 1024x1024, không cần đăng ký - SONNESTRA',
        description: 'Tạo ảnh AI miễn phí 1024 x 1024 px từ mô tả bằng chữ, không cần đăng ký. Có hạn mức mỗi ngày.',
        h1: 'Tạo ảnh AI miễn phí, không cần đăng ký',
        intro: 'Nhập mô tả bằng chữ để tạo ảnh 1024 x 1024 px miễn phí. Không cần tài khoản, hạn mức mỗi ngày được cấp theo thiết bị.',
        benefits: [
          'Không cần đăng ký. Lượt miễn phí được cấp theo thiết bị mỗi ngày.',
          'Ảnh kích thước 1024 x 1024 px, phù hợp làm ảnh đăng mạng xã hội.',
          'Hạn mức đặt lại vào 00:00 giờ Việt Nam.',
        ],
        steps: [
          'Mở trang và viết mô tả cho ảnh.',
          'Bấm tạo ảnh và chờ hàng đợi.',
          'Tải ảnh về. Lượt được tính khi bắt đầu tạo.',
        ],
        faqs: [
          { q: 'Ảnh miễn phí có giới hạn gì?', a: 'Chỉ tạo từ mô tả bằng chữ, kích thước cố định 1024 x 1024 px, và có hạn mức mỗi ngày.' },
          { q: 'Cần đăng nhập để nhận thêm lượt?', a: 'Đăng nhập để có thêm lượt mỗi ngày và dùng các công cụ trả phí.' },
        ],
      },
      en: {
        title: 'Free AI Image Generator 1024x1024, No Sign-Up - SONNESTRA',
        description: 'Generate free 1024 x 1024 px AI images from text, no sign-up needed. A daily free limit applies.',
        h1: 'Free AI Image Generator, No Sign-Up',
        intro: 'Write a text prompt to make a free 1024 x 1024 px image. No account is needed; the daily allowance is tied to your device.',
        benefits: [
          'No sign-up needed. Free uses are allocated per device each day.',
          'Images are 1024 x 1024 px, a good size for social posts.',
          'The daily allowance resets at 00:00 Vietnam time.',
        ],
        steps: [
          'Open the page and write a prompt for the image.',
          'Start generation and wait in the queue.',
          'Download the image. A use is counted when generation starts.',
        ],
        faqs: [
          { q: 'What are the limits of the free image tool?', a: 'It makes images from text only, at a fixed 1024 x 1024 px, with a daily limit.' },
          { q: 'Do I need to sign in for more uses?', a: 'Signing in gives you more uses each day and access to the paid tools.' },
        ],
      },
      zh: {
        title: '免费 AI 图片生成 1024x1024，无需注册 - SONNESTRA',
        description: '无需注册，根据文字免费生成 1024 x 1024 像素的 AI 图片。每日有免费次数限制。',
        h1: '免费 AI 图片生成，无需注册',
        intro: '输入文字描述，即可免费生成 1024 x 1024 像素的图片。无需账户，每日免费次数按设备计算。',
        benefits: [
          '无需注册，每天按设备分配免费次数。',
          '图片尺寸为 1024 x 1024 像素，适合社交媒体发布。',
          '每日次数于越南时间 00:00 重置。',
        ],
        steps: [
          '打开页面，输入图片描述。',
          '开始生成，等待排队处理。',
          '下载图片。开始生成时即计入一次使用。',
        ],
        faqs: [
          { q: '免费图片工具有哪些限制？', a: '仅支持文字生成图片，尺寸固定为 1024 x 1024 像素，并有每日次数限制。' },
          { q: '需要登录才能获得更多次数吗？', a: '登录后每天可获得更多次数，并可使用付费工具。' },
        ],
      },
    },
  },
  {
    slug: 'vietnamese-text-to-speech',
    target: '/voice',
    free: false,
    group: 'audio',
    related: ['product-ad-maker', 'ai-music-generator', 'video-translator'],
    copy: {
      vi: {
        title: 'Text to speech tiếng Việt AI - VieNeu-TTS - SONNESTRA',
        description: 'Chuyển văn bản tiếng Việt thành giọng đọc AI ngay trên trình duyệt, tải về file WAV. Dùng cho video, podcast và bài học.',
        h1: 'Text to speech tiếng Việt bằng AI',
        intro: 'Dán văn bản tiếng Việt, chọn giọng và nghe thử. SONNESTRA dùng VieNeu-TTS để tạo giọng đọc chạy ngay trên trình duyệt.',
        benefits: [
          'Giọng đọc tiếng Việt tự nhiên, chạy trực tiếp trên trình duyệt.',
          'Tải về file WAV để dùng trong video, bài giảng hoặc podcast.',
          'Không cần cài phần mềm và không cần tải văn bản lên một dịch vụ bên thứ ba.',
        ],
        steps: [
          'Dán hoặc gõ văn bản tiếng Việt cần đọc.',
          'Chọn giọng và nghe thử.',
          'Tải file WAV về để ghép vào video.',
        ],
        faqs: [
          { q: 'Giọng đọc có dùng được cho video thương mại không?', a: 'Hãy kiểm tra điều khoản sử dụng và nội dung bạn đăng. Xem thêm trang Minh bạch nội dung AI.' },
          { q: 'Có giới hạn độ dài văn bản không?', a: 'Nên chia văn bản dài thành nhiều đoạn để nghe thử và tải về dễ hơn.' },
        ],
      },
      en: {
        title: 'Vietnamese Text-to-Speech AI - VieNeu-TTS - SONNESTRA',
        description: 'Turn Vietnamese text into AI voice-overs right in your browser and download a WAV file for videos, podcasts and lessons.',
        h1: 'Vietnamese Text-to-Speech with AI',
        intro: 'Paste Vietnamese text, choose a voice and preview it. SONNESTRA uses VieNeu-TTS to generate voice-overs that run directly in your browser.',
        benefits: [
          'Natural-sounding Vietnamese voices running directly in the browser.',
          'Download a WAV file for videos, lessons or podcasts.',
          'Nothing to install, and your text is not sent to a third-party service.',
        ],
        steps: [
          'Paste or type the Vietnamese text to read.',
          'Choose a voice and preview it.',
          'Download the WAV file to add to your video.',
        ],
        faqs: [
          { q: 'Can I use the voices in commercial videos?', a: 'Check the terms of use and the content you publish. See also the AI content disclosure page.' },
          { q: 'Is there a length limit?', a: 'Split long text into several parts so previews and downloads are easier to manage.' },
        ],
      },
      zh: {
        title: '越南语文本转语音 AI - VieNeu-TTS | SONNESTRA',
        description: '在浏览器中将越南语文字转换为 AI 语音，并下载 WAV 文件，适用于视频、播客和课程。',
        h1: '越南语 AI 文本转语音',
        intro: '粘贴越南语文字，选择声音并试听。SONNESTRA 使用 VieNeu-TTS 直接在浏览器中生成配音。',
        benefits: [
          '直接在浏览器中运行的自然越南语声音。',
          '下载 WAV 文件，用于视频、课程或播客。',
          '无需安装软件，文字也不会发送给第三方服务。',
        ],
        steps: [
          '粘贴或输入需要朗读的越南语文字。',
          '选择声音并试听。',
          '下载 WAV 文件并添加到视频中。',
        ],
        faqs: [
          { q: '这些声音可以用于商业视频吗？', a: '请查看使用条款和您发布的内容。另请参阅 AI 内容披露页面。' },
          { q: '文字长度有限制吗？', a: '建议将较长的文字分段处理，以便试听和下载。' },
        ],
      },
    },
  },
  {
    slug: 'ai-script-writer',
    target: '/script',
    free: false,
    group: 'video',
    related: ['ai-video-generator', 'product-ad-maker', 'video-translator'],
    copy: {
      vi: {
        title: 'Viết kịch bản video AI - SONNESTRA',
        description: 'Viết kịch bản video ngắn bằng AI theo sản phẩm và mục tiêu quảng cáo, sẵn sàng đưa vào tạo video.',
        h1: 'Viết kịch bản video ngắn bằng AI',
        intro: 'Mô tả sản phẩm và mục tiêu, SONNESTRA viết kịch bản video ngắn theo từng cảnh để bạn dùng trực tiếp khi tạo video.',
        benefits: [
          'Kịch bản chia theo cảnh, dễ chuyển thành mô tả cho từng khung hình.',
          'Điều chỉnh giọng văn, độ dài và đối tượng khán giả.',
          'Có thể đưa thẳng vào công cụ tạo video hoặc lồng tiếng.',
        ],
        steps: [
          'Nhập thông tin sản phẩm và mục tiêu video.',
          'Xem kịch bản và chỉnh sửa từng cảnh.',
          'Chuyển kịch bản sang công cụ tạo video.',
        ],
        faqs: [
          { q: 'Kịch bản có phù hợp với TikTok và Reels không?', a: 'Có. Bạn có thể yêu cầu độ dài ngắn và nhịp nhanh phù hợp với video dọc.' },
          { q: 'Có thể sửa kịch bản sau khi tạo không?', a: 'Có. Chỉnh sửa từng cảnh trước khi tạo video để tiết kiệm credit.' },
        ],
      },
      en: {
        title: 'AI Video Script Writer - SONNESTRA',
        description: 'Write short video scripts with AI based on your product and ad goal, ready to turn into a generated video.',
        h1: 'AI Script Writer for Short Videos',
        intro: 'Describe your product and goal, and SONNESTRA writes a short video script scene by scene that you can use directly when generating video.',
        benefits: [
          'Scripts are split into scenes, easy to turn into shot prompts.',
          'Adjust tone, length and target audience.',
          'Send the script straight to the video generator or to voice-over.',
        ],
        steps: [
          'Enter the product details and the goal of the video.',
          'Review the script and edit each scene.',
          'Send the script to the video generator.',
        ],
        faqs: [
          { q: 'Does it suit TikTok and Reels?', a: 'Yes. You can ask for a short length and a fast pace that fit vertical video.' },
          { q: 'Can I edit the script after it is written?', a: 'Yes. Edit each scene before generating video to avoid wasting credits.' },
        ],
      },
      zh: {
        title: 'AI 视频脚本生成 | SONNESTRA',
        description: '根据产品和广告目标，用 AI 撰写分镜清晰的短视频脚本，可直接发送到视频生成工具，节省构思时间。',
        h1: 'AI 短视频脚本生成',
        intro: '描述产品和目标，SONNESTRA 会按镜头撰写短视频脚本，可直接用于生成视频。',
        benefits: [
          '脚本按镜头划分，便于转换为每个画面的描述。',
          '可调整语气、时长和目标受众。',
          '可直接发送到视频生成工具或配音。',
        ],
        steps: [
          '输入产品信息和视频目标。',
          '查看脚本并逐个镜头修改。',
          '将脚本发送到视频生成工具。',
        ],
        faqs: [
          { q: '适合抖音和 Reels 吗？', a: '适合。您可以要求较短的时长和适合竖屏视频的快节奏。' },
          { q: '写好后可以修改吗？', a: '可以。生成视频前先修改每个镜头，可避免浪费 credit。' },
        ],
      },
    },
  },
  {
    slug: 'ai-music-generator',
    target: '/music',
    free: false,
    group: 'audio',
    related: ['ai-video-generator', 'vietnamese-text-to-speech', 'product-ad-maker'],
    copy: {
      vi: {
        title: 'Tạo nhạc AI cho video - SONNESTRA',
        description: 'Tạo nhạc nền AI theo mô tả cho video quảng cáo và mạng xã hội. Trả theo credit.',
        h1: 'Tạo nhạc AI cho video',
        intro: 'Mô tả không khí và thể loại mong muốn, SONNESTRA tạo nhạc nền để đặt cho video quảng cáo hoặc nội dung mạng xã hội.',
        benefits: [
          'Nhạc nền theo mô tả thể loại, nhịp độ và cảm xúc.',
          'Phù hợp làm nhạc nền cho video sản phẩm và video ngắn.',
          'Trả theo credit, xem chi phí trên trang Sản phẩm.',
        ],
        steps: [
          'Mô tả thể loại, nhịp độ và cảm xúc mong muốn.',
          'Tạo nhạc và nghe thử.',
          'Tải về để ghép vào video.',
        ],
        faqs: [
          { q: 'Nhạc AI có bản quyền không?', a: 'Hãy đọc điều khoản và trang Bản quyền của SONNESTRA trước khi dùng nhạc cho nội dung thương mại.' },
          { q: 'Có thể tạo nhạc cho video đã có sẵn không?', a: 'Bạn có thể tạo nhạc theo độ dài video và ghép vào phần mềm dựng bạn đang dùng.' },
        ],
      },
      en: {
        title: 'AI Music Generator for Videos - SONNESTRA',
        description: 'Generate AI background music from a text description for ads and social videos. Pay per credit.',
        h1: 'AI Music Generator for Videos',
        intro: 'Describe the mood and genre you want, and SONNESTRA creates background music for product ads and social content.',
        benefits: [
          'Background music based on genre, tempo and mood.',
          'Suited to product videos and short-form content.',
          'Pay per credit. Costs are listed on the products page.',
        ],
        steps: [
          'Describe the genre, tempo and mood you want.',
          'Generate the track and preview it.',
          'Download it to add to your video.',
        ],
        faqs: [
          { q: 'Is AI music copyright-free?', a: 'Read the terms and the copyright page before using music in commercial content.' },
          { q: 'Can I match music to an existing video?', a: 'Generate a track close to your video length, then add it in the editor you already use.' },
        ],
      },
      zh: {
        title: 'AI 视频配乐生成 | SONNESTRA',
        description: '根据文字描述生成 AI 背景音乐，适用于广告和社交媒体视频。按 credit 计费。',
        h1: '为视频生成 AI 配乐',
        intro: '描述您想要的氛围和风格，SONNESTRA 即可为产品广告和社交内容生成背景音乐。',
        benefits: [
          '根据风格、节奏和情绪生成背景音乐。',
          '适合产品视频和短视频内容。',
          '按 credit 付费，费用在产品页面列出。',
        ],
        steps: [
          '描述想要的风格、节奏和情绪。',
          '生成音乐并试听。',
          '下载后添加到视频中。',
        ],
        faqs: [
          { q: 'AI 音乐有版权吗？', a: '在将音乐用于商业内容前，请阅读使用条款和版权页面。' },
          { q: '可以为已有的视频配乐吗？', a: '可以按视频时长生成音乐，再在您常用的剪辑软件中添加。' },
        ],
      },
    },
  },
  {
    slug: 'video-translator',
    target: '/translate',
    free: false,
    group: 'video',
    related: ['vietnamese-text-to-speech', 'ai-video-generator', 'ai-script-writer'],
    copy: {
      vi: {
        title: 'Dịch video AI, phụ đề và lồng tiếng - SONNESTRA',
        description: 'Dịch video sang ngôn ngữ khác với phụ đề và lồng tiếng AI. Trả theo credit, phù hợp video ngắn và quảng cáo.',
        h1: 'Dịch video AI, phụ đề và lồng tiếng',
        intro: 'Tải video lên, chọn ngôn ngữ đích và nhận bản dịch có phụ đề hoặc giọng lồng tiếng để đăng cho khán giả mới.',
        benefits: [
          'Tạo phụ đề dịch cho video ngắn và quảng cáo.',
          'Lồng tiếng bản dịch để tiếp cận khán giả không đọc phụ đề.',
          'Trả theo credit theo độ dài video.',
        ],
        steps: [
          'Tải video cần dịch lên.',
          'Chọn ngôn ngữ đích và tùy chọn phụ đề hoặc lồng tiếng.',
          'Kiểm tra kết quả rồi tải về.',
        ],
        faqs: [
          { q: 'Bản dịch có cần kiểm tra lại không?', a: 'Nên kiểm tra, nhất là tên riêng, thuật ngữ và câu quảng cáo, trước khi đăng.' },
          { q: 'Tính phí thế nào?', a: 'Phí tính theo độ dài video và loại đầu ra. Xem bảng giá credit trên trang Bảng giá.' },
        ],
      },
      en: {
        title: 'AI Video Translator with Subtitles and Dubbing - SONNESTRA',
        description: 'Translate videos into other languages with AI subtitles and voice dubbing. Pay per credit, for short videos and ads.',
        h1: 'AI Video Translator: Subtitles and Dubbing',
        intro: 'Upload a video, choose the target language and get a translated version with subtitles or dubbed voice to publish to a new audience.',
        benefits: [
          'Translated subtitles for short videos and ads.',
          'Dubbed voice for viewers who do not read subtitles.',
          'Pay per credit based on video length.',
        ],
        steps: [
          'Upload the video you want to translate.',
          'Choose the target language and subtitles or dubbing.',
          'Review the result and download it.',
        ],
        faqs: [
          { q: 'Should I check the translation?', a: 'Yes. Check names, terms and ad claims before publishing.' },
          { q: 'How is it priced?', a: 'Pricing depends on video length and output type. See the credit price list on the pricing page.' },
        ],
      },
      zh: {
        title: 'AI 视频翻译，字幕与配音 | SONNESTRA',
        description: '使用 AI 字幕和配音将视频翻译成其他语言。按 credit 计费，适合短视频和广告。',
        h1: 'AI 视频翻译：字幕与配音',
        intro: '上传视频，选择目标语言，即可获得带字幕或配音的译文版本，用于面向新受众发布。',
        benefits: [
          '为短视频和广告生成译文字幕。',
          '为不看字幕的观众提供译文配音。',
          '按视频时长以 credit 计费。',
        ],
        steps: [
          '上传需要翻译的视频。',
          '选择目标语言以及字幕或配音选项。',
          '检查结果后下载。',
        ],
        faqs: [
          { q: '译文需要检查吗？', a: '需要。发布前请检查人名、专业术语和广告用语。' },
          { q: '如何计费？', a: '费用取决于视频时长和输出类型。请参阅价格页面的 credit 价格表。' },
        ],
      },
    },
  },
  {
    slug: 'product-ad-maker',
    target: '/minimal-ads',
    free: false,
    group: 'video',
    related: ['ai-video-generator', 'ai-script-writer', 'vietnamese-text-to-speech'],
    copy: {
      vi: {
        title: 'Tạo quảng cáo sản phẩm ngắn bằng AI - SONNESTRA',
        description: 'Biến ảnh sản phẩm thành quảng cáo ngắn tối giản, có giọng đọc tiếng Việt và phụ đề. Trả theo credit.',
        h1: 'Tạo quảng cáo sản phẩm ngắn bằng AI',
        intro: 'Tải ảnh sản phẩm, SONNESTRA tạo quảng cáo ngắn tối giản kèm giọng đọc VieNeu và phụ đề, sẵn sàng đăng bán hàng.',
        benefits: [
          'Từ ảnh sản phẩm có sẵn, không cần quay phim.',
          'Có giọng đọc tiếng Việt VieNeu và phụ đề trong video.',
          'Phù hợp thương mại điện tử và các shop bán trên mạng xã hội.',
        ],
        steps: [
          'Tải ảnh sản phẩm và nhập thông điệp chính.',
          'Chọn giọng đọc và kiểu phụ đề.',
          'Tạo quảng cáo rồi tải về.',
        ],
        faqs: [
          { q: 'Cần ảnh sản phẩm như thế nào?', a: 'Ảnh rõ nét, nền đơn giản và sản phẩm nằm giữa khung hình cho kết quả tốt nhất.' },
          { q: 'Có giọng đọc tiếng Anh không?', a: 'Giọng đọc chính là tiếng Việt. Bạn có thể tạo phụ đề tiếng Anh hoặc dùng công cụ dịch video.' },
        ],
      },
      en: {
        title: 'AI Product Ad Maker for Short Videos - SONNESTRA',
        description: 'Turn product photos into minimal short ads with a Vietnamese voice-over and subtitles. Pay per credit.',
        h1: 'AI Product Ad Maker for Short Videos',
        intro: 'Upload product photos and SONNESTRA creates minimal short ads with a VieNeu voice-over and subtitles, ready to post for sales.',
        benefits: [
          'Built from existing product photos, no filming needed.',
          'Includes a Vietnamese VieNeu voice-over and subtitles.',
          'Suited to e-commerce shops and social-media sellers.',
        ],
        steps: [
          'Upload product photos and enter the main message.',
          'Choose a voice and subtitle style.',
          'Generate the ad and download it.',
        ],
        faqs: [
          { q: 'What product photos work best?', a: 'Sharp images, simple backgrounds and the product centred in the frame give the best results.' },
          { q: 'Is there an English voice-over?', a: 'The voice-over is Vietnamese. You can add English subtitles or use the video translator.' },
        ],
      },
      zh: {
        title: 'AI 产品短视频广告制作 | SONNESTRA',
        description: '将产品图片制作成极简短视频广告，内含越南语配音和字幕，适合电商店铺和社交媒体销售。按 credit 计费。',
        h1: 'AI 产品短视频广告制作',
        intro: '上传产品图片，SONNESTRA 即可制作带 VieNeu 越南语配音和字幕的极简短视频广告，可直接用于销售推广。',
        benefits: [
          '基于现有产品图片制作，无需拍摄。',
          '视频内含 VieNeu 越南语配音和字幕。',
          '适合电商店铺和社交媒体卖家。',
        ],
        steps: [
          '上传产品图片并输入核心信息。',
          '选择配音和字幕样式。',
          '生成广告并下载。',
        ],
        faqs: [
          { q: '什么样的产品图片效果最好？', a: '清晰的图片、简洁的背景，以及位于画面中央的产品，效果最佳。' },
          { q: '有英语配音吗？', a: '配音为越南语。您可以添加英文字幕，或使用视频翻译工具。' },
        ],
      },
    },
  },
  {
    slug: 'free-image-compressor',
    target: '/image-compressor',
    free: true,
    group: 'free',
    related: ['free-pixel-art-tool', 'free-ai-image-generator', 'free-ai-video-generator'],
    copy: {
      vi: {
        title: 'Nén ảnh online miễn phí, đổi sang WEBP - SONNESTRA',
        description: 'Nén ảnh JPG, PNG, WEBP online miễn phí, đổi định dạng và thu nhỏ kích thước. Ảnh xử lý trên máy bạn, không cần đăng ký.',
        h1: 'Nén ảnh online miễn phí',
        intro: 'Giảm dung lượng ảnh, đổi sang WEBP, JPG hoặc PNG và thu nhỏ cạnh dài nhất. Ảnh được xử lý ngay trên trình duyệt, không tải lên máy chủ.',
        benefits: [
          'Nén nhiều ảnh cùng lúc, không cần đăng ký hay tốn credit.',
          'Đổi sang WEBP để trang web tải nhanh hơn.',
          'Ảnh không rời khỏi máy của bạn.',
        ],
        steps: [
          'Kéo ảnh vào trang hoặc bấm để chọn.',
          'Chọn định dạng, chất lượng và kích thước.',
          'Bấm nén rồi tải từng ảnh về.',
        ],
        faqs: [
          { q: 'Ảnh có bị lưu trên máy chủ không?', a: 'Không. Việc nén diễn ra trong trình duyệt của bạn và không có bước tải ảnh lên.' },
          { q: 'Nên chọn định dạng nào?', a: 'WEBP cho dung lượng nhỏ nhất. JPG phù hợp ảnh chụp. PNG giữ nguyên chất lượng khi cần nền trong suốt.' },
        ],
      },
      en: {
        title: 'Free Online Image Compressor, Convert to WEBP - SONNESTRA',
        description: 'Compress JPG, PNG and WEBP images online for free, convert formats and resize. Processed on your device, no sign-up.',
        h1: 'Free Online Image Compressor',
        intro: 'Reduce file size, convert to WEBP, JPG or PNG, and resize the longest side. Images are processed in your browser and never uploaded to a server.',
        benefits: [
          'Compress many images at once, with no sign-up and no credits.',
          'Convert to WEBP so web pages load faster.',
          'Your images stay on your device.',
        ],
        steps: [
          'Drop images onto the page or click to choose them.',
          'Pick the format, quality and size.',
          'Click compress and download each image.',
        ],
        faqs: [
          { q: 'Are my images stored on a server?', a: 'No. Compression happens in your browser and there is no upload step.' },
          { q: 'Which format should I choose?', a: 'WEBP gives the smallest files. JPG suits photos. PNG keeps quality and transparency when you need it.' },
        ],
      },
      zh: {
        title: '免费在线图片压缩，转换为 WEBP | SONNESTRA',
        description: '免费在线压缩 JPG、PNG、WEBP 图片，转换格式并缩小尺寸。在您的设备上处理，无需注册。',
        h1: '免费在线图片压缩',
        intro: '减小文件体积，转换为 WEBP、JPG 或 PNG，并缩小长边尺寸。图片在浏览器中处理，不会上传到服务器。',
        benefits: [
          '可一次压缩多张图片，无需注册，也不消耗 credit。',
          '转换为 WEBP，使网页加载更快。',
          '图片始终保留在您的设备上。',
        ],
        steps: [
          '将图片拖入页面，或点击选择。',
          '选择格式、质量和尺寸。',
          '点击压缩，然后逐张下载。',
        ],
        faqs: [
          { q: '图片会被保存到服务器吗？', a: '不会。压缩在您的浏览器中完成，没有上传步骤。' },
          { q: '应该选择哪种格式？', a: 'WEBP 文件最小。JPG 适合照片。PNG 在需要透明背景时保持画质。' },
        ],
      },
    },
  },
  {
    slug: 'free-pixel-art-tool',
    target: '/pixel-tool',
    free: true,
    group: 'free',
    related: ['free-image-compressor', 'free-ai-image-generator', 'free-ai-video-generator'],
    copy: {
      vi: {
        title: 'Pixel hóa ảnh miễn phí online - SONNESTRA',
        description: 'Pixel hóa ảnh ngay trên trình duyệt: chỉnh kích thước pixel, độ sáng, tương phản và số màu. Không tốn credit.',
        h1: 'Pixel hóa ảnh miễn phí online',
        intro: 'Biến ảnh thường thành ảnh pixel art. Chỉnh kích thước pixel và bảng màu rồi tải về, toàn bộ xử lý diễn ra trên trình duyệt.',
        benefits: [
          'Điều chỉnh kích thước pixel, độ sáng, tương phản và bão hòa.',
          'Giới hạn số màu để có phong cách pixel art rõ ràng.',
          'Miễn phí, không cần đăng ký hay tốn credit.',
        ],
        steps: [
          'Tải ảnh lên trang.',
          'Chỉnh kích thước pixel và số màu cho đến khi vừa ý.',
          'Tải ảnh pixel về.',
        ],
        faqs: [
          { q: 'Ảnh pixel có dùng cho trò chơi hoặc sticker được không?', a: 'Được. Kích thước pixel nhỏ giúp ảnh có phong cách retro phù hợp cho avatar và sticker.' },
          { q: 'Ảnh của tôi có được gửi đi không?', a: 'Việc pixel hóa diễn ra trên trình duyệt của bạn.' },
        ],
      },
      en: {
        title: 'Free Online Image Pixelator - SONNESTRA',
        description: 'Pixelate images in your browser: adjust pixel size, brightness, contrast and colour count. No credits used.',
        h1: 'Free Online Image Pixelator',
        intro: 'Turn ordinary photos into pixel art. Adjust pixel size and palette, then download the result. Everything runs in your browser.',
        benefits: [
          'Adjust pixel size, brightness, contrast and saturation.',
          'Limit the colour count for a clear pixel-art look.',
          'Free, with no sign-up and no credits.',
        ],
        steps: [
          'Upload an image to the page.',
          'Adjust pixel size and colour count until it looks right.',
          'Download the pixel image.',
        ],
        faqs: [
          { q: 'Can I use pixel art for games or stickers?', a: 'Yes. Small pixel sizes give a retro look that suits avatars and stickers.' },
          { q: 'Is my image sent anywhere?', a: 'Pixelation happens in your browser.' },
        ],
      },
      zh: {
        title: '免费在线图片像素化 | SONNESTRA',
        description: '在浏览器中将图片像素化：可调整像素大小、亮度、对比度和颜色数量。不消耗 credit。',
        h1: '免费在线图片像素化',
        intro: '将普通照片变成像素画。调整像素大小和色板后下载结果，全部处理都在浏览器中完成。',
        benefits: [
          '可调整像素大小、亮度、对比度和饱和度。',
          '限制颜色数量，呈现清晰的像素画风格。',
          '免费使用，无需注册，也不消耗 credit。',
        ],
        steps: [
          '将图片上传到页面。',
          '调整像素大小和颜色数量，直到满意。',
          '下载像素图片。',
        ],
        faqs: [
          { q: '像素画可以用于游戏或贴纸吗？', a: '可以。较小的像素尺寸呈现复古风格，适合头像和贴纸。' },
          { q: '我的图片会被发送到其他地方吗？', a: '不会。像素化完全在您的浏览器中完成，图片不会发送到任何服务器。' },
        ],
      },
    },
  },
];

export const SERVICE_SLUGS = SERVICES.map((s) => s.slug);

export function getService(slug: string): ServiceDef | undefined {
  return SERVICES.find((s) => s.slug === slug);
}

/** Đường dẫn trang dịch vụ (chưa có tiền tố ngôn ngữ). */
export function servicePath(slug: string): string {
  return `/services/${slug}`;
}

/**
 * Dữ liệu SoftwareApplication (JSON-LD) cho một công cụ. Dịch vụ miễn phí có Offer giá 0 để khớp với thực tế.
 * Chỉ mô tả những gì trang thực sự hiển thị.
 */
export function serviceJsonLd(slug: string, locale: Locale, origin: string) {
  const svc = getService(slug);
  if (!svc) return null;
  const copy = svc.copy[locale];
  const base = origin.replace(/\/$/, '');
  const url = `${base}${LOCALE_PREFIX[locale]}${servicePath(slug)}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: copy.h1,
    description: copy.description,
    url,
    operatingSystem: 'Web',
    applicationCategory: 'MultimediaApplication',
    inLanguage: HTML_LANG[locale],
    publisher: { '@type': 'Organization', name: BRAND.name, url: base },
    ...(svc.free
      ? { isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'VND' } }
      : {}),
  };
}

/** FAQPage (JSON-LD) chỉ gồm các câu hỏi hiển thị thật trên trang dịch vụ. */
export function serviceFaqJsonLd(slug: string, locale: Locale) {
  const svc = getService(slug);
  if (!svc) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: svc.copy[locale].faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}
