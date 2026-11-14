'use client';

import React, { useState } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { BRAND } from '@/config/brand';
import { Mail, Phone, MapPin, Send, CheckCircle2, MessageSquare, Clock } from 'lucide-react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import Breadcrumbs from '@/components/seo/Breadcrumbs';

export default function ContactPage() {
  const en = useLocale() === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);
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
      <Breadcrumbs items={[{ label: en ? 'Contact' : 'Liên hệ', path: '/contact' }]} />

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 w-full space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="text-xs uppercase tracking-widest text-[#FF9F1C] font-bold bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
            {v('Hỗ trợ khách hàng', 'Customer support')}
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC]">
            {v('Liên hệ với', 'Contact')} {BRAND.name}
          </h1>
          <p className="text-sm text-[#94A3B8]">
            {v(
              'Đội ngũ chăm sóc khách hàng của chúng tôi sẵn sàng giải đáp mọi thắc mắc về credit, sự cố kỹ thuật hoặc hợp tác doanh nghiệp.',
              'Our customer care team is ready to answer any questions about credits, technical issues or business partnerships.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Company Information Panel */}
          <div className="md:col-span-5 bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
            <h2 className="text-base font-bold text-[#F8FAFC]">{v('Thông tin đơn vị quản lý', 'Company information')}</h2>

            <div className="space-y-4 text-xs text-[#94A3B8]">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-[#FF9F1C] font-semibold block mb-0.5">
                  {v('Tên doanh nghiệp', 'Company name')}
                </span>
                <span className="text-sm font-bold text-[#F8FAFC]">
                  {BRAND.companyName}
                </span>
                <p className="text-[10px] text-[#64748B] mt-0.5">
                  {v(
                    '[Nội dung cần bổ sung bởi chủ sở hữu: Mã số thuế doanh nghiệp và nơi đăng ký kinh doanh]',
                    '[To be completed by the owner: company tax code and business registration location]'
                  )}
                </p>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#FF9F1C] shrink-0 mt-0.5" />
                <div>
                  <span className="text-white font-medium block">{v('Trụ sở chính:', 'Head office:')}</span>
                  <span>{BRAND.address}</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-[#FF9F1C] shrink-0" />
                <div>
                  <span className="text-white font-medium block">{v('Email tiếp nhận:', 'Contact email:')}</span>
                  <a href={`mailto:${BRAND.supportEmail}`} className="hover:text-[#FF9F1C]">
                    {BRAND.supportEmail}
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-[#FF9F1C] shrink-0" />
                <div>
                  <span className="text-white font-medium block">{v('Hotline hỗ trợ:', 'Support hotline:')}</span>
                  <span>{BRAND.hotline}</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-[#34D399] shrink-0" />
                <div>
                  <span className="text-white font-medium block">{v('Thời gian làm việc:', 'Working hours:')}</span>
                  <span>
                    {v(
                      'Thứ 2 - Thứ 7: 8:00 - 20:00 (Phản hồi trong 2h)',
                      'Mon – Sat: 8:00 – 20:00 (replies within 2 hours)'
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Inquiry Form */}
          <div className="md:col-span-7 bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 shadow-xl">
            <h2 className="text-base font-bold text-[#F8FAFC] mb-4">{v('Gửi tin nhắn trực tiếp', 'Send us a message')}</h2>

            {sent ? (
              <div className="bg-[#34D399]/10 border border-[#34D399]/30 rounded-xl p-6 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-[#34D399] mx-auto" />
                <h3 className="text-base font-bold text-[#34D399]">{v('Đã gửi thư liên hệ!', 'Your message has been sent!')}</h3>
                <p className="text-xs text-[#94A3B8]">
                  {en ? 'Thank you. We have received your message and will reply by email to ' : 'Cảm ơn bạn. Chúng tôi đã nhận được thông điệp và sẽ phản hồi qua email '}<strong className="text-[#F8FAFC]">{email}</strong>{en ? ' as soon as possible.' : ' trong thời gian sớm nhất.'}
                </p>
                <button
                  onClick={() => setSent(false)}
                  className="text-xs text-[#FF9F1C] underline pt-2"
                >
                  {v('Gửi thêm câu hỏi khác', 'Send another question')}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#F8FAFC]">{v('Họ và tên', 'Full name')}</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={v('Nguyễn Văn A', 'Jane Smith')}
                      className="w-full bg-[#0B1220] border border-[#26324D] rounded-xl px-3.5 py-2.5 text-xs text-[#F8FAFC] outline-none focus:border-[#FF9F1C]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#F8FAFC]">{v('Email liên hệ', 'Contact email')}</label>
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
                  <label className="text-xs font-semibold text-[#F8FAFC]">{v('Chủ đề thắc mắc', 'Topic')}</label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder={v('Ví dụ: Cần hỗ trợ xuất hóa đơn VAT hoặc hợp tác agency...', 'For example: I need help with a VAT invoice or an agency partnership...')}
                    className="w-full bg-[#0B1220] border border-[#26324D] rounded-xl px-3.5 py-2.5 text-xs text-[#F8FAFC] outline-none focus:border-[#FF9F1C]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#F8FAFC]">{v('Nội dung chi tiết', 'Details')}</label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={v('Mô tả chi tiết nội dung bạn cần hỗ trợ...', 'Describe what you need help with...')}
                    className="w-full bg-[#0B1220] border border-[#26324D] rounded-xl p-3 text-xs text-[#F8FAFC] outline-none focus:border-[#FF9F1C]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] py-3 rounded-full font-bold text-xs transition-colors flex items-center justify-center gap-2 shadow-md"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{v('Gửi tin nhắn hỗ trợ', 'Send support message')}</span>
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
