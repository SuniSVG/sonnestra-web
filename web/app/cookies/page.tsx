import React from 'react';
import { pageSeo } from '@/lib/seo/pages';
import Link from '@/components/i18n/LocalizedLink';
import type { Metadata } from 'next';
import { BRAND } from '@/config/brand';
import { LegalLayout, LegalSection, LegalTable, LegalList, OwnerNote, type LegalTocItem } from '@/components/LegalLayout';
import { getLocale } from '@/lib/i18n/server';
import { siteOrigin } from '@/lib/seo/site';
import { pick } from '@/lib/i18n/pick';

export async function generateMetadata(): Promise<Metadata> {
  return pageSeo('cookies', await getLocale());
}

export default async function CookiesPage() {
  const locale = await getLocale();
  const v = (vi: string, e: string, z?: string) => pick(locale, { en: e, vi: vi, zh: z ?? e });

  const TOC: LegalTocItem[] = [
    { id: 'khai-niem', title: v('1. Cookie là gì', '1. What cookies are', '1. 什么是 cookie') },
    { id: 'danh-sach', title: v('2. Danh sách cookie và bộ nhớ', '2. Cookies and storage list', '2. cookie 与存储列表') },
    { id: 'lua-chon', title: v('3. Lựa chọn của bạn', '3. Your choices', '3. 你的选择') },
    { id: 'ben-thu-ba', title: v('4. Bên thứ ba', '4. Third parties', '4. 第三方') },
    { id: 'cap-nhat', title: v('5. Cập nhật', '5. Updates', '5. 更新') },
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
      title={v('Chính sách cookie', 'Cookie Policy', 'Cookie 政策')}
      updated={v('Tháng 11 năm 2026', 'November 2026', '2026 年 11 月')}
      toc={TOC}
      intro={pick(locale, {
        en: (
          <p>
            This page lists the cookies and browser storage {BRAND.name} uses. For details on personal data, see the{' '}
            <Link href="/privacy" className="text-[#FF9F1C] hover:underline">Privacy Policy</Link>.
          </p>
        ),
        vi: (
          <p>
            Trang này liệt kê cookie và bộ nhớ trình duyệt mà {BRAND.name} sử dụng. Thông tin chi tiết về dữ liệu cá nhân nằm trong{' '}
            <Link href="/privacy" className="text-[#FF9F1C] hover:underline">Chính sách bảo mật</Link>.
          </p>
        ),
        zh: (
          <p>
            本页列出 {BRAND.name} 使用的 cookie 和浏览器存储。有关个人数据的详细信息，请参阅{' '}
            <Link href="/privacy" className="text-[#FF9F1C] hover:underline">隐私政策</Link>。
          </p>
        ),
      })}
    >
      <LegalSection id="khai-niem" title={v('1. Cookie là gì', '1. What cookies are', '1. 什么是 cookie')}>
        <p>
          {v(
            'Cookie là tệp nhỏ được lưu trên trình duyệt của bạn. Bộ nhớ trình duyệt (localStorage) hoạt động tương tự nhưng không tự gửi kèm theo mỗi yêu cầu. Chúng giúp website nhận biết bạn giữa các lần truy cập.',
            'Cookies are small files stored in your browser. Browser storage (localStorage) works similarly but is not sent automatically with each request. Both help the website recognise you between visits.',
            'cookie 是存储在你浏览器中的小文件。浏览器存储（localStorage）的工作方式与之类似，但不会随每次请求自动发送。两者都帮助网站在你多次访问之间识别你。'
          )}
        </p>
      </LegalSection>

      <LegalSection id="danh-sach" title={v('2. Danh sách cookie và bộ nhớ', '2. Cookies and storage list', '2. cookie 与存储列表')}>
        <LegalTable
          headers={[
            v('Tên', 'Name', '名称'),
            v('Loại', 'Type', '类型'),
            v('Thời hạn', 'Duration', '有效期'),
            v('Mục đích', 'Purpose', '用途'),
            v('Bắt buộc', 'Required', '是否必需'),
          ]}
          rows={pick(locale, {
            en: [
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
            ],
            vi: [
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
            ],
            zh: [
              ['sn-auth', '会话 cookie', '用于登录会话，自动续期', '让你在两次访问之间安全地保持登录状态', '是'],
              ['sn-auth-code-verifier', '临时 cookie', '仅在登录期间有效', '验证登录链接是在发起请求的浏览器中打开的', '是'],
              ['sn_next', '临时 cookie', '10 分钟', '记住登录后要打开的页面', '是'],
              ['sn_cookie_consent', '浏览器存储（localStorage）', '直到你更改选择为止', '记住你的 cookie 选择', '是'],
              [
                'Google Tag Manager 和 Google Analytics',
                '分析类 cookie',
                <>按 Google 的配置设定。<OwnerNote>当前使用的分析类 cookie 的具体有效期。</OwnerNote></>,
                '衡量访问量以及用户使用网站的方式',
                '否。仅在你接受后启用',
              ],
              ['Chợ Dev Analytics', '不使用 cookie', '不适用', '记录页面浏览量，用于衡量', '不需要'],
            ],
          })}
        />
        <p>
          {v(
            'Cookie tạm ',
            'The temporary cookies ',
            '临时 cookie '
          )}
          <code className="text-[#F8FAFC]">sn-auth-code-verifier</code>
          {v(' và ', ' and ', ' 和 ')}
          <code className="text-[#F8FAFC]">sn_next</code>
          {v(
            ' chỉ tồn tại trong quá trình đăng nhập và được xóa sau khi hoàn tất.',
            ' exist only during sign-in and are deleted once it completes.',
            ' 仅在登录期间存在，登录完成后即被删除。'
          )}
        </p>
      </LegalSection>

      <LegalSection id="lua-chon" title={v('3. Lựa chọn của bạn', '3. Your choices', '3. 你的选择')}>
        <p>{v('Bạn có thể kiểm soát cookie theo các cách sau:', 'You can control cookies in the following ways:', '你可以通过以下方式控制 cookie：')}</p>
        <LegalList
          items={pick(locale, {
            en: [
              'Use the cookie banner on the website to accept or decline analytics cookies. Declining is the default until you accept.',
              'Clear cookies and site data in your browser settings. You will need to sign in again.',
              'Block cookies in your browser settings. Some sign-in features may stop working.',
            ],
            vi: [
              'Dùng banner cookie trên website để chấp nhận hoặc từ chối cookie phân tích. Từ chối là lựa chọn mặc định cho đến khi bạn chấp nhận.',
              'Xóa cookie và dữ liệu trang trong cài đặt trình duyệt. Bạn sẽ phải đăng nhập lại.',
              'Chặn cookie trong cài đặt trình duyệt. Một số chức năng đăng nhập có thể không hoạt động.',
            ],
            zh: [
              '使用网站上的 cookie 横幅接受或拒绝分析类 cookie。在你接受之前，默认为拒绝。',
              '在浏览器设置中清除 cookie 和网站数据。你需要重新登录。',
              '在浏览器设置中阻止 cookie。部分登录功能可能无法正常使用。',
            ],
          })}
        />
      </LegalSection>

      <LegalSection id="ben-thu-ba" title={v('4. Bên thứ ba', '4. Third parties', '4. 第三方')}>
        <p>
          {v(
            'Chúng tôi dùng Google Tag Manager và Google Analytics để đo lường, và các dịch vụ hạ tầng như Supabase và Netlify để vận hành website. Những bên này có chính sách riêng về cookie và dữ liệu.',
            'We use Google Tag Manager and Google Analytics for measurement, and infrastructure services such as Supabase and Netlify to run the website. These providers have their own cookie and data policies.',
            '我们使用 Google Tag Manager 和 Google Analytics 进行衡量，并使用 Supabase 和 Netlify 等基础设施服务运行网站。这些提供方有其各自的 cookie 与数据政策。'
          )}
        </p>
      </LegalSection>

      <LegalSection id="cap-nhat" title={v('5. Cập nhật', '5. Updates', '5. 更新')}>
        <p>
          {pick(locale, {
            en: (
              <>When we add or change cookies, we update this page and the date at the top. Contact {mail} if you have questions.</>
            ),
            vi: (
              <>Khi thêm hoặc đổi cookie, chúng tôi cập nhật trang này và ngày cập nhật ở đầu trang. Liên hệ {mail} nếu bạn có câu hỏi.</>
            ),
            zh: (
              <>新增或更改 cookie 时，我们会更新本页及页首的日期。如有问题，请联系 {mail}。</>
            ),
          })}
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
