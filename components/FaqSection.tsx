'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface FaqItem {
  q: string;
  a: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    q: 'Credit được tính như thế nào khi tạo video?',
    a: 'Mỗi video ngắn tiêu chuẩn (thời lượng 5 giây, độ phân giải 720p) tiêu tốn 10 credit. Nếu bạn chọn thời lượng 10 giây hoặc độ phân giải Full HD 1080p, chi phí sẽ là 15 đến 30 credit. Chi phí chính xác luôn được tính toán và hiển thị minh bạch trước khi bạn bấm nút xác nhận tạo video.',
  },
  {
    q: 'Nếu hệ thống tạo video thất bại, credit có được hoàn lại không?',
    a: 'Có. Chúng tôi áp dụng chính sách hoàn trả tự động 100% credit vào tài khoản của bạn ngay khi tác vụ gặp lỗi kỹ thuật hoặc hết thời gian xử lý. Hệ thống ghi nhận nhật ký hoàn credit minh bạch trong bảng điều khiển và đảm bảo không trừ credit oan.',
  },
  {
    q: 'Thời gian hoàn thành một video là bao lâu?',
    a: 'Thông thường mỗi video ngắn từ 5 đến 10 giây được kết xuất trong khoảng 60 đến 120 giây tùy thuộc vào độ phức tạp của mô tả và lưu lượng hàng đợi GPU tại thời điểm đó. Bạn có thể theo dõi tiến độ thời gian thực ngay trên màn hình.',
  },
  {
    q: 'Tôi có toàn quyền sở hữu thương mại video đã tạo không?',
    a: 'Có. Mọi video do tài khoản của bạn tạo ra thuộc toàn quyền sở hữu của bạn, bao gồm quyền phân phối, thương mại hóa, sử dụng chạy quảng cáo trên TikTok, Facebook, YouTube Shorts, sàn thương mại điện tử Shopee/Lazada mà không chịu thêm bất kỳ khoản phí tác quyền nào.',
  },
  {
    q: 'Nền tảng hỗ trợ những định dạng và tỉ lệ khung hình nào?',
    a: 'Chúng tôi hỗ trợ 3 tỉ lệ khung hình chuẩn: 9:16 (video dọc tối ưu cho TikTok, Instagram Reels, Shorts), 16:9 (video ngang cho YouTube, màn hình máy tính), và 1:1 (video vuông cho bài đăng mạng xã hội). Video hoàn thiện ở định dạng MP4 codec H.264 tương thích mọi thiết bị.',
  },
  {
    q: 'Cách thức thanh toán qua chuyển khoản ngân hàng SePay như thế nào?',
    a: 'Sau khi chọn gói credit, màn hình sẽ hiển thị thông tin chuyển khoản kèm mã QR VietQR và mã nội dung đơn hàng (ví dụ: SN829104). Bạn chỉ cần mở ứng dụng ngân hàng quét mã QR hoặc chuyển đúng số tiền với nội dung mã đơn hàng. Cổng SePay sẽ ghi nhận giao dịch và tự động nạp credit vào tài khoản của bạn chỉ sau vài giây.',
  },
  {
    q: 'Tôi có cần cài đặt phần mềm hay có máy tính cấu hình mạnh không?',
    a: 'Không. Toàn bộ quá trình tính toán và dựng video AI được thực hiện trên cụm máy chủ đám mây GPU chuyên dụng. Bạn chỉ cần trình duyệt web trên điện thoại hoặc máy tính thông thường là có thể sử dụng dễ dàng.',
  },
];

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  return (
    <section id="faq" className="py-20 bg-[#0B1220] scroll-mt-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <span className="text-xs uppercase tracking-widest text-[#FF9F1C] font-bold bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
            Hỏi đáp thắc mắc
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] mt-3">
            Những câu hỏi thường gặp
          </h2>
          <p className="text-[#94A3B8] text-sm sm:text-base mt-2">
            Mọi thông tin bạn cần biết về credit, hoàn tiền, chất lượng video và phương thức thanh toán.
          </p>
        </div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className="bg-[#121B2E] border border-[#26324D] rounded-xl overflow-hidden transition-colors hover:border-[#3a4b73]"
              >
                <button
                  onClick={() => toggle(idx)}
                  className="w-full flex items-center justify-between p-5 text-left text-base font-semibold text-[#F8FAFC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9F1C]"
                  aria-expanded={isOpen}
                >
                  <span className="pr-4">{item.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#FF9F1C] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-sm leading-relaxed text-[#94A3B8] border-t border-[#1A2540]">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
