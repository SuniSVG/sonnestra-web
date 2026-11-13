import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Mail, Phone, MapPin } from 'lucide-react';
import { BRAND } from '@/config/brand';

export default function Footer() {
  return (
    <footer className="bg-[#0B1220] border-t border-[#26324D] text-[#94A3B8] text-sm mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          {/* Brand Info */}
          <div className="space-y-4 md:col-span-1">
            <Link href="/" aria-label={`${BRAND.name} - Trang chủ`} className="inline-block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/logo-full.png" alt={BRAND.name} className="h-10 w-auto" />
            </Link>
            <p className="text-xs leading-relaxed text-[#94A3B8]">
              {BRAND.tagline}. Giải pháp sản xuất video ngắn tự động bằng trí tuệ nhân tạo thế hệ mới.
            </p>
            <div className="flex items-center gap-2 text-xs text-[#34D399]">
              <ShieldCheck className="w-4 h-4" />
              <span>Thanh toán tự động qua SePay & VietQR</span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-[#F8FAFC] uppercase tracking-wider">
              Dịch vụ
            </h2>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/create" className="hover:text-[#FF9F1C] transition-colors">
                  Tạo video ngắn
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="hover:text-[#FF9F1C] transition-colors">
                  Bảng giá nạp credit
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-[#FF9F1C] transition-colors">
                  Lịch sử tác vụ & đơn hàng
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="hover:text-[#FF9F1C] transition-colors">
                  Câu hỏi thường gặp (FAQ)
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal Pages */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-[#F8FAFC] uppercase tracking-wider">
              Chính sách & Pháp lý
            </h2>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/terms" className="hover:text-[#FF9F1C] transition-colors">
                  Điều khoản dịch vụ
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[#FF9F1C] transition-colors">
                  Chính sách bảo mật
                </Link>
              </li>
              <li>
                <Link href="/refund" className="hover:text-[#FF9F1C] transition-colors">
                  Chính sách hoàn tiền
                </Link>
              </li>
              <li>
                <Link href="/security" className="hover:text-[#FF9F1C] transition-colors">
                  Bảo mật hệ thống
                </Link>
              </li>
              <li>
                <Link href="/content-policy" className="hover:text-[#FF9F1C] transition-colors">
                  Tiêu chuẩn nội dung AI
                </Link>
              </li>
              <li>
                <Link href="/ai-disclosure" className="hover:text-[#FF9F1C] transition-colors">
                  Minh bạch nội dung AI
                </Link>
              </li>
              <li>
                <Link href="/copyright" className="hover:text-[#FF9F1C] transition-colors">
                  Bản quyền & gỡ nội dung
                </Link>
              </li>
              <li>
                <Link href="/cookies" className="hover:text-[#FF9F1C] transition-colors">
                  Chính sách cookie
                </Link>
              </li>
              <li>
                <Link href="/policies" className="hover:text-[#FF9F1C] transition-colors">
                  Trung tâm chính sách
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#FF9F1C] transition-colors">
                  Liên hệ hỗ trợ
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Company */}
          <div className="space-y-3 text-xs">
            <h2 className="text-sm font-semibold text-[#F8FAFC] uppercase tracking-wider">
              Thông tin liên hệ
            </h2>
            <p className="font-medium text-[#F8FAFC]">{BRAND.companyName}</p>
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#FF9F1C] shrink-0 mt-0.5" />
              <span>{BRAND.address}</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#FF9F1C] shrink-0" />
              <span>{BRAND.supportEmail}</span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#FF9F1C] shrink-0" />
              <span>{BRAND.hotline} (8:00 - 20:00)</span>
            </p>
          </div>
        </div>

        <div className="pt-8 border-t border-[#26324D] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p>© 2026 {BRAND.name}. Bản quyền thuộc về {BRAND.companyName}.</p>
          <div className="flex items-center gap-4 text-xs">
            <span>Chuyển khoản trực tiếp</span>
            <span>•</span>
            <span>Không thu phí ẩn</span>
            <span>•</span>
            <span>Xử lý tự động 24/7</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
