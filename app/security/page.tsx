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
    title: en ? `System & Account Security - ${BRAND.name}` : `Bảo mật Hệ thống & Tài khoản - ${BRAND.name}`,
    description: en
      ? `How ${BRAND.name} protects accounts, data, videos, reference images and payments, and how to report a security vulnerability.`
      : 'Cách SONNESTRA bảo vệ tài khoản, dữ liệu, video, ảnh tham chiếu và thanh toán; cách báo cáo lỗ hổng bảo mật.',
  }, '/security', en);
}

export default async function SecurityPage() {
  const en = (await getLocale()) === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);

  const TOC: LegalTocItem[] = [
    { id: 'tong-quan', title: v('1. Tổng quan', '1. Overview') },
    { id: 'xac-thuc', title: v('2. Xác thực đăng nhập', '2. Sign-in authentication') },
    { id: 'phien', title: v('3. Phiên làm việc', '3. Sessions') },
    { id: 'truyen-tai', title: v('4. Mã hóa khi truyền', '4. Encryption in transit') },
    { id: 'phan-quyen', title: v('5. Phân quyền dữ liệu', '5. Data access control') },
    { id: 'tep', title: v('6. Video và ảnh tham chiếu', '6. Videos and reference images') },
    { id: 'thanh-toan', title: v('7. Thanh toán', '7. Payments') },
    { id: 'chong-lam-dung', title: v('8. Chống lạm dụng', '8. Abuse prevention') },
    { id: 'trinh-duyet', title: v('9. Bảo vệ trình duyệt', '9. Browser protection') },
    { id: 'bi-mat-cau-hinh', title: v('10. Khóa bí mật và cấu hình', '10. Secret keys and configuration') },
    { id: 'vai-tro-ban', title: v('11. Vai trò của bạn', '11. Your role') },
    { id: 'bao-cao', title: v('12. Báo cáo lỗ hổng', '12. Reporting vulnerabilities') },
    { id: 'su-co', title: v('13. Ứng phó sự cố', '13. Incident response') },
  ];

  return (
    <LegalLayout
        path="/security"
        origin={siteOrigin()}
      badge={v('Bảo mật', 'Security')}
      title={v('Bảo mật Hệ thống & Tài khoản', 'System & Account Security')}
      updated={v('Tháng 11 năm 2026', 'November 2026')}
      toc={TOC}
      intro={
        en ? (
          <p>
            This page describes the security measures in place at {BRAND.name} to protect your account and data, and how you can help keep
            your account safe. For how we collect and process data, see the{' '}
            <Link href="/privacy" className="text-[#FF9F1C] hover:underline">Privacy Policy</Link>.
          </p>
        ) : (
          <p>
            Trang này mô tả các biện pháp bảo mật đang áp dụng tại {BRAND.name} để bảo vệ tài khoản và dữ liệu của bạn, đồng thời
            hướng dẫn cách bạn có thể góp phần giữ tài khoản an toàn. Thông tin về việc thu thập và xử lý dữ liệu xem tại{' '}
            <Link href="/privacy" className="text-[#FF9F1C] hover:underline">Chính sách bảo mật</Link>.
          </p>
        )
      }
    >
      <LegalSection id="tong-quan" title={v('1. Tổng quan', '1. Overview')}>
        <p>
          {v(
            'Chúng tôi bảo vệ dữ liệu theo nhiều lớp, để một lỗi ở một lớp không làm lộ toàn bộ hệ thống:',
            'We protect data in several layers, so that a fault in one layer does not expose the whole system:'
          )}
        </p>
        <LegalList
          items={
            en
              ? [
                  'Sign-in does not require a password, which reduces the risk of a reused password being leaked.',
                  'The server verifies the sign-in session before processing any sensitive request, and does not trust information the browser declares about itself.',
                  'The database administrative key exists only on the server and never appears in the browser.',
                  'Videos and reference images are accessed through signed links with a short expiry.',
                ]
              : [
                  'Đăng nhập không cần mật khẩu, giảm nguy cơ lộ mật khẩu tái sử dụng.',
                  'Máy chủ xác minh phiên đăng nhập trước khi xử lý mọi yêu cầu nhạy cảm, không tin vào thông tin do trình duyệt tự khai.',
                  'Khóa quản trị cơ sở dữ liệu chỉ tồn tại trên máy chủ, không xuất hiện trong trình duyệt.',
                  'Video và ảnh tham chiếu được truy cập qua liên kết có chữ ký và thời hạn ngắn.',
                ]
          }
        />
      </LegalSection>

      <LegalSection id="xac-thuc" title={v('2. Xác thực đăng nhập', '2. Sign-in authentication')}>
        <p>{v('Bạn đăng nhập bằng một trong hai cách:', 'You sign in in one of two ways:')}</p>
        <LegalList
          items={
            en
              ? [
                  <>
                    <strong className="text-[#F8FAFC]">Email link (magic link):</strong> enter your email, then click the link in the message sent
                    to your inbox. The link only signs in to the account tied to that exact email address, and is confirmed on the system’s
                    authentication page.
                  </>,
                  <>
                    <strong className="text-[#F8FAFC]">Google account:</strong> authenticated through Google using the OAuth protocol. We never
                    receive your Google password.
                  </>,
                ]
              : [
                  <>
                    <strong className="text-[#F8FAFC]">Liên kết qua email (magic link):</strong> nhập email, bấm liên kết trong thư gửi tới hộp thư của bạn.
                    Liên kết chỉ đăng nhập được vào tài khoản gắn với đúng địa chỉ email đó, và được xác nhận tại trang xác thực của hệ thống.
                  </>,
                  <>
                    <strong className="text-[#F8FAFC]">Tài khoản Google:</strong> xác thực qua Google với giao thức OAuth, chúng tôi không nhận mật khẩu Google của bạn.
                  </>,
                ]
          }
        />
        <p>
          {en ? (
            <>
              We do not store passwords, because the service does not use them. So{' '}
              <strong className="text-[#F8FAFC]">your sign-in email inbox is the key to your account</strong>. Protect that inbox with
              two-factor authentication from your email provider.
            </>
          ) : (
            <>
              Chúng tôi không lưu mật khẩu, vì dịch vụ không dùng mật khẩu. Vì vậy, <strong className="text-[#F8FAFC]">hộp thư email đăng nhập chính là chìa khóa tài khoản</strong>.
              Hãy bảo vệ hộp thư đó bằng xác thực hai lớp của nhà cung cấp email.
            </>
          )}
        </p>
      </LegalSection>

      <LegalSection id="phien" title={v('3. Phiên làm việc', '3. Sessions')}>
        <p>
          {v(
            'Phiên đăng nhập được lưu trong cookie do hệ thống xác thực quản lý. Cookie phiên được gửi đi khi cần và được làm mới tự động trong quá trình sử dụng.',
            'The sign-in session is kept in a cookie managed by the authentication system. The session cookie is sent when needed and refreshed automatically while you use the service.'
          )}
        </p>
        <LegalList
          items={
            en
              ? [
                  <>Sign out of the current device: click sign out in the navigation bar.</>,
                  <>
                    Sign out of <strong className="text-[#F8FAFC]">all devices</strong>: go to{' '}
                    <Link href="/settings" className="text-[#FF9F1C] hover:underline">Settings</Link>, Account and security section. Sessions on all
                    devices will end and you will need to sign in again.
                  </>,
                ]
              : [
                  <>Đăng xuất khỏi thiết bị hiện tại: bấm đăng xuất trên thanh điều hướng.</>,
                  <>
                    Đăng xuất khỏi <strong className="text-[#F8FAFC]">mọi thiết bị</strong>: vào <Link href="/settings" className="text-[#FF9F1C] hover:underline">Cài đặt</Link>, mục Tài khoản và bảo mật. Phiên ở tất cả thiết bị sẽ kết thúc, bạn cần đăng nhập lại.
                  </>,
                ]
          }
        />
        <p>
          {v(
            'Hãy dùng chức năng này khi đăng nhập trên máy công cộng hoặc khi nghi ngờ tài khoản bị truy cập trái phép.',
            'Use this feature when signing in on a public or shared computer, or when you suspect your account has been accessed without permission.'
          )}
        </p>
      </LegalSection>

      <LegalSection id="truyen-tai" title={v('4. Mã hóa khi truyền dữ liệu', '4. Encryption in transit')}>
        <LegalList
          items={
            en
              ? [
                  'The website works only over HTTPS. The browser is instructed to always use HTTPS for this domain (HSTS), even when you type the address without https://.',
                  'Connections between the website, the database and processing servers go through encrypted channels.',
                  'Video download links use HTTPS and carry a signature.',
                ]
              : [
                  'Website chỉ hoạt động qua HTTPS. Trình duyệt được yêu cầu luôn dùng HTTPS cho tên miền này (HSTS), kể cả khi bạn gõ địa chỉ không có https://.',
                  'Kết nối giữa website, cơ sở dữ liệu và máy chủ xử lý đều đi qua kênh được mã hóa.',
                  'Liên kết tải video là HTTPS và có chữ ký xác thực.',
                ]
          }
        />
      </LegalSection>

      <LegalSection id="phan-quyen" title={v('5. Phân quyền dữ liệu', '5. Data access control')}>
        <p>
          {en ? (
            <>
              User data tables have <strong className="text-[#F8FAFC]">Row Level Security (RLS)</strong> enabled from the first migration. So at
              the database layer, each account can read and write only its own data, even if there is a bug in the application layer.
            </>
          ) : (
            <>
              Các bảng dữ liệu người dùng được bật <strong className="text-[#F8FAFC]">Row Level Security (RLS)</strong> ngay từ migration đầu tiên.
              Nhờ đó, ở tầng cơ sở dữ liệu, mỗi tài khoản chỉ đọc và ghi được dữ liệu của chính mình, kể cả khi có lỗi ở tầng ứng dụng.
            </>
          )}
        </p>
        <LegalList
          items={
            en
              ? [
                  'Administrator rights are checked on the server, not based on information sent by the browser.',
                  'Administrative actions (approving payments, adding or deducting credits) are recorded and reserved for accounts granted admin rights.',
                  'Full-access service keys are used only on the server and processing workers, and are never sent to the browser.',
                ]
              : [
                  'Quyền quản trị viên được kiểm tra trên máy chủ, không dựa vào thông tin do trình duyệt gửi lên.',
                  'Các thao tác quản trị (duyệt thanh toán, cộng hoặc trừ credit) được ghi nhận và chỉ dành cho tài khoản quản trị được cấp quyền.',
                  'Khóa dịch vụ có quyền truy cập đầy đủ chỉ được dùng trên máy chủ và worker xử lý, không bao giờ gửi tới trình duyệt.',
                ]
          }
        />
      </LegalSection>

      <LegalSection id="tep" title={v('6. Video và ảnh tham chiếu', '6. Videos and reference images')}>
        <LegalTable
          headers={en ? ['File type', 'Protection'] : ['Loại tệp', 'Cách bảo vệ']}
          rows={
            en
              ? [
                  [
                    'Rendered videos',
                    'Downloadable only through signed links tied to a specific path that expire after 10 minutes. A link copied and used after that time will no longer work.',
                  ],
                  [
                    'Reference images',
                    'Stored in a private, non-public store. Uploaded through an upload link with a time limit issued by the server. Limited to 10 MB, and only PNG, JPEG and WebP are accepted.',
                  ],
                  [
                    'Reference images during rendering',
                    'The worker downloads the image using internal service permission and checks the file format signature before processing, not just the file extension.',
                  ],
                ]
              : [
                  [
                    'Video kết xuất',
                    'Chỉ tải được qua liên kết có chữ ký, gắn với đường dẫn cụ thể và hết hạn sau 10 phút. Sao chép liên kết để dùng sau thời hạn này sẽ không còn hiệu lực.',
                  ],
                  [
                    'Ảnh tham chiếu',
                    'Lưu trong kho riêng tư, không công khai. Tải lên bằng liên kết tải lên có thời hạn do máy chủ cấp. Giới hạn 10 MB và chỉ chấp nhận PNG, JPEG, WebP.',
                  ],
                  [
                    'Ảnh tham chiếu khi kết xuất',
                    'Worker tải ảnh bằng quyền dịch vụ nội bộ và kiểm tra chữ ký định dạng tệp trước khi xử lý, không chỉ dựa vào đuôi tệp.',
                  ],
                ]
          }
        />
        <OwnerNote>
          {v(
            'thời hạn tự động xóa video và ảnh tham chiếu sau khi tác vụ hoàn tất (xem thêm mục Lưu trữ trong Chính sách bảo mật).',
            'the time limit for automatically deleting videos and reference images after a job completes (see also the Storage section in the Privacy Policy).'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="thanh-toan" title={v('7. Thanh toán', '7. Payments')}>
        <LegalList
          items={
            en
              ? [
                  'Payment is made by bank transfer. We do not collect or store card information.',
                  'Transaction notifications from SePay are authenticated with an API key. The system compares keys in constant time, so the key cannot be guessed from response timing.',
                  'Credits are added only when a transaction matches the order and the transfer note. Unmatched transactions are reconciled manually.',
                ]
              : [
                  'Thanh toán bằng chuyển khoản ngân hàng. Chúng tôi không thu thập và không lưu thông tin thẻ.',
                  'Thông báo giao dịch từ SePay được xác thực bằng khóa API. Hệ thống so sánh khóa theo cách chống dò thời gian (constant-time), nên không thể đoán khóa qua thời gian phản hồi.',
                  'Credit chỉ được cộng khi giao dịch khớp với đơn hàng và nội dung chuyển khoản. Giao dịch không khớp được đối soát thủ công.',
                ]
          }
        />
      </LegalSection>

      <LegalSection id="chong-lam-dung" title={v('8. Chống lạm dụng', '8. Abuse prevention')}>
        <p>
          {v(
            'Một số thao tác có giới hạn tần suất để ngăn tự động hóa và tấn công dò tìm:',
            'Some actions are rate-limited to prevent automation and probing attacks:'
          )}
        </p>
        <LegalTable
          headers={en ? ['Action', 'Limit'] : ['Thao tác', 'Giới hạn']}
          rows={
            en
              ? [
                  ['Creating a credit top-up order', '5 times per minute per account'],
                  ['Updating profile and settings', '20 times per minute per account'],
                ]
              : [
                  ['Đặt đơn nạp credit', '5 lần mỗi phút cho mỗi tài khoản'],
                  ['Cập nhật hồ sơ và cài đặt', '20 lần mỗi phút cho mỗi tài khoản'],
                ]
          }
        />
        <p>
          {v(
            'Giới hạn hiện là lớp bảo vệ cơ bản và được đếm theo từng máy chủ xử lý. Khi hạ tầng mở rộng, chúng tôi sẽ chuyển sang bộ đếm dùng chung.',
            'These limits are currently a basic layer of protection and are counted separately on each processing server. As infrastructure scales, we will move to a shared counter.'
          )}
        </p>
      </LegalSection>

      <LegalSection id="trinh-duyet" title={v('9. Bảo vệ trình duyệt', '9. Browser protection')}>
        <p>
          {v(
            'Website gửi các tiêu đề bảo mật sau để bảo vệ bạn khi duyệt web:',
            'The website sends the following security headers to protect you while you browse:'
          )}
        </p>
        <LegalTable
          headers={en ? ['Header', 'Effect'] : ['Tiêu đề', 'Tác dụng']}
          rows={
            en
              ? [
                  ['X-Frame-Options: DENY', 'Prevents other websites from embedding this page in a frame, protecting against clickjacking'],
                  ['X-Content-Type-Options: nosniff', 'The browser does not guess file types, reducing the risk of content run under the wrong type'],
                  ['Referrer-Policy: strict-origin-when-cross-origin', 'Limits the page address information sent to other websites'],
                  ['Permissions-Policy', 'Turns off access to the camera, microphone and geolocation for the page'],
                  ['Strict-Transport-Security (HSTS)', 'Requires the browser to use HTTPS for the domain'],
                  [
                    'Content-Security-Policy (under monitoring)',
                    'Restricts sources of scripts, connections and resources. Currently in report-only mode; it will be enforced after alerts have been reviewed',
                  ],
                ]
              : [
                  ['X-Frame-Options: DENY', 'Không cho website khác nhúng trang này vào khung, chống tấn công giả mạo thao tác (clickjacking)'],
                  ['X-Content-Type-Options: nosniff', 'Trình duyệt không tự đoán kiểu tệp, giảm rủi ro thực thi nội dung sai kiểu'],
                  ['Referrer-Policy: strict-origin-when-cross-origin', 'Hạn chế thông tin địa chỉ trang được gửi sang website khác'],
                  ['Permissions-Policy', 'Tắt quyền truy cập camera, micro và vị trí địa lý cho trang'],
                  ['Strict-Transport-Security (HSTS)', 'Buộc trình duyệt dùng HTTPS cho tên miền'],
                  [
                    'Content-Security-Policy (đang giám sát)',
                    'Giới hạn nguồn script, kết nối và tài nguyên. Hiện đang ở chế độ báo cáo, sẽ bật chính thức sau khi rà soát cảnh báo',
                  ],
                ]
          }
        />
      </LegalSection>

      <LegalSection id="bi-mat-cau-hinh" title={v('10. Khóa bí mật và cấu hình', '10. Secret keys and configuration')}>
        <LegalList
          items={
            en
              ? [
                  'Secret keys (database service key, payment API key, AI model access key, link signing key) are stored only in environment variables on the server.',
                  'AI model keys and processing keys are held on a separate worker server, and are not included in the website source code or sent to the browser.',
                  'If a key is suspected to be compromised, we revoke it and issue a new key immediately, then update the configuration on the relevant servers.',
                ]
              : [
                  'Các khóa bí mật (khóa dịch vụ cơ sở dữ liệu, khóa API thanh toán, khóa truy cập mô hình AI, khóa ký liên kết) chỉ được lưu trong biến môi trường trên máy chủ.',
                  'Khóa mô hình AI và khóa xử lý nằm trên máy chủ worker riêng, không đưa vào mã nguồn website hay trình duyệt.',
                  'Khi nghi ngờ một khóa bị lộ, chúng tôi thu hồi và cấp khóa mới ngay, rồi cập nhật lại cấu hình trên các máy chủ liên quan.',
                ]
          }
        />
      </LegalSection>

      <LegalSection id="vai-tro-ban" title={v('11. Vai trò của bạn', '11. Your role')}>
        <p>{v('Bạn có thể giúp giữ tài khoản an toàn bằng cách:', 'You can help keep your account safe by:')}</p>
        <LegalList
          items={
            en
              ? [
                  'Protecting your sign-in email inbox with a strong password and two-factor authentication.',
                  'Not sharing sign-in links sent by email with anyone, including people claiming to be support staff.',
                  'Signing out when using a public or shared computer.',
                  'Not putting sensitive information (identity documents, account numbers, passwords) into prompts or uploaded images.',
                  'Contacting us immediately if you see unfamiliar transactions or activity in your account.',
                ]
              : [
                  'Bảo vệ hộp thư email đăng nhập bằng mật khẩu mạnh và xác thực hai lớp.',
                  'Không chia sẻ liên kết đăng nhập gửi qua email cho bất kỳ ai, kể cả người tự xưng là nhân viên hỗ trợ.',
                  'Đăng xuất khi dùng máy tính công cộng hoặc máy dùng chung.',
                  'Không đưa thông tin nhạy cảm (giấy tờ tùy thân, số tài khoản, mật khẩu) vào câu lệnh hoặc ảnh tải lên.',
                  'Liên hệ ngay nếu thấy giao dịch hoặc hoạt động lạ trong tài khoản.',
                ]
          }
        />
        <p>
          {en
            ? `${BRAND.name} staff will never ask you for your email password, two-factor codes, or to transfer money to a personal account.`
            : `Nhân viên ${BRAND.name} không bao giờ yêu cầu bạn cung cấp mật khẩu email, mã xác thực hai lớp hoặc chuyển tiền tới tài khoản cá nhân.`}
        </p>
      </LegalSection>

      <LegalSection id="bao-cao" title={v('12. Báo cáo lỗ hổng bảo mật', '12. Reporting vulnerabilities')}>
        <p>
          {en ? (
            <>
              If you discover a security vulnerability, please report it to us before publishing it. Email{' '}
              <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a>, with a subject line
              starting with &quot;[Security]&quot;. Contact information is published according to the standard at{' '}
              <code className="text-[#CBD5E1]">/.well-known/security.txt</code>.
            </>
          ) : (
            <>
              Nếu bạn phát hiện lỗ hổng bảo mật, vui lòng báo cho chúng tôi trước khi công bố. Gửi email tới{' '}
              <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a>, tiêu đề bắt đầu bằng
              &quot;[Security]&quot;. Thông tin liên hệ được công bố theo chuẩn tại{' '}
              <code className="text-[#CBD5E1]">/.well-known/security.txt</code>.
            </>
          )}
        </p>
        <p>{v('Để giúp chúng tôi tái hiện lỗi nhanh, hãy mô tả:', 'To help us reproduce the bug quickly, please describe:')}</p>
        <LegalList
          items={
            en
              ? [
                  'The location of the bug (page path or API) and the steps to reproduce it.',
                  'The impact you believe could occur.',
                  'Do not access, modify or delete other people’s data when testing. Stop immediately if you see data that does not belong to you.',
                ]
              : [
                  'Vị trí lỗi (đường dẫn trang hoặc API) và các bước tái hiện.',
                  'Tác động bạn cho là có thể xảy ra.',
                  'Không truy cập, sửa hoặc xóa dữ liệu của người khác khi thử nghiệm. Dừng lại ngay nếu thấy dữ liệu không thuộc về bạn.',
                ]
          }
        />
        <OwnerNote>
          {v(
            'thời hạn phản hồi báo cáo bảo mật, cam kết ghi nhận người báo cáo và các điều kiện áp dụng cho nghiên cứu bảo mật có thiện chí.',
            'response time for security reports, commitment to credit reporters, and the conditions for good-faith security research.'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="su-co" title={v('13. Ứng phó sự cố', '13. Incident response')}>
        <p>
          {v(
            'Khi phát hiện sự cố có thể ảnh hưởng đến dữ liệu, chúng tôi khoanh vùng và khắc phục, rà soát nguyên nhân, và thông báo tới những người dùng bị ảnh hưởng kèm hướng dẫn các bước cần làm, chẳng hạn đổi email đăng nhập hoặc đăng xuất khỏi mọi thiết bị.',
            'When we detect an incident that may affect data, we contain and fix it, review its cause, and notify affected users with instructions on the steps to take, such as changing your sign-in email or signing out of all devices.'
          )}
        </p>
        <OwnerNote>
          {v(
            'quy trình và thời hạn thông báo sự cố cho cơ quan có thẩm quyền và người dùng theo quy định hiện hành (Nghị định 13/2023/NĐ-CP).',
            'the incident notification procedure and deadlines for the competent authority and users under current regulations (Decree 13/2023/NĐ-CP).'
          )}
        </OwnerNote>
      </LegalSection>
    </LegalLayout>
  );
}
