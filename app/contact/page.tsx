'use client';

import React, { useState } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { BRAND } from '@/config/brand';
import { Mail, Phone, MapPin, Send, CheckCircle2, MessageSquare, Clock } from 'lucide-react';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 w-full space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="text-xs uppercase tracking-widest text-[#FF9F1C] font-bold bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
            Hỗ trợ khách hàng
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC]">
            Liên hệ với {BRAND.name}
          </h1>
          <p className="text-sm text-[#94A3B8]">
            Đội ngũ chăm sóc khách hàng của chúng tôi sẵn sàng giải đáp mọi thắc mắc về credit, sự cố kỹ thuật hoặc hợp tác doanh nghiệp.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Company Information Panel */}
          <div className="md:col-span-5 bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
            <h2 className="text-base font-bold text-[#F8FAFC]">Thông tin đơn vị quản lý</h2>

            <div className="space-y-4 text-xs text-[#94A3B8]">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-[#FF9F1C] font-semibold block mb-0.5">
                  Tên doanh nghiệp
                </span>
                <span className="text-sm font-bold text-[#F8FAFC]">
                  {BRAND.companyName}
                </span>
                <p className="text-[10px] text-[#64748B] mt-0.5">
                  [Nội dung cần bổ sung bởi chủ sở hữu: Mã số thuế doanh nghiệp và nơi đăng ký kinh doanh]
                </p>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#FF9F1C] shrink-0 mt-0.5" />
                <div>
                  <span className="text-white font-medium block">Trụ sở chính:</span>
                  <span>{BRAND.address}</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-[#FF9F1C] shrink-0" />
                <div>
                  <span className="text-white font-medium block">Email tiếp nhận:</span>
                  <a href={`mailto:${BRAND.supportEmail}`} className="hover:text-[#FF9F1C]">
                    {BRAND.supportEmail}
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-[#FF9F1C] shrink-0" />
                <div>
                  <span className="text-white font-medium block">Hotline hỗ trợ:</span>
                  <span>{BRAND.hotline}</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-[#34D399] shrink-0" />
                <div>
                  <span className="text-white font-medium block">Thời gian làm việc:</span>
                  <span>Thứ 2 - Thứ 7: 8:00 - 20:00 (Phản hồi trong 2h)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Inquiry Form */}
          <div className="md:col-span-7 bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 shadow-xl">
            <h2 className="text-base font-bold text-[#F8FAFC] mb-4">Gửi tin nhắn trực tiếp</h2>

            {sent ? (
              <div className="bg-[#34D399]/10 border border-[#34D399]/30 rounded-xl p-6 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-[#34D399] mx-auto" />
                <h3 className="text-base font-bold text-[#34D399]">Đã gửi thư liên hệ!</h3>
                <p className="text-xs text-[#94A3B8]">
                  Cảm ơn bạn. Chúng tôi đã nhận được thông điệp và sẽ phản hồi qua email <strong className="text-[#F8FAFC]">{email}</strong> trong thời gian sớm nhất.
                </p>
                <button
                  onClick={() => setSent(false)}
                  className="text-xs text-[#FF9F1C] underline pt-2"
                >
                  Gửi thêm câu hỏi khác
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#F8FAFC]">Họ và tên</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Nguyễn Văn A"
                      className="w-full bg-[#0B1220] border border-[#26324D] rounded-xl px-3.5 py-2.5 text-xs text-[#F8FAFC] outline-none focus:border-[#FF9F1C]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#F8FAFC]">Email liên hệ</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="email@cuaban.vn"
                      className="w-full bg-[#0B1220] border border-[#26324D] rounded-xl px-3.5 py-2.5 text-xs text-[#F8FAFC] outline-none focus:border-[#FF9F1C]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#F8FAFC]">Chủ đề thắc mắc</label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Ví dụ: Cần hỗ trợ xuất hóa đơn VAT hoặc hợp tác agency..."
                    className="w-full bg-[#0B1220] border border-[#26324D] rounded-xl px-3.5 py-2.5 text-xs text-[#F8FAFC] outline-none focus:border-[#FF9F1C]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#F8FAFC]">Nội dung chi tiết</label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Mô tả chi tiết nội dung bạn cần hỗ trợ..."
                    className="w-full bg-[#0B1220] border border-[#26324D] rounded-xl p-3 text-xs text-[#F8FAFC] outline-none focus:border-[#FF9F1C]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] py-3 rounded-full font-bold text-xs transition-colors flex items-center justify-center gap-2 shadow-md shadow-[#FF9F1C]/20"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Gửi tin nhắn hỗ trợ</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
