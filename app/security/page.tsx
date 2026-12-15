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
  return pageSeo('security', await getLocale());
}

export default async function SecurityPage() {
  const locale = await getLocale();
  const v = (vi: string, e: string, z?: string) => pick(locale, { en: e, vi: vi, zh: z ?? e });

  const TOC: LegalTocItem[] = [
    { id: 'tong-quan', title: v('1. Tổng quan', '1. Overview', '1. 概览') },
    { id: 'xac-thuc', title: v('2. Xác thực đăng nhập', '2. Sign-in authentication', '2. 登录身份验证') },
    { id: 'phien', title: v('3. Phiên làm việc', '3. Sessions', '3. 登录会话') },
    { id: 'truyen-tai', title: v('4. Mã hóa khi truyền', '4. Encryption in transit', '4. 传输加密') },
    { id: 'phan-quyen', title: v('5. Phân quyền dữ liệu', '5. Data access control', '5. 数据权限控制') },
    { id: 'tep', title: v('6. Video và ảnh tham chiếu', '6. Videos and reference images', '6. 视频与参考图片') },
    { id: 'thanh-toan', title: v('7. Thanh toán', '7. Payments', '7. 付款') },
    { id: 'chong-lam-dung', title: v('8. Chống lạm dụng', '8. Abuse prevention', '8. 防止滥用') },
    { id: 'trinh-duyet', title: v('9. Bảo vệ trình duyệt', '9. Browser protection', '9. 浏览器保护') },
    { id: 'bi-mat-cau-hinh', title: v('10. Khóa bí mật và cấu hình', '10. Secret keys and configuration', '10. 机密密钥与配置') },
    { id: 'vai-tro-ban', title: v('11. Vai trò của bạn', '11. Your role', '11. 你的角色') },
    { id: 'bao-cao', title: v('12. Báo cáo lỗ hổng', '12. Reporting vulnerabilities', '12. 报告安全漏洞') },
    { id: 'su-co', title: v('13. Ứng phó sự cố', '13. Incident response', '13. 事件响应') },
  ];

  return (
    <LegalLayout
        path="/security"
        origin={siteOrigin()}
      badge={v('Bảo mật', 'Security', '安全')}
      title={v('Bảo mật Hệ thống & Tài khoản', 'System & Account Security', '系统与账户安全')}
      updated={v('Tháng 11 năm 2026', 'November 2026', '2026 年 11 月')}
      toc={TOC}
      intro={pick(locale, {
        en: (
          <p>
            This page describes the security measures in place at {BRAND.name} to protect your account and data, and how you can help keep
            your account safe. For how we collect and process data, see the{' '}
            <Link href="/privacy" className="text-[#FF9F1C] hover:underline">Privacy Policy</Link>.
          </p>
        ),
        vi: (
          <p>
            Trang này mô tả các biện pháp bảo mật đang áp dụng tại {BRAND.name} để bảo vệ tài khoản và dữ liệu của bạn, đồng thời
            hướng dẫn cách bạn có thể góp phần giữ tài khoản an toàn. Thông tin về việc thu thập và xử lý dữ liệu xem tại{' '}
            <Link href="/privacy" className="text-[#FF9F1C] hover:underline">Chính sách bảo mật</Link>.
          </p>
        ),
        zh: (
          <p>
            本页介绍 {BRAND.name} 为保护你的账户和数据所采取的安全措施，并说明你如何帮助保持账户安全。有关数据收集与处理的信息，请见{' '}
            <Link href="/privacy" className="text-[#FF9F1C] hover:underline">隐私政策</Link>。
          </p>
        ),
      })}
    >
      <LegalSection id="tong-quan" title={v('1. Tổng quan', '1. Overview', '1. 概览')}>
        <p>
          {v(
            'Chúng tôi bảo vệ dữ liệu theo nhiều lớp, để một lỗi ở một lớp không làm lộ toàn bộ hệ thống:',
            'We protect data in several layers, so that a fault in one layer does not expose the whole system:',
            '我们采用多层防护，使某一层出现故障时不会导致整个系统暴露：'
          )}
        </p>
        <LegalList
          items={pick(locale, {
            en: [
              'Sign-in does not require a password, which reduces the risk of a reused password being leaked.',
              'The server verifies the sign-in session before processing any sensitive request, and does not trust information the browser declares about itself.',
              'The database administrative key exists only on the server and never appears in the browser.',
              'Videos and reference images are accessed through signed links with a short expiry.',
            ],
            vi: [
              'Đăng nhập không cần mật khẩu, giảm nguy cơ lộ mật khẩu tái sử dụng.',
              'Máy chủ xác minh phiên đăng nhập trước khi xử lý mọi yêu cầu nhạy cảm, không tin vào thông tin do trình duyệt tự khai.',
              'Khóa quản trị cơ sở dữ liệu chỉ tồn tại trên máy chủ, không xuất hiện trong trình duyệt.',
              'Video và ảnh tham chiếu được truy cập qua liên kết có chữ ký và thời hạn ngắn.',
            ],
            zh: [
              '登录无需密码，降低了重复使用的密码被泄露的风险。',
              '服务器在处理任何敏感请求前都会验证登录会话，并且不信任浏览器自行声明的信息。',
              '数据库管理密钥仅存在于服务器上，绝不会出现在浏览器中。',
              '视频和参考图片通过带签名且有效期较短的链接访问。',
            ],
          })}
        />
      </LegalSection>

      <LegalSection id="xac-thuc" title={v('2. Xác thực đăng nhập', '2. Sign-in authentication', '2. 登录身份验证')}>
        <p>{v('Bạn đăng nhập bằng một trong hai cách:', 'You sign in in one of two ways:', '你可以通过以下两种方式之一登录：')}</p>
        <LegalList
          items={pick(locale, {
            en: [
              <>
                <strong className="text-[#F8FAFC]">Email link (magic link):</strong> enter your email, then click the link in the message sent
                to your inbox. The link only signs in to the account tied to that exact email address, and is confirmed on the system’s
                authentication page.
              </>,
              <>
                <strong className="text-[#F8FAFC]">Google account:</strong> authenticated through Google using the OAuth protocol. We never
                receive your Google password.
              </>,
            ],
            vi: [
              <>
                <strong className="text-[#F8FAFC]">Liên kết qua email (magic link):</strong> nhập email, bấm liên kết trong thư gửi tới hộp thư của bạn.
                Liên kết chỉ đăng nhập được vào tài khoản gắn với đúng địa chỉ email đó, và được xác nhận tại trang xác thực của hệ thống.
              </>,
              <>
                <strong className="text-[#F8FAFC]">Tài khoản Google:</strong> xác thực qua Google với giao thức OAuth, chúng tôi không nhận mật khẩu Google của bạn.
              </>,
            ],
            zh: [
              <>
                <strong className="text-[#F8FAFC]">邮件链接（magic link）：</strong>输入邮箱，然后点击发送至你收件箱的邮件中的链接。该链接只能登录与该邮箱地址绑定的账户，
                并会在系统的身份验证页面上确认。
              </>,
              <>
                <strong className="text-[#F8FAFC]">Google 账户：</strong>通过 Google 进行身份验证，采用 OAuth 协议，我们不会接收你的 Google 密码。
              </>,
            ],
          })}
        />
        <p>
          {pick(locale, {
            en: (
              <>
                We do not store passwords, because the service does not use them. So{' '}
                <strong className="text-[#F8FAFC]">your sign-in email inbox is the key to your account</strong>. Protect that inbox with
                two-factor authentication from your email provider.
              </>
            ),
            vi: (
              <>
                Chúng tôi không lưu mật khẩu, vì dịch vụ không dùng mật khẩu. Vì vậy, <strong className="text-[#F8FAFC]">hộp thư email đăng nhập chính là chìa khóa tài khoản</strong>.
                Hãy bảo vệ hộp thư đó bằng xác thực hai lớp của nhà cung cấp email.
              </>
            ),
            zh: (
              <>
                我们不保存密码，因为本服务不使用密码。因此，<strong className="text-[#F8FAFC]">你的登录邮箱就是账户的钥匙</strong>。
                请为该邮箱启用邮箱服务商提供的两步验证加以保护。
              </>
            ),
          })}
        </p>
      </LegalSection>

      <LegalSection id="phien" title={v('3. Phiên làm việc', '3. Sessions', '3. 登录会话')}>
        <p>
          {v(
            'Phiên đăng nhập được lưu trong cookie do hệ thống xác thực quản lý. Cookie phiên được gửi đi khi cần và được làm mới tự động trong quá trình sử dụng.',
            'The sign-in session is kept in a cookie managed by the authentication system. The session cookie is sent when needed and refreshed automatically while you use the service.',
            '登录会话保存在由身份验证系统管理的 cookie 中。会话 cookie 会在需要时发送，并在你使用服务期间自动刷新。'
          )}
        </p>
        <LegalList
          items={pick(locale, {
            en: [
              <>Sign out of the current device: click sign out in the navigation bar.</>,
              <>
                Sign out of <strong className="text-[#F8FAFC]">all devices</strong>: go to{' '}
                <Link href="/settings" className="text-[#FF9F1C] hover:underline">Settings</Link>, Account and security section. Sessions on all
                devices will end and you will need to sign in again.
              </>,
            ],
            vi: [
              <>Đăng xuất khỏi thiết bị hiện tại: bấm đăng xuất trên thanh điều hướng.</>,
              <>
                Đăng xuất khỏi <strong className="text-[#F8FAFC]">mọi thiết bị</strong>: vào <Link href="/settings" className="text-[#FF9F1C] hover:underline">Cài đặt</Link>, mục Tài khoản và bảo mật. Phiên ở tất cả thiết bị sẽ kết thúc, bạn cần đăng nhập lại.
              </>,
            ],
            zh: [
              <>退出当前设备：点击导航栏中的退出。</>,
              <>
                退出<strong className="text-[#F8FAFC]">所有设备</strong>：前往<Link href="/settings" className="text-[#FF9F1C] hover:underline">设置</Link>中的“账户和安全”部分。
                所有设备上的会话都将结束，你需要重新登录。
              </>,
            ],
          })}
        />
        <p>
          {v(
            'Hãy dùng chức năng này khi đăng nhập trên máy công cộng hoặc khi nghi ngờ tài khoản bị truy cập trái phép.',
            'Use this feature when signing in on a public or shared computer, or when you suspect your account has been accessed without permission.',
            '在公共或共用电脑上登录，或怀疑账户被未经授权访问时，请使用此功能。'
          )}
        </p>
      </LegalSection>

      <LegalSection id="truyen-tai" title={v('4. Mã hóa khi truyền dữ liệu', '4. Encryption in transit', '4. 传输中的数据加密')}>
        <LegalList
          items={pick(locale, {
            en: [
              'The website works only over HTTPS. The browser is instructed to always use HTTPS for this domain (HSTS), even when you type the address without https://.',
              'Connections between the website, the database and processing servers go through encrypted channels.',
              'Video download links use HTTPS and carry a signature.',
            ],
            vi: [
              'Website chỉ hoạt động qua HTTPS. Trình duyệt được yêu cầu luôn dùng HTTPS cho tên miền này (HSTS), kể cả khi bạn gõ địa chỉ không có https://.',
              'Kết nối giữa website, cơ sở dữ liệu và máy chủ xử lý đều đi qua kênh được mã hóa.',
              'Liên kết tải video là HTTPS và có chữ ký xác thực.',
            ],
            zh: [
              '网站仅通过 HTTPS 运行。浏览器被要求对该域名始终使用 HTTPS（HSTS），即使你输入的地址未带 https://。',
              '网站、数据库与处理服务器之间的连接均通过加密通道进行。',
              '视频下载链接使用 HTTPS，并带有签名验证。',
            ],
          })}
        />
      </LegalSection>

      <LegalSection id="phan-quyen" title={v('5. Phân quyền dữ liệu', '5. Data access control', '5. 数据权限控制')}>
        <p>
          {pick(locale, {
            en: (
              <>
                User data tables have <strong className="text-[#F8FAFC]">Row Level Security (RLS)</strong> enabled from the first migration. So at
                the database layer, each account can read and write only its own data, even if there is a bug in the application layer.
              </>
            ),
            vi: (
              <>
                Các bảng dữ liệu người dùng được bật <strong className="text-[#F8FAFC]">Row Level Security (RLS)</strong> ngay từ migration đầu tiên.
                Nhờ đó, ở tầng cơ sở dữ liệu, mỗi tài khoản chỉ đọc và ghi được dữ liệu của chính mình, kể cả khi có lỗi ở tầng ứng dụng.
              </>
            ),
            zh: (
              <>
                用户数据表从首次数据库迁移起即启用了 <strong className="text-[#F8FAFC]">行级安全（Row Level Security，RLS）</strong>。
                因此在数据库层面，即使应用层存在漏洞，每个账户也只能读写自己的数据。
              </>
            ),
          })}
        </p>
        <LegalList
          items={pick(locale, {
            en: [
              'Administrator rights are checked on the server, not based on information sent by the browser.',
              'Administrative actions (approving payments, adding or deducting credits) are recorded and reserved for accounts granted admin rights.',
              'Full-access service keys are used only on the server and processing workers, and are never sent to the browser.',
            ],
            vi: [
              'Quyền quản trị viên được kiểm tra trên máy chủ, không dựa vào thông tin do trình duyệt gửi lên.',
              'Các thao tác quản trị (duyệt thanh toán, cộng hoặc trừ credit) được ghi nhận và chỉ dành cho tài khoản quản trị được cấp quyền.',
              'Khóa dịch vụ có quyền truy cập đầy đủ chỉ được dùng trên máy chủ và worker xử lý, không bao giờ gửi tới trình duyệt.',
            ],
            zh: [
              '管理员权限在服务器端检查，而不是依据浏览器发送的信息。',
              '管理操作（批准付款、增加或扣除 credit）会被记录，且仅限获得管理员权限的账户使用。',
              '拥有完全访问权限的服务密钥仅在服务器和处理工作进程上使用，绝不会发送到浏览器。',
            ],
          })}
        />
      </LegalSection>

      <LegalSection id="tep" title={v('6. Video và ảnh tham chiếu', '6. Videos and reference images', '6. 视频与参考图片')}>
        <LegalTable
          headers={pick(locale, {
            en: ['File type', 'Protection'],
            vi: ['Loại tệp', 'Cách bảo vệ'],
            zh: ['文件类型', '保护方式'],
          })}
          rows={pick(locale, {
            en: [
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
            ],
            vi: [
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
            ],
            zh: [
              [
                '已渲染视频',
                '只能通过带签名的链接下载，该链接与特定路径绑定，10 分钟后过期。超过该时限再复制使用的链接将失效。',
              ],
              [
                '参考图片',
                '存放在私有、非公开的存储中。通过服务器签发的、有时效的上传链接上传。大小限制为 10 MB，且仅接受 PNG、JPEG 和 WebP 格式。',
              ],
              [
                '渲染时的参考图片',
                '工作进程使用内部服务权限下载图片，并在处理前检查文件格式签名，而不仅依据文件扩展名。',
              ],
            ],
          })}
        />
        <OwnerNote>
          {v(
            'thời hạn tự động xóa video và ảnh tham chiếu sau khi tác vụ hoàn tất (xem thêm mục Lưu trữ trong Chính sách bảo mật).',
            'the time limit for automatically deleting videos and reference images after a job completes (see also the Storage section in the Privacy Policy).',
            '视频和参考图片在任务完成后自动删除的时限（另见隐私政策中的“存储”部分）。'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="thanh-toan" title={v('7. Thanh toán', '7. Payments', '7. 付款')}>
        <LegalList
          items={pick(locale, {
            en: [
              'Payment is made by bank transfer. We do not collect or store card information.',
              'Transaction notifications from SePay are authenticated with an API key. The system compares keys in constant time, so the key cannot be guessed from response timing.',
              'Credits are added only when a transaction matches the order and the transfer note. Unmatched transactions are reconciled manually.',
            ],
            vi: [
              'Thanh toán bằng chuyển khoản ngân hàng. Chúng tôi không thu thập và không lưu thông tin thẻ.',
              'Thông báo giao dịch từ SePay được xác thực bằng khóa API. Hệ thống so sánh khóa theo cách chống dò thời gian (constant-time), nên không thể đoán khóa qua thời gian phản hồi.',
              'Credit chỉ được cộng khi giao dịch khớp với đơn hàng và nội dung chuyển khoản. Giao dịch không khớp được đối soát thủ công.',
            ],
            zh: [
              '付款通过银行转账完成。我们不收集也不存储银行卡信息。',
              '来自 SePay 的交易通知通过 API 密钥进行身份验证。系统采用抗计时探测（constant-time）的方式比较密钥，因此无法根据响应时间猜出密钥。',
              '只有当交易与订单及转账备注相符时，才会计入 credit。无法匹配的交易将进行人工对账。',
            ],
          })}
        />
      </LegalSection>

      <LegalSection id="chong-lam-dung" title={v('8. Chống lạm dụng', '8. Abuse prevention', '8. 防止滥用')}>
        <p>
          {v(
            'Một số thao tác có giới hạn tần suất để ngăn tự động hóa và tấn công dò tìm:',
            'Some actions are rate-limited to prevent automation and probing attacks:',
            '部分操作设有频率限制，以防止自动化程序和探测攻击：'
          )}
        </p>
        <LegalTable
          headers={pick(locale, {
            en: ['Action', 'Limit'],
            vi: ['Thao tác', 'Giới hạn'],
            zh: ['操作', '限制'],
          })}
          rows={pick(locale, {
            en: [
              ['Creating a credit top-up order', '5 times per minute per account'],
              ['Updating profile and settings', '20 times per minute per account'],
            ],
            vi: [
              ['Đặt đơn nạp credit', '5 lần mỗi phút cho mỗi tài khoản'],
              ['Cập nhật hồ sơ và cài đặt', '20 lần mỗi phút cho mỗi tài khoản'],
            ],
            zh: [
              ['提交 credit 充值订单', '每个账户每分钟 5 次'],
              ['更新个人资料和设置', '每个账户每分钟 20 次'],
            ],
          })}
        />
        <p>
          {v(
            'Giới hạn hiện là lớp bảo vệ cơ bản và được đếm theo từng máy chủ xử lý. Khi hạ tầng mở rộng, chúng tôi sẽ chuyển sang bộ đếm dùng chung.',
            'These limits are currently a basic layer of protection and are counted separately on each processing server. As infrastructure scales, we will move to a shared counter.',
            '这些限制目前只是基础防护，并且在每台处理服务器上分别计数。随着基础设施扩展，我们将改用共享计数器。'
          )}
        </p>
      </LegalSection>

      <LegalSection id="trinh-duyet" title={v('9. Bảo vệ trình duyệt', '9. Browser protection', '9. 浏览器保护')}>
        <p>
          {v(
            'Website gửi các tiêu đề bảo mật sau để bảo vệ bạn khi duyệt web:',
            'The website sends the following security headers to protect you while you browse:',
            '网站发送以下安全响应头，以在你浏览网页时保护你：'
          )}
        </p>
        <LegalTable
          headers={pick(locale, {
            en: ['Header', 'Effect'],
            vi: ['Tiêu đề', 'Tác dụng'],
            zh: ['响应头', '作用'],
          })}
          rows={pick(locale, {
            en: [
              ['X-Frame-Options: DENY', 'Prevents other websites from embedding this page in a frame, protecting against clickjacking'],
              ['X-Content-Type-Options: nosniff', 'The browser does not guess file types, reducing the risk of content run under the wrong type'],
              ['Referrer-Policy: strict-origin-when-cross-origin', 'Limits the page address information sent to other websites'],
              ['Permissions-Policy', 'Turns off access to the camera, microphone and geolocation for the page'],
              ['Strict-Transport-Security (HSTS)', 'Requires the browser to use HTTPS for the domain'],
              [
                'Content-Security-Policy (under monitoring)',
                'Restricts sources of scripts, connections and resources. Currently in report-only mode; it will be enforced after alerts have been reviewed',
              ],
            ],
            vi: [
              ['X-Frame-Options: DENY', 'Không cho website khác nhúng trang này vào khung, chống tấn công giả mạo thao tác (clickjacking)'],
              ['X-Content-Type-Options: nosniff', 'Trình duyệt không tự đoán kiểu tệp, giảm rủi ro thực thi nội dung sai kiểu'],
              ['Referrer-Policy: strict-origin-when-cross-origin', 'Hạn chế thông tin địa chỉ trang được gửi sang website khác'],
              ['Permissions-Policy', 'Tắt quyền truy cập camera, micro và vị trí địa lý cho trang'],
              ['Strict-Transport-Security (HSTS)', 'Buộc trình duyệt dùng HTTPS cho tên miền'],
              [
                'Content-Security-Policy (đang giám sát)',
                'Giới hạn nguồn script, kết nối và tài nguyên. Hiện đang ở chế độ báo cáo, sẽ bật chính thức sau khi rà soát cảnh báo',
              ],
            ],
            zh: [
              ['X-Frame-Options: DENY', '禁止其他网站将本页面嵌入框架，防止点击劫持（clickjacking）'],
              ['X-Content-Type-Options: nosniff', '浏览器不会自行猜测文件类型，降低以错误类型执行内容的风险'],
              ['Referrer-Policy: strict-origin-when-cross-origin', '限制发送给其他网站的页面地址信息'],
              ['Permissions-Policy', '关闭本页面对摄像头、麦克风和地理位置的访问权限'],
              ['Strict-Transport-Security (HSTS)', '要求浏览器对该域名使用 HTTPS'],
              [
                'Content-Security-Policy（监控中）',
                '限制脚本、连接和资源的来源。目前处于仅报告模式，待审查告警后将正式启用。',
              ],
            ],
          })}
        />
      </LegalSection>

      <LegalSection id="bi-mat-cau-hinh" title={v('10. Khóa bí mật và cấu hình', '10. Secret keys and configuration', '10. 机密密钥与配置')}>
        <LegalList
          items={pick(locale, {
            en: [
              'Secret keys (database service key, payment API key, AI model access key, link signing key) are stored only in environment variables on the server.',
              'AI model keys and processing keys are held on a separate worker server, and are not included in the website source code or sent to the browser.',
              'If a key is suspected to be compromised, we revoke it and issue a new key immediately, then update the configuration on the relevant servers.',
            ],
            vi: [
              'Các khóa bí mật (khóa dịch vụ cơ sở dữ liệu, khóa API thanh toán, khóa truy cập mô hình AI, khóa ký liên kết) chỉ được lưu trong biến môi trường trên máy chủ.',
              'Khóa mô hình AI và khóa xử lý nằm trên máy chủ worker riêng, không đưa vào mã nguồn website hay trình duyệt.',
              'Khi nghi ngờ một khóa bị lộ, chúng tôi thu hồi và cấp khóa mới ngay, rồi cập nhật lại cấu hình trên các máy chủ liên quan.',
            ],
            zh: [
              '机密密钥（数据库服务密钥、支付 API 密钥、AI 模型访问密钥、链接签名密钥）仅保存在服务器的环境变量中。',
              'AI 模型密钥和处理密钥保存在独立的工作服务器上，不会包含在网站源代码中，也不会发送到浏览器。',
              '如怀疑某个密钥已泄露，我们会立即吊销并签发新密钥，然后更新相关服务器上的配置。',
            ],
          })}
        />
      </LegalSection>

      <LegalSection id="vai-tro-ban" title={v('11. Vai trò của bạn', '11. Your role', '11. 你的角色')}>
        <p>{v('Bạn có thể giúp giữ tài khoản an toàn bằng cách:', 'You can help keep your account safe by:', '你可以通过以下方式帮助保持账户安全：')}</p>
        <LegalList
          items={pick(locale, {
            en: [
              'Protecting your sign-in email inbox with a strong password and two-factor authentication.',
              'Not sharing sign-in links sent by email with anyone, including people claiming to be support staff.',
              'Signing out when using a public or shared computer.',
              'Not putting sensitive information (identity documents, account numbers, passwords) into prompts or uploaded images.',
              'Contacting us immediately if you see unfamiliar transactions or activity in your account.',
            ],
            vi: [
              'Bảo vệ hộp thư email đăng nhập bằng mật khẩu mạnh và xác thực hai lớp.',
              'Không chia sẻ liên kết đăng nhập gửi qua email cho bất kỳ ai, kể cả người tự xưng là nhân viên hỗ trợ.',
              'Đăng xuất khi dùng máy tính công cộng hoặc máy dùng chung.',
              'Không đưa thông tin nhạy cảm (giấy tờ tùy thân, số tài khoản, mật khẩu) vào câu lệnh hoặc ảnh tải lên.',
              'Liên hệ ngay nếu thấy giao dịch hoặc hoạt động lạ trong tài khoản.',
            ],
            zh: [
              '使用强密码和两步验证来保护接收登录邮件的邮箱。',
              '不要与任何人分享通过邮件发送的登录链接，包括自称是客服人员的人。',
              '在使用公共或共用电脑时退出登录。',
              '不要将敏感信息（身份证件、账号、密码）放入提示词或上传的图片中。',
              '如发现账户中有陌生的交易或活动，请立即与我们联系。',
            ],
          })}
        />
        <p>
          {pick(locale, {
            en: `${BRAND.name} staff will never ask you for your email password, two-factor codes, or to transfer money to a personal account.`,
            vi: `Nhân viên ${BRAND.name} không bao giờ yêu cầu bạn cung cấp mật khẩu email, mã xác thực hai lớp hoặc chuyển tiền tới tài khoản cá nhân.`,
            zh: `${BRAND.name} 工作人员绝不会要求你提供邮箱密码、两步验证码，或将款项转入个人账户。`,
          })}
        </p>
      </LegalSection>

      <LegalSection id="bao-cao" title={v('12. Báo cáo lỗ hổng bảo mật', '12. Reporting vulnerabilities', '12. 报告安全漏洞')}>
        <p>
          {pick(locale, {
            en: (
              <>
                If you discover a security vulnerability, please report it to us before publishing it. Email{' '}
                <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a>, with a subject line
                starting with &quot;[Security]&quot;. Contact information is published according to the standard at{' '}
                <code className="text-[#CBD5E1]">/.well-known/security.txt</code>.
              </>
            ),
            vi: (
              <>
                Nếu bạn phát hiện lỗ hổng bảo mật, vui lòng báo cho chúng tôi trước khi công bố. Gửi email tới{' '}
                <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a>, tiêu đề bắt đầu bằng
                &quot;[Security]&quot;. Thông tin liên hệ được công bố theo chuẩn tại{' '}
                <code className="text-[#CBD5E1]">/.well-known/security.txt</code>.
              </>
            ),
            zh: (
              <>
                如果你发现安全漏洞，请在公开披露之前先告知我们。请发送邮件至{' '}
                <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a>，邮件主题以“[Security]”开头。
                联系信息依照 <code className="text-[#CBD5E1]">/.well-known/security.txt</code> 标准公布。
              </>
            ),
          })}
        </p>
        <p>{v('Để giúp chúng tôi tái hiện lỗi nhanh, hãy mô tả:', 'To help us reproduce the bug quickly, please describe:', '为帮助我们尽快复现问题，请描述以下内容：')}</p>
        <LegalList
          items={pick(locale, {
            en: [
              'The location of the bug (page path or API) and the steps to reproduce it.',
              'The impact you believe could occur.',
              'Do not access, modify or delete other people’s data when testing. Stop immediately if you see data that does not belong to you.',
            ],
            vi: [
              'Vị trí lỗi (đường dẫn trang hoặc API) và các bước tái hiện.',
              'Tác động bạn cho là có thể xảy ra.',
              'Không truy cập, sửa hoặc xóa dữ liệu của người khác khi thử nghiệm. Dừng lại ngay nếu thấy dữ liệu không thuộc về bạn.',
            ],
            zh: [
              '漏洞位置（页面路径或 API）以及复现步骤。',
              '你认为可能产生的影响。',
              '测试时不要访问、修改或删除他人的数据。一旦发现不属于你的数据，请立即停止。',
            ],
          })}
        />
        <OwnerNote>
          {v(
            'thời hạn phản hồi báo cáo bảo mật, cam kết ghi nhận người báo cáo và các điều kiện áp dụng cho nghiên cứu bảo mật có thiện chí.',
            'response time for security reports, commitment to credit reporters, and the conditions for good-faith security research.',
            '安全报告的回复时限、致谢报告人的承诺，以及善意安全研究的适用条件。'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="su-co" title={v('13. Ứng phó sự cố', '13. Incident response', '13. 事件响应')}>
        <p>
          {v(
            'Khi phát hiện sự cố có thể ảnh hưởng đến dữ liệu, chúng tôi khoanh vùng và khắc phục, rà soát nguyên nhân, và thông báo tới những người dùng bị ảnh hưởng kèm hướng dẫn các bước cần làm, chẳng hạn đổi email đăng nhập hoặc đăng xuất khỏi mọi thiết bị.',
            'When we detect an incident that may affect data, we contain and fix it, review its cause, and notify affected users with instructions on the steps to take, such as changing your sign-in email or signing out of all devices.',
            '发现可能影响数据的事件时，我们会隔离并修复、审查其原因，并通知受影响的用户，同时说明需要采取的步骤，例如更改登录邮箱或退出所有设备。'
          )}
        </p>
        <OwnerNote>
          {v(
            'quy trình và thời hạn thông báo sự cố cho cơ quan có thẩm quyền và người dùng theo quy định hiện hành (Nghị định 13/2023/NĐ-CP).',
            'the incident notification procedure and deadlines for the competent authority and users under current regulations (Decree 13/2023/NĐ-CP).',
            '依据现行规定（Nghị định 13/2023/NĐ-CP），向主管机关和用户发出事件通知的程序及时限。'
          )}
        </OwnerNote>
      </LegalSection>
    </LegalLayout>
  );
}
