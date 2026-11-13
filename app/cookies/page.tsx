import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BRAND } from '@/config/brand';
import { LegalLayout, LegalSection, LegalTable, LegalList, OwnerNote, type LegalTocItem } from '@/components/LegalLayout';

export const metadata: Metadata = {
  title: `Chính sách cookie - ${BRAND.name}`,
  description: `Danh sách cookie và bộ nhớ trình duyệt mà ${BRAND.name} sử dụng, mục đích, và cách thay đổi lựa chọn của bạn.`,
};

const TOC: LegalTocItem[] = [
  { id: 'khai-niem', title: '1. Cookie là gì' },
  { id: 'danh-sach', title: '2. Danh sách cookie và bộ nhớ' },
  { id: 'lua-chon', title: '3. Lựa chọn của bạn' },
  { id: 'ben-thu-ba', title: '4. Bên thứ ba' },
  { id: 'cap-nhat', title: '5. Cập nhật' },
];

export default function CookiesPage() {
  return (
    <LegalLayout
      badge="Cookie"
      title="Chính sách cookie"
      updated="Tháng 11 năm 2026"
      toc={TOC}
      intro={
        <p>
          Trang này liệt kê cookie và bộ nhớ trình duyệt mà {BRAND.name} sử dụng. Thông tin chi tiết về dữ liệu cá nhân nằm trong{' '}
          <Link href="/privacy" className="text-[#FF9F1C] hover:underline">Chính sách bảo mật</Link>.
        </p>
      }
    >
      <LegalSection id="khai-niem" title="1. Cookie là gì">
        <p>
          Cookie là tệp nhỏ được lưu trên trình duyệt của bạn. Bộ nhớ trình duyệt (localStorage) hoạt động tương tự nhưng không tự gửi
          kèm theo mỗi yêu cầu. Chúng giúp website nhận biết bạn giữa các lần truy cập.
        </p>
      </LegalSection>

      <LegalSection id="danh-sach" title="2. Danh sách cookie và bộ nhớ">
        <LegalTable
          headers={['Tên', 'Loại', 'Thời hạn', 'Mục đích', 'Bắt buộc']}
          rows={[
            ['sn-auth', 'Cookie phiên', 'Theo phiên đăng nhập, gia hạn tự động', 'Giữ bạn đăng nhập an toàn giữa các lần truy cập', 'Có'],
            ['sn-auth-code-verifier', 'Cookie tạm', 'Chỉ trong lúc đăng nhập', 'Xác minh liên kết đăng nhập được mở đúng trình duyệt đã yêu cầu', 'Có'],
            ['sn_next', 'Cookie tạm', '10 phút', 'Ghi nhớ trang bạn muốn mở sau khi đăng nhập', 'Có'],
            ['sn_cookie_consent', 'Bộ nhớ trình duyệt (localStorage)', 'Cho đến khi bạn đổi lựa chọn', 'Ghi nhớ lựa chọn cookie của bạn', 'Có'],
            ['Google Tag Manager và Google Analytics', 'Cookie phân tích', <>Theo cấu hình của Google. <OwnerNote>thời hạn cookie phân tích cụ thể đang dùng.</OwnerNote></>, 'Đo lường lượt truy cập và hành vi sử dụng website', 'Không. Chỉ bật khi bạn chấp nhận'],
            ['Chợ Dev Analytics', 'Không dùng cookie', 'Không áp dụng', 'Ghi nhận lượt xem trang để đo lường', 'Không cần'],
          ]}
        />
        <p>
          Cookie tạm <code className="text-[#F8FAFC]">sn-auth-code-verifier</code> và <code className="text-[#F8FAFC]">sn_next</code> chỉ tồn
          tại trong quá trình đăng nhập và được xóa sau khi hoàn tất.
        </p>
      </LegalSection>

      <LegalSection id="lua-chon" title="3. Lựa chọn của bạn">
        <p>Bạn có thể kiểm soát cookie theo các cách sau:</p>
        <LegalList
          items={[
            'Dùng banner cookie trên website để chấp nhận hoặc từ chối cookie phân tích. Từ chối là lựa chọn mặc định cho đến khi bạn chấp nhận.',
            'Xóa cookie và dữ liệu trang trong cài đặt trình duyệt. Bạn sẽ phải đăng nhập lại.',
            'Chặn cookie trong cài đặt trình duyệt. Một số chức năng đăng nhập có thể không hoạt động.',
          ]}
        />
      </LegalSection>

      <LegalSection id="ben-thu-ba" title="4. Bên thứ ba">
        <p>
          Chúng tôi dùng Google Tag Manager và Google Analytics để đo lường, và các dịch vụ hạ tầng như Supabase và Netlify để vận hành
          website. Những bên này có chính sách riêng về cookie và dữ liệu.
        </p>
      </LegalSection>

      <LegalSection id="cap-nhat" title="5. Cập nhật">
        <p>
          Khi thêm hoặc đổi cookie, chúng tôi cập nhật trang này và ngày cập nhật ở đầu trang. Liên hệ{' '}
          <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a> nếu bạn có câu hỏi.
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
