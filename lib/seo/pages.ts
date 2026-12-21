import type { Metadata } from 'next';
import { BRAND } from '@/config/brand';
import { withSeo } from '@/lib/seo/meta';
import type { Locale } from '@/lib/i18n/config';

/**
 * Nội dung SEO của từng trang công khai, viết riêng cho ba ngôn ngữ (vi, en, zh).
 * Mỗi trang có: tiêu đề (chứa từ khóa chính), mô tả (120–160 ký tự), và danh sách ngôn ngữ có bản thật.
 * Trang chỉ có một ngôn ngữ (ví dụ trang MCP tiếng Việt) được đánh dấu locales: ['vi'] để không lập chỉ mục bản sao.
 */

type Localized = Record<Locale, string>;

export interface PageSeo {
  path: string;
  title: Localized;
  description: Localized;
  keywords: Record<Locale, string[]>;
  /** Các ngôn ngữ có nội dung thật cho trang này. */
  locales: Locale[];
  /** Trang công khai cần lập chỉ mục (mặc định: có). */
  index?: boolean;
}

const ALL: Locale[] = ['vi', 'en', 'zh'];

export const PAGE_SEO = {
  home: {
    path: '/',
    title: {
      vi: 'SONNESTRA - Tạo Video AI Chuẩn Điện Ảnh cho Nhà Sáng Tạo & Thương Hiệu',
      en: 'SONNESTRA - AI Cinematic Video Creation for Creators & Brands',
      zh: 'SONNESTRA - 电影级 AI 视频生成平台 | 文生视频与图生视频',
    },
    description: {
      vi: 'Biến mô tả và ảnh tham chiếu thành video AI chuẩn điện ảnh. Tính phí theo credit, nạp qua chuyển khoản tự động, không phí duy trì.',
      en: 'Turn text prompts and reference images into cinematic AI videos. Pay per credit, with automatic bank-transfer top-ups and no monthly fee.',
      zh: '将文字描述和参考图片转换为电影级 AI 视频。按 credit 计费，支持自动银行转账充值，无月费，适合创作者与电商品牌。',
    },
    keywords: {
      vi: ['tạo video AI', 'video AI Việt Nam', 'tạo video bằng AI', 'video quảng cáo AI', 'video TikTok AI', 'SONNESTRA'],
      en: ['AI video generator', 'text to video AI', 'image to video AI', 'AI video for marketing', 'SONNESTRA'],
      zh: ['AI视频生成', '文生视频', '图生视频', 'AI短视频', '电商视频', 'SONNESTRA'],
    },
    locales: ALL,
  },
  pricing: {
    path: '/pricing',
    title: {
      vi: 'Bảng giá Gói Credit & Gói Tháng - SONNESTRA AI Video',
      en: 'Credit Packs & Membership Pricing - SONNESTRA AI Video',
      zh: 'Credit 充值价格与会员套餐 - SONNESTRA AI 视频',
    },
    description: {
      vi: 'Bảng giá nạp credit tạo video AI minh bạch, thanh toán chuyển khoản ngân hàng SePay tự động, không phí duy trì.',
      en: 'Transparent AI video credit pricing with automatic bank transfer payments through SePay and no maintenance fees.',
      zh: 'AI 视频 credit 价格透明，通过 SePay 自动银行转账付款，无维护费用。查看各套餐与每次生成的 credit 消耗。',
    },
    keywords: {
      vi: ['bảng giá tạo video AI', 'nạp credit video AI', 'gói credit AI video', 'giá tạo video AI'],
      en: ['AI video pricing', 'AI video credits', 'AI video subscription', 'AI video cost'],
      zh: ['AI视频价格', 'AI视频credit', 'AI视频套餐', 'AI视频收费'],
    },
    locales: ALL,
  },
  products: {
    path: '/products',
    title: {
      vi: 'Sản phẩm - SONNESTRA Động cơ tạo video & ảnh AI',
      en: 'Products - SONNESTRA AI Video & Image Engines',
      zh: '产品 - SONNESTRA AI 视频与图片生成引擎',
    },
    description: {
      vi: 'Các động cơ tạo video, tạo ảnh và công cụ hỗ trợ của SONNESTRA kèm mức credit cho từng tác vụ.',
      en: 'SONNESTRA video engines, image generation and support tools, with the credit cost of each task.',
      zh: 'SONNESTRA 的视频生成引擎、图片生成与辅助工具一览，并列出每项功能的 credit 消耗，帮助您按需选择。',
    },
    keywords: {
      vi: ['động cơ tạo video AI', 'tạo ảnh AI', 'công cụ video AI'],
      en: ['AI video engines', 'AI image generation', 'AI video tools'],
      zh: ['AI视频引擎', 'AI图片生成', 'AI视频工具'],
    },
    locales: ALL,
  },
  videos: {
    path: '/videos',
    title: {
      vi: 'Thư viện video AI - Tạo bằng SONNESTRA',
      en: 'AI Video Library - Made with SONNESTRA',
      zh: 'AI 视频库 - 使用 SONNESTRA 制作',
    },
    description: {
      vi: 'Xem video AI tạo bằng SONNESTRA: quảng cáo sản phẩm, video kể chuyện, lookbook thời trang và nhiều hơn nữa. Xem miễn phí, không cần đăng ký.',
      en: 'Watch AI-generated videos made with SONNESTRA: product ads, short stories, fashion lookbooks and more. Free to watch, no sign-up.',
      zh: '观看使用 SONNESTRA 制作的 AI 视频：产品广告、短篇故事、时尚 lookbook 等。免费观看，无需注册，随时获取灵感。',
    },
    keywords: {
      vi: ['video AI', 'thư viện video AI', 'video AI quảng cáo'],
      en: ['AI video gallery', 'AI video examples', 'AI short videos'],
      zh: ['AI视频案例', 'AI视频库', 'AI短视频示例'],
    },
    locales: ALL,
  },
  voice: {
    path: '/voice',
    title: {
      vi: 'Giọng đọc tiếng Việt AI - VieNeu-TTS trên trình duyệt - SONNESTRA',
      en: 'Vietnamese Text-to-Speech - VieNeu-TTS in Your Browser - SONNESTRA',
      zh: '越南语文本转语音 - 浏览器内 VieNeu-TTS - SONNESTRA',
    },
    description: {
      vi: 'Tạo giọng đọc tiếng Việt VieNeu-TTS ngay trên trình duyệt và tải về file WAV, không cần cài đặt phần mềm.',
      en: 'Generate Vietnamese voice-overs with VieNeu-TTS directly in your browser and download a WAV file. No software to install.',
      zh: '在浏览器中直接使用 VieNeu-TTS 生成越南语配音，并下载 WAV 音频文件，无需安装任何软件，适合短视频与课件。',
    },
    keywords: {
      vi: ['giọng đọc tiếng Việt', 'text to speech tiếng Việt', 'đọc văn bản tiếng Việt AI'],
      en: ['Vietnamese text to speech', 'Vietnamese TTS', 'Vietnamese voice over AI'],
      zh: ['越南语语音合成', '越南语TTS', '越南语配音'],
    },
    locales: ALL,
  },
  updates: {
    path: '/updates',
    title: {
      vi: 'Cập nhật - SONNESTRA',
      en: 'Updates - SONNESTRA',
      zh: '更新日志 - SONNESTRA',
    },
    description: {
      vi: 'Lịch sử cập nhật và tính năng mới của SONNESTRA: nâng cấp video, giọng đọc, nhạc và các công cụ mới nhất.',
      en: 'SONNESTRA release notes and new features: updates to video generation, voice, music and creative tools.',
      zh: 'SONNESTRA 的版本更新记录与新功能介绍，持续展示视频生成、语音、音乐等工具的改进与新增能力。',
    },
    keywords: {
      vi: ['cập nhật SONNESTRA', 'tính năng mới'],
      en: ['SONNESTRA updates', 'release notes'],
      zh: ['SONNESTRA更新', '新功能'],
    },
    locales: ALL,
  },
  mcp: {
    path: '/mcp',
    title: {
      vi: 'Tích hợp MCP cho Antigravity - SONNESTRA',
      en: 'MCP Integration for Antigravity - SONNESTRA',
      zh: 'Antigravity 的 MCP 集成 - SONNESTRA',
    },
    description: {
      vi: 'Kết nối SONNESTRA với Google Antigravity qua MCP: tạo video, giọng đọc VieNeu và nhạc ngay trong chat. Tải bộ cài đặt và hướng dẫn tiếng Việt.',
      en: 'Connect SONNESTRA to Google Antigravity through MCP to create videos, voice-overs and music inside the chat.',
      zh: '通过 MCP 将 SONNESTRA 接入 Google Antigravity，在聊天窗口中直接生成视频、配音和音乐。',
    },
    keywords: { vi: ['MCP Antigravity', 'tích hợp MCP', 'SONNESTRA MCP'], en: [], zh: [] },
    locales: ['vi'],
  },
  platform: {
    path: '/platform',
    title: {
      vi: 'SONNESTRA Platform - Video, giọng đọc, nhạc và MCP cho AI',
      en: 'SONNESTRA Platform - AI Video, Voice, Music & MCP',
      zh: 'SONNESTRA 平台 - AI 视频、语音、音乐与 MCP',
    },
    description: {
      vi: 'SONNESTRA Platform: tạo video AI, giọng đọc VieNeu tiếng Việt, nhạc Artes 1.0 Music, ảnh, quảng cáo ngắn và tích hợp MCP cho Antigravity.',
      en: 'SONNESTRA Platform: AI video, Vietnamese voice (VieNeu-TTS), music, images, short ads and MCP integration for Antigravity.',
      zh: 'SONNESTRA 平台：AI 视频生成、越南语语音 VieNeu-TTS、音乐、图片、短广告以及 Antigravity 的 MCP 集成。',
    },
    keywords: { vi: ['SONNESTRA Platform', 'video AI tiếng Việt'], en: [], zh: [] },
    locales: ['vi'],
  },
  chat: {
    path: '/chat',
    title: {
      vi: 'Artes Chat - Trợ lý AI tiếng Việt của SONNESTRA',
      en: 'Artes Chat - Vietnamese AI assistant by SONNESTRA',
      zh: 'Artes Chat - SONNESTRA 越南语 AI 助手',
    },
    description: {
      vi: 'Artes Chat là trợ lý AI tiếng Việt: trò chuyện, viết và sửa mã nguồn, nhập bằng giọng nói, lưu lịch sử hội thoại.',
      en: 'Artes Chat is a Vietnamese AI assistant for conversation, writing and code editing, with voice input and saved chat history.',
      zh: 'Artes Chat 是越南语 AI 助手，支持对话、写作和代码编辑，可语音输入并保存聊天记录。',
    },
    keywords: {
      vi: ['chat AI tiếng Việt', 'trợ lý AI tiếng Việt', 'Artes Chat', 'chatbot tiếng Việt'],
      en: ['Vietnamese AI chat', 'Vietnamese AI assistant', 'Artes Chat'],
      zh: ['越南语 AI 聊天', 'Artes Chat'],
    },
    locales: ALL,
  },
  pixelTool: {
    path: '/pixel-tool',
    title: {
      vi: 'Công cụ pixel hóa ảnh - SONNESTRA',
      en: 'Pixel Art Image Tool - SONNESTRA',
      zh: '图片像素化工具 - SONNESTRA',
    },
    description: {
      vi: 'Pixel hóa ảnh ngay trên trình duyệt: chỉnh kích thước pixel, độ sáng, tương phản, bão hòa và số màu. Không tốn credit.',
      en: 'Pixelate images in your browser: adjust pixel size, brightness, contrast, saturation and colour count. No credits used.',
      zh: '在浏览器中将图片像素化，可调整像素大小、亮度、对比度、饱和度和颜色数量。免费使用，不消耗 credit。',
    },
    keywords: {
      vi: ['pixel hóa ảnh', 'công cụ pixel art', 'làm ảnh pixel online'],
      en: ['pixel art converter', 'image pixelator', 'pixelate image online'],
      zh: ['图片像素化', '像素画工具', '在线像素化'],
    },
    locales: ['vi'],
  },
  services: {
    path: '/services',
    title: {
      vi: 'Dịch vụ & công cụ AI miễn phí - SONNESTRA',
      en: 'AI Services & Free Tools - SONNESTRA',
      zh: 'AI 服务与免费工具 - SONNESTRA',
    },
    description: {
      vi: 'Tạo video AI, tạo ảnh AI, giọng đọc tiếng Việt, viết kịch bản, tạo nhạc, dịch video và các công cụ miễn phí không cần đăng ký.',
      en: 'AI video and image generation, Vietnamese text-to-speech, script writing, music, video translation and free tools that need no sign-up.',
      zh: '一站式 AI 服务：视频与图片生成、越南语语音、脚本撰写、配乐、视频翻译，以及无需注册的免费工具。',
    },
    keywords: {
      vi: ['dịch vụ AI', 'công cụ AI miễn phí', 'tạo video AI', 'tạo ảnh AI'],
      en: ['AI services', 'free AI tools', 'AI video generator', 'AI image generator'],
      zh: ['AI服务', '免费AI工具', 'AI视频生成', 'AI图片生成'],
    },
    locales: ALL,
  },
  imageCompressor: {
    path: '/image-compressor',
    title: {
      vi: 'Nén ảnh online miễn phí, đổi WEBP - SONNESTRA',
      en: 'Free Image Compressor & Converter - SONNESTRA',
      zh: '免费图片压缩与格式转换 - SONNESTRA',
    },
    description: {
      vi: 'Nén ảnh JPG, PNG, WEBP online miễn phí, đổi định dạng và thu nhỏ kích thước. Ảnh được xử lý trên máy bạn, không cần đăng ký.',
      en: 'Compress JPG, PNG and WEBP images online for free, convert formats and resize. Processed on your device, no sign-up needed.',
      zh: '免费在线压缩 JPG、PNG、WEBP 图片，转换格式并缩小尺寸。在您的设备上处理，无需注册。',
    },
    keywords: {
      vi: ['nén ảnh online', 'đổi ảnh sang WEBP', 'giảm dung lượng ảnh', 'nén ảnh miễn phí'],
      en: ['image compressor', 'compress images online', 'convert to WEBP', 'reduce image size'],
      zh: ['图片压缩', '在线压缩图片', '转换WEBP', '减小图片体积'],
    },
    locales: ALL,
  },
  terms: {
    path: '/terms',
    title: {
      vi: 'Điều khoản Dịch vụ - SONNESTRA',
      en: 'Terms of Service - SONNESTRA',
      zh: '服务条款 - SONNESTRA',
    },
    description: {
      vi: 'Điều khoản sử dụng dịch vụ tạo video AI SONNESTRA: tài khoản, credit, quy tắc sử dụng, quyền sở hữu nội dung và trách nhiệm.',
      en: 'Terms of use for SONNESTRA’s AI video service: accounts, credits, acceptable use, content ownership and liability.',
      zh: '使用 SONNESTRA AI 视频服务的条款：账户、credit、合理使用规则、内容所有权与责任说明，使用前请仔细阅读。',
    },
    keywords: { vi: ['điều khoản SONNESTRA'], en: ['SONNESTRA terms'], zh: ['SONNESTRA服务条款'] },
    locales: ALL,
  },
  privacy: {
    path: '/privacy',
    title: {
      vi: 'Chính sách Bảo mật - SONNESTRA',
      en: 'Privacy Policy - SONNESTRA',
      zh: '隐私政策 - SONNESTRA',
    },
    description: {
      vi: 'Chính sách bảo mật thông tin và dữ liệu cá nhân tại SONNESTRA: dữ liệu nào được thu thập, lưu ở đâu, chia sẻ với ai và quyền của bạn.',
      en: 'How SONNESTRA collects, stores and shares personal data, where it is kept, who receives it and your rights.',
      zh: 'SONNESTRA 如何收集、存储和共享个人数据，数据保存在何处、由谁接收，以及您依法享有的权利与联系方式。',
    },
    keywords: { vi: ['chính sách bảo mật SONNESTRA'], en: ['SONNESTRA privacy policy'], zh: ['SONNESTRA隐私政策'] },
    locales: ALL,
  },
  refund: {
    path: '/refund',
    title: {
      vi: 'Chính sách Hoàn tiền & Bảo lưu Credit - SONNESTRA',
      en: 'Refund & Credit Reservation Policy - SONNESTRA',
      zh: '退款与 Credit 保留政策 - SONNESTRA',
    },
    description: {
      vi: 'Hoàn credit tự động khi tác vụ lỗi, điều kiện hoàn tiền VND, cách xử lý giao dịch chưa khớp và quy trình khiếu nại tại SONNESTRA.',
      en: 'Automatic credit refunds when a job fails, VND refund conditions, handling of unmatched transfers and the complaint process at SONNESTRA.',
      zh: 'SONNESTRA 任务失败时自动退还 credit 的规则、越南盾退款条件、未匹配转账的处理方式以及投诉流程说明。',
    },
    keywords: { vi: ['hoàn tiền SONNESTRA', 'hoàn credit'], en: ['SONNESTRA refund', 'credit refund'], zh: ['SONNESTRA退款', 'credit退还'] },
    locales: ALL,
  },
  contentPolicy: {
    path: '/content-policy',
    title: {
      vi: 'Tiêu chuẩn Nội dung AI - SONNESTRA',
      en: 'AI Content Standards - SONNESTRA',
      zh: 'AI 内容标准 - SONNESTRA',
    },
    description: {
      vi: 'Quy tắc nội dung, ranh giới đạo đức và quy trình xử lý vi phạm khi tạo video bằng trí tuệ nhân tạo tại SONNESTRA.',
      en: 'Content rules, ethical boundaries and the violation process when creating AI-generated videos at SONNESTRA.',
      zh: 'SONNESTRA 生成 AI 视频时的内容规则、道德边界以及违规处理流程，帮助创作者合规制作内容。',
    },
    keywords: { vi: ['tiêu chuẩn nội dung AI'], en: ['AI content standards'], zh: ['AI内容标准'] },
    locales: ALL,
  },
  policies: {
    path: '/policies',
    title: {
      vi: 'Trung tâm chính sách - SONNESTRA',
      en: 'Policy Center - SONNESTRA',
      zh: '政策中心 - SONNESTRA',
    },
    description: {
      vi: 'Tổng hợp điều khoản, quyền riêng tư, hoàn tiền, nội dung, bản quyền, cookie và bảo mật của SONNESTRA.',
      en: 'Summary of the terms, privacy, refund, content, copyright, cookie and security policies of SONNESTRA.',
      zh: 'SONNESTRA 的条款、隐私、退款、内容、版权、Cookie 与安全政策汇总，方便您快速查阅所有规则。',
    },
    keywords: { vi: ['chính sách SONNESTRA'], en: ['SONNESTRA policies'], zh: ['SONNESTRA政策'] },
    locales: ALL,
  },
  security: {
    path: '/security',
    title: {
      vi: 'Bảo mật Hệ thống & Tài khoản - SONNESTRA',
      en: 'System & Account Security - SONNESTRA',
      zh: '系统与账户安全 - SONNESTRA',
    },
    description: {
      vi: 'Cách SONNESTRA bảo vệ tài khoản, dữ liệu, video, ảnh tham chiếu và thanh toán; cách báo cáo lỗ hổng bảo mật.',
      en: 'How SONNESTRA protects accounts, data, videos, reference images and payments, and how to report a security vulnerability.',
      zh: 'SONNESTRA 如何保护您的账户、数据、视频、参考图片和付款安全，以及如何报告安全漏洞与问题。',
    },
    keywords: { vi: ['bảo mật SONNESTRA'], en: ['SONNESTRA security'], zh: ['SONNESTRA安全'] },
    locales: ALL,
  },
  cookies: {
    path: '/cookies',
    title: {
      vi: 'Chính sách cookie - SONNESTRA',
      en: 'Cookie Policy - SONNESTRA',
      zh: 'Cookie 政策 - SONNESTRA',
    },
    description: {
      vi: 'Danh sách cookie và bộ nhớ trình duyệt mà SONNESTRA sử dụng, mục đích, và cách thay đổi lựa chọn của bạn.',
      en: 'The cookies and browser storage SONNESTRA uses, their purposes, and how to change your choices.',
      zh: 'SONNESTRA 使用的 Cookie 与浏览器存储清单、各自用途，以及如何更改您在本站的 Cookie 选择。',
    },
    keywords: { vi: ['cookie SONNESTRA'], en: ['SONNESTRA cookies'], zh: ['SONNESTRA Cookie'] },
    locales: ALL,
  },
  copyright: {
    path: '/copyright',
    title: {
      vi: 'Bản quyền & gỡ nội dung - SONNESTRA',
      en: 'Copyright & Takedowns - SONNESTRA',
      zh: '版权与内容下架 - SONNESTRA',
    },
    description: {
      vi: 'Quy trình thông báo vi phạm bản quyền, phản đối và chính sách tài khoản tái phạm của SONNESTRA.',
      en: 'The copyright notice process, counter-notices and repeat-infringer policy of SONNESTRA.',
      zh: 'SONNESTRA 的版权侵权通知流程、反通知提交方式及重复侵权账户政策，并提供版权权利人的内容下架指引。',
    },
    keywords: { vi: ['bản quyền SONNESTRA', 'gỡ nội dung'], en: ['SONNESTRA copyright'], zh: ['SONNESTRA版权'] },
    locales: ALL,
  },
  aiDisclosure: {
    path: '/ai-disclosure',
    title: {
      vi: 'Minh bạch nội dung do AI tạo - SONNESTRA',
      en: 'AI-Generated Content Disclosure - SONNESTRA',
      zh: 'AI 生成内容披露 - SONNESTRA',
    },
    description: {
      vi: 'Cách SONNESTRA và người dùng công bố, gắn nhãn và sử dụng video, ảnh và giọng nói do AI tạo.',
      en: 'How SONNESTRA and its users disclose, label and use AI-generated video, images and voices.',
      zh: 'SONNESTRA 与用户如何披露、标注和使用 AI 生成的视频、图片与语音内容，以及相关的透明度要求。',
    },
    keywords: { vi: ['nội dung do AI tạo', 'gắn nhãn AI'], en: ['AI content disclosure'], zh: ['AI内容标识'] },
    locales: ALL,
  },
} satisfies Record<string, PageSeo>;

export type PageKey = keyof typeof PAGE_SEO;

/** Mỗi trang có thể giới hạn ngôn ngữ; bản không có nội dung thật sẽ không được lập chỉ mục. */
export function pageSeo(key: PageKey, locale: Locale, extra: Partial<Metadata> = {}): Metadata {
  const page: PageSeo = PAGE_SEO[key];
  const indexable = (page.index ?? true) && page.locales.includes(locale);
  const base: Metadata = {
    title: page.title[locale] ?? page.title.vi,
    description: page.description[locale] ?? page.description.vi,
    keywords: [...page.keywords[locale]],
    applicationName: BRAND.name,
    robots: indexable
      ? { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } }
      : { index: false, follow: true },
  };
  return withSeo({ ...base, ...extra }, page.path, locale, page.locales);
}
