import React from 'react';
import { withSeo } from '@/lib/seo/meta';
import Link from '@/components/i18n/LocalizedLink';
import type { Metadata } from 'next';
import { BRAND } from '@/config/brand';
import { LegalLayout, LegalSection, LegalTable, LegalList, OwnerNote, type LegalTocItem } from '@/components/LegalLayout';
import { getLocale } from '@/lib/i18n/server';
import { siteOrigin } from '@/lib/seo/site';

export async function generateMetadata(): Promise<Metadata> {
  const en = (await getLocale()) === 'en';
  return withSeo({
    title: en ? `Cookie Policy - ${BRAND.name}` : `Chính sách cookie - ${BRAND.name}`,
    description: en
      ? `The cookies and browser storage ${BRAND.name} uses, their purposes, and how to change your choices.`
      : `Danh sách cookie và bộ nhớ trình duyệt mà ${BRAND.name} sử dụng, mục đích, và cách thay đổi lựa chọn của bạn.`,
  }, '/cookies', en);
}

export default async function CookiesPage() {
  const en = (await getLocale()) === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);

  const TOC: LegalTocItem[] = [
    { id: 'khai-niem', title: v('1. Cookie là gì', '1. What cookies are') },
    { id: 'danh-sach', title: v('2. Danh sách cookie và bộ nhớ', '2. Cookies and storage list') },
    { id: 'lua-chon', title: v('3. Lựa chọn của bạn', '3. Your choices') },
    { id: 'ben-thu-ba', title: v('4. Bên thứ ba', '4. Third parties') },
    { id: 'cap-nhat', title: v('5. Cập nhật', '5. Updates') },
  ];

  const mail = (
    <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">
      {BRAND.supportEmail}
    </a>
  );

  return (
    <LegalLayout
        path="/cookies"
        origin={siteOrigin()}
      badge="Cookie"
      title={v('Chính sách cookie', 'Cookie Policy')}
      updated={v('Tháng 11 năm 2026', 'November 2026')}
      toc={TOC}
      intro={
        en ? (
          <p>
            This page lists the cookies and browser storage {BRAND.name} uses. For details on personal data, see the{' '}
            <Link href="/privacy" className="text-[#FF9F1C] hover:underline">Privacy Policy</Link>.
          </p>
        ) : (
          <p>
            Trang này liệt kê cookie và bộ nhớ trình duyệt mà {BRAND.name} sử dụng. Thông tin chi tiết về dữ liệu cá nhân nằm trong{' '}
            <Link href="/privacy" className="text-[#FF9F1C] hover:underline">Chính sách bảo mật</Link>.
          </p>
        )
      }
    >
      <LegalSection id="khai-niem" title={v('1. Cookie là gì', '1. What cookies are')}>
        <p>
          {v(
            'Cookie là tệp nhỏ được lưu trên trình duyệt của bạn. Bộ nhớ trình duyệt (localStorage) hoạt động tương tự nhưng không tự gửi kèm theo mỗi yêu cầu. Chúng giúp website nhận biết bạn giữa các lần truy cập.',
            'Cookies are small files stored in your browser. Browser storage (localStorage) works similarly but is not sent automatically with each request. Both help the website recognise you between visits.'
          )}
        </p>
      </LegalSection>

      <LegalSection id="danh-sach" title={v('2. Danh sách cookie và bộ nhớ', '2. Cookies and storage list')}>
        <LegalTable
          headers={[
            v('Tên', 'Name'),
            v('Loại', 'Type'),
            v('Thời hạn', 'Duration'),
            v('Mục đích', 'Purpose'),
            v('Bắt buộc', 'Required'),
          ]}
          rows={
            en
              ? [
                  ['sn-auth', 'Session cookie', 'For the sign-in session, renewed automatically', 'Keeps you securely signed in between visits', 'Yes'],
                  ['sn-auth-code-verifier', 'Temporary cookie', 'Only during sign-in', 'Verifies that the sign-in link is opened in the browser that requested it', 'Yes'],
                  ['sn_next', 'Temporary cookie', '10 minutes', 'Remembers the page to open after sign-in', 'Yes'],
                  ['sn_cookie_consent', 'Browser storage (localStorage)', 'Until you change your choice', 'Remembers your cookie choice', 'Yes'],
                  [
                    'Google Tag Manager and Google Analytics',
                    'Analytics cookies',
                    <>Set by Google’s configuration. <OwnerNote>the specific analytics cookie lifetime in use.</OwnerNote></>,
                    'Measures visits and how the website is used',
                    'No. Enabled only if you accept',
                  ],
                  ['Chợ Dev Analytics', 'No cookies used', 'Not applicable', 'Records page views for measurement', 'Not needed'],
                ]
              : [
                  ['sn-auth', 'Cookie phiên', 'Theo phiên đăng nhập, gia hạn tự động', 'Giữ bạn đăng nhập an toàn giữa các lần truy cập', 'Có'],
                  ['sn-auth-code-verifier', 'Cookie tạm', 'Chỉ trong lúc đăng nhập', 'Xác minh liên kết đăng nhập được mở đúng trình duyệt đã yêu cầu', 'Có'],
                  ['sn_next', 'Cookie tạm', '10 phút', 'Ghi nhớ trang bạn muốn mở sau khi đăng nhập', 'Có'],
                  ['sn_cookie_consent', 'Bộ nhớ trình duyệt (localStorage)', 'Cho đến khi bạn đổi lựa chọn', 'Ghi nhớ lựa chọn cookie của bạn', 'Có'],
                  [
                    'Google Tag Manager và Google Analytics',
                    'Cookie phân tích',
                    <>Theo cấu hình của Google. <OwnerNote>thời hạn cookie phân tích cụ thể đang dùng.</OwnerNote></>,
                    'Đo lường lượt truy cập và hành vi sử dụng website',
                    'Không. Chỉ bật khi bạn chấp nhận',
                  ],
                  ['Chợ Dev Analytics', 'Không dùng cookie', 'Không áp dụng', 'Ghi nhận lượt xem trang để đo lường', 'Không cần'],
                ]
          }
        />
        <p>
          {v(
            'Cookie tạm ',
            'The temporary cookies '
          )}
          <code className="text-[#F8FAFC]">sn-auth-code-verifier</code>
          {v(' và ', ' and ')}
          <code className="text-[#F8FAFC]">sn_next</code>
          {v(
            ' chỉ tồn tại trong quá trình đăng nhập và được xóa sau khi hoàn tất.',
            ' exist only during sign-in and are deleted once it completes.'
          )}
        </p>
      </LegalSection>

      <LegalSection id="lua-chon" title={v('3. Lựa chọn của bạn', '3. Your choices')}>
        <p>{v('Bạn có thể kiểm soát cookie theo các cách sau:', 'You can control cookies in the following ways:')}</p>
        <LegalList
          items={
            en
              ? [
                  'Use the cookie banner on the website to accept or decline analytics cookies. Declining is the default until you accept.',
                  'Clear cookies and site data in your browser settings. You will need to sign in again.',
                  'Block cookies in your browser settings. Some sign-in features may stop working.',
                ]
              : [
                  'Dùng banner cookie trên website để chấp nhận hoặc từ chối cookie phân tích. Từ chối là lựa chọn mặc định cho đến khi bạn chấp nhận.',
                  'Xóa cookie và dữ liệu trang trong cài đặt trình duyệt. Bạn sẽ phải đăng nhập lại.',
                  'Chặn cookie trong cài đặt trình duyệt. Một số chức năng đăng nhập có thể không hoạt động.',
                ]
          }
        />
      </LegalSection>

      <LegalSection id="ben-thu-ba" title={v('4. Bên thứ ba', '4. Third parties')}>
        <p>
          {v(
            'Chúng tôi dùng Google Tag Manager và Google Analytics để đo lường, và các dịch vụ hạ tầng như Supabase và Netlify để vận hành website. Những bên này có chính sách riêng về cookie và dữ liệu.',
            'We use Google Tag Manager and Google Analytics for measurement, and infrastructure services such as Supabase and Netlify to run the website. These providers have their own cookie and data policies.'
          )}
        </p>
      </LegalSection>

      <LegalSection id="cap-nhat" title={v('5. Cập nhật', '5. Updates')}>
        <p>
          {en ? (
            <>When we add or change cookies, we update this page and the date at the top. Contact {mail} if you have questions.</>
          ) : (
            <>Khi thêm hoặc đổi cookie, chúng tôi cập nhật trang này và ngày cập nhật ở đầu trang. Liên hệ {mail} nếu bạn có câu hỏi.</>
          )}
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
