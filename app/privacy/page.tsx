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
    title: en ? `Privacy Policy - ${BRAND.name}` : `Chính sách Bảo mật - ${BRAND.name}`,
    description: en
      ? 'How SONNESTRA collects, stores and shares personal data, where it is kept, who receives it and your rights.'
      : 'Chính sách bảo mật thông tin và dữ liệu cá nhân tại SONNESTRA: dữ liệu nào được thu thập, lưu ở đâu, chia sẻ với ai và quyền của bạn.',
  }, '/privacy', en);
}

export default async function PrivacyPage() {
  const en = (await getLocale()) === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);

  const TOC: LegalTocItem[] = [
    { id: 'pham-vi', title: v('1. Phạm vi áp dụng', '1. Scope') },
    { id: 'thu-thap', title: v('2. Dữ liệu chúng tôi thu thập', '2. Data we collect') },
    { id: 'muc-dich', title: v('3. Mục đích và cơ sở xử lý', '3. Purposes and legal bases') },
    { id: 'luu-tru', title: v('4. Lưu trữ và thời hạn', '4. Storage and retention') },
    { id: 'chia-se', title: v('5. Chia sẻ với bên thứ ba', '5. Sharing with third parties') },
    { id: 'cookie', title: v('6. Cookie và phân tích', '6. Cookies and analytics') },
    { id: 'quyen', title: v('7. Quyền của bạn', '7. Your rights') },
    { id: 'bao-mat', title: v('8. Bảo mật kỹ thuật', '8. Technical security') },
    { id: 'tre-em', title: v('9. Người dùng dưới 18 tuổi', '9. Users under 18') },
    { id: 'thay-doi', title: v('10. Thay đổi và liên hệ', '10. Changes and contact') },
  ];

  return (
    <LegalLayout
        path="/privacy"
        origin={siteOrigin()}
      badge={v('Bảo vệ dữ liệu', 'Data protection')}
      title={v('Chính sách Bảo mật Thông tin', 'Privacy Policy')}
      updated={v('Tháng 11 năm 2026', 'November 2026')}
      toc={TOC}
      intro={
        en ? (
          <p>
            This policy explains what data {BRAND.name} collects when you use the website and video generation service, why we need it,
            where it is stored, who we share it with, and what you can do with your data. Please read it together with the{' '}
            <Link href="/terms" className="text-[#FF9F1C] hover:underline">Terms of Service</Link>.
          </p>
        ) : (
          <p>
            Chính sách này giải thích {BRAND.name} thu thập những dữ liệu nào khi bạn sử dụng website và dịch vụ tạo video,
            vì sao chúng tôi cần chúng, lưu ở đâu, chia sẻ với ai và bạn có thể làm gì với dữ liệu của mình. Vui lòng đọc cùng{' '}
            <Link href="/terms" className="text-[#FF9F1C] hover:underline">Điều khoản dịch vụ</Link>.
          </p>
        )
      }
    >
      <LegalSection id="pham-vi" title={v('1. Phạm vi áp dụng', '1. Scope')}>
        <p>
          {en
            ? `This policy applies to the website ${BRAND.domain}, the video creation pages, profile pages, settings and all interactions with our system, including system emails sent to you.`
            : `Chính sách áp dụng cho website ${BRAND.domain}, trang tạo video, trang hồ sơ, cài đặt và mọi tương tác với hệ thống của chúng tôi, kể cả email hệ thống gửi cho bạn.`}
        </p>
        <p>
          {en ? (
            <>
              The operator and controller of personal data is <strong className="text-[#F8FAFC]">{BRAND.companyName}</strong>, address{' '}
              {BRAND.address}.
            </>
          ) : (
            <>
              Đơn vị vận hành và chịu trách nhiệm về dữ liệu cá nhân là <strong className="text-[#F8FAFC]">{BRAND.companyName}</strong>,
              địa chỉ {BRAND.address}.
            </>
          )}
        </p>
        <OwnerNote>
          {v(
            'mã số doanh nghiệp, cơ quan cấp và ngày cấp giấy chứng nhận đăng ký doanh nghiệp.',
            'business registration code, issuing authority and issue date of the business registration certificate.'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="thu-thap" title={v('2. Dữ liệu chúng tôi thu thập', '2. Data we collect')}>
        <p>
          {v(
            'Chúng tôi chỉ thu thập dữ liệu cần để vận hành dịch vụ, bảo mật tài khoản và đối soát thanh toán. Cụ thể:',
            'We only collect data needed to operate the service, secure your account and reconcile payments. Specifically:'
          )}
        </p>
        <LegalTable
          headers={en ? ['Data group', 'Examples', 'Why it is needed'] : ['Nhóm dữ liệu', 'Ví dụ', 'Vì sao cần']}
          rows={
            en
              ? [
                  [
                    'Account',
                    'Sign-in email, display name, full name entered at registration, account creation time',
                    'Signing in, displaying your profile, sending account-related notifications',
                  ],
                  [
                    'Personal profile (optional)',
                    'Short bio, creative field, avatar colour, default aspect ratio and resolution',
                    'Personalising the interface and suggestions. You can leave it blank or delete it at any time',
                  ],
                  [
                    'Content you create',
                    'Prompts, uploaded reference images, video parameters (aspect ratio, resolution, duration)',
                    'Performing the video generation jobs you request',
                  ],
                  [
                    'Jobs and credits',
                    'Job status, start and end times, credits deducted or refunded, technical error messages',
                    'Running the queue, refunding credits automatically on errors, handling complaints',
                  ],
                  [
                    'Payments',
                    'Order code, amount, transfer note, time the transaction is confirmed through SePay',
                    'Reconciling and crediting the correct account',
                  ],
                  [
                    'Technical and security',
                    'Error logs, request times, number of actions in a short period',
                    'Detecting unusual access, preventing abuse, troubleshooting',
                  ],
                  [
                    'Analytics (only with your consent)',
                    'Page-view events via Google Tag Manager',
                    'Measuring how the website is used to improve the experience',
                  ],
                ]
              : [
                  [
                    'Tài khoản',
                    'Email đăng nhập, tên hiển thị, họ tên nhập lúc đăng ký, thời điểm tạo tài khoản',
                    'Đăng nhập, hiển thị hồ sơ, gửi thông báo liên quan đến tài khoản',
                  ],
                  [
                    'Hồ sơ cá nhân (tùy chọn)',
                    'Giới thiệu ngắn, lĩnh vực sáng tạo, màu avatar, mặc định tỷ lệ và độ phân giải',
                    'Cá nhân hóa giao diện và gợi ý. Bạn có thể bỏ trống hoặc xóa bất cứ lúc nào',
                  ],
                  [
                    'Nội dung bạn tạo',
                    'Câu lệnh (prompt), ảnh tham chiếu tải lên, thông số video (tỷ lệ, độ phân giải, thời lượng)',
                    'Thực hiện tác vụ tạo video bạn yêu cầu',
                  ],
                  [
                    'Tác vụ và credit',
                    'Trạng thái tác vụ, thời điểm bắt đầu và kết thúc, số credit đã trừ hoặc hoàn, thông báo lỗi kỹ thuật',
                    'Vận hành hàng đợi, hoàn credit tự động khi lỗi, xử lý khiếu nại',
                  ],
                  [
                    'Thanh toán',
                    'Mã đơn hàng, số tiền, nội dung chuyển khoản, thời điểm giao dịch được xác nhận qua SePay',
                    'Đối soát và cộng credit đúng tài khoản',
                  ],
                  [
                    'Kỹ thuật và bảo mật',
                    'Nhật ký lỗi, thời điểm yêu cầu, số lần thao tác trong thời gian ngắn',
                    'Phát hiện truy cập bất thường, chống lạm dụng, khắc phục sự cố',
                  ],
                  [
                    'Phân tích (chỉ khi bạn đồng ý)',
                    'Sự kiện truy cập trang qua Google Tag Manager',
                    'Đo lường cách website được sử dụng để cải thiện trải nghiệm',
                  ],
                ]
          }
        />
        <p>
          {en ? (
            <>
              We <strong className="text-[#F8FAFC]">do not request or store</strong> bank card numbers or credit card information. Payment is
              made by bank transfer.
            </>
          ) : (
            <>
              Chúng tôi <strong className="text-[#F8FAFC]">không yêu cầu và không lưu</strong> số thẻ ngân hàng hay thông tin
              thẻ tín dụng. Thanh toán thực hiện bằng chuyển khoản.
            </>
          )}
        </p>
        <p>
          {v(
            'Khi viết câu lệnh hoặc tải ảnh lên, vui lòng không đưa vào thông tin nhạy cảm như giấy tờ tùy thân, số tài khoản, thông tin sức khỏe hay dữ liệu riêng tư của người khác mà bạn không có quyền sử dụng.',
            'When writing prompts or uploading images, please do not include sensitive information such as identity documents, account numbers, health information or private data of others that you have no right to use.'
          )}
        </p>
      </LegalSection>

      <LegalSection id="muc-dich" title={v('3. Mục đích và cơ sở xử lý', '3. Purposes and legal bases')}>
        <LegalList
          items={
            en
              ? [
                  <>
                    <strong className="text-[#F8FAFC]">Performance of contract:</strong> creating your account, processing video jobs, adding
                    and deducting credits, delivering results to you.
                  </>,
                  <>
                    <strong className="text-[#F8FAFC]">Legal obligation:</strong> keeping accounting and tax records as required by Vietnamese law.
                  </>,
                  <>
                    <strong className="text-[#F8FAFC]">Legitimate interests:</strong> protecting accounts, preventing payment fraud, preventing
                    system abuse, improving service quality.
                  </>,
                  <>
                    <strong className="text-[#F8FAFC]">Your consent:</strong> analytics cookies and optional personalisation. You may withdraw
                    your consent at any time.
                  </>,
                ]
              : [
                  <>
                    <strong className="text-[#F8FAFC]">Thực hiện hợp đồng:</strong> tạo tài khoản, xử lý tác vụ video, cộng và trừ credit,
                    gửi kết quả cho bạn.
                  </>,
                  <>
                    <strong className="text-[#F8FAFC]">Nghĩa vụ pháp lý:</strong> lưu chứng từ kế toán và thuế theo quy định của pháp luật Việt Nam.
                  </>,
                  <>
                    <strong className="text-[#F8FAFC]">Lợi ích chính đáng:</strong> bảo vệ tài khoản, ngăn gian lận thanh toán, phòng chống
                    lạm dụng hệ thống, cải thiện chất lượng dịch vụ.
                  </>,
                  <>
                    <strong className="text-[#F8FAFC]">Sự đồng ý của bạn:</strong> cookie phân tích và các tùy chọn cá nhân hóa không bắt buộc.
                    Bạn có thể rút lại sự đồng ý bất cứ lúc nào.
                  </>,
                ]
          }
        />
        <OwnerNote>
          {v(
            'căn cứ xử lý dữ liệu cụ thể theo Nghị định 13/2023/NĐ-CP và cam kết bảo vệ dữ liệu cá nhân của công ty.',
            'the specific processing bases under Decree 13/2023/NĐ-CP and the company’s personal data protection commitments.'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="luu-tru" title={v('4. Lưu trữ và thời hạn', '4. Storage and retention')}>
        <p>
          {en ? (
            <>
              <strong className="text-[#F8FAFC]">Profiles and jobs</strong> are stored on Supabase’s database and authentication platform,
              protected by Row Level Security. Each person can read only their own data.
            </>
          ) : (
            <>
              <strong className="text-[#F8FAFC]">Hồ sơ và tác vụ</strong> được lưu trên nền tảng cơ sở dữ liệu và xác thực của Supabase,
              được bảo vệ bằng kiểm soát truy cập theo dòng dữ liệu (Row Level Security). Mỗi người chỉ đọc được dữ liệu của chính mình.
            </>
          )}
        </p>
        <p>
          {en ? (
            <>
              <strong className="text-[#F8FAFC]">Rendered videos and reference images</strong> are stored on a separate storage server with
              strict access control. Video download links are signed links that expire after <strong className="text-[#F8FAFC]">10 minutes</strong>.
              Reference images are kept in a private store, not public.
            </>
          ) : (
            <>
              <strong className="text-[#F8FAFC]">Video kết xuất và ảnh tham chiếu</strong> được lưu trên máy chủ lưu trữ riêng biệt
              với kiểm soát quyền truy cập nghiêm ngặt. Đường dẫn tải video là liên kết có chữ ký xác thực, hết hạn sau{' '}
              <strong className="text-[#F8FAFC]">10 phút</strong>. Ảnh tham chiếu nằm trong kho riêng tư, không công khai.
            </>
          )}
        </p>
        <p>{v('Thời hạn lưu trữ:', 'Retention periods:')}</p>
        <LegalTable
          headers={en ? ['Data type', 'Retention period'] : ['Loại dữ liệu', 'Thời hạn lưu']}
          rows={
            en
              ? [
                  [
                    'Accounts and profiles',
                    'Until you request account deletion, except data that must be kept under law',
                  ],
                  [
                    'Orders and transactions',
                    <>According to the accounting record retention period. <OwnerNote>number of years to keep them.</OwnerNote></>,
                  ],
                  [
                    'Rendered videos',
                    <>While your account exists and under the system’s storage policy. <OwnerNote>number of days before videos are deleted automatically.</OwnerNote></>,
                  ],
                  [
                    'Reference images',
                    <>Linked to the corresponding job. <OwnerNote>retention period before uploaded images are deleted.</OwnerNote></>,
                  ],
                  [
                    'Technical logs',
                    <>Kept only as long as needed for security and troubleshooting. <OwnerNote>number of days.</OwnerNote></>,
                  ],
                ]
              : [
                  ['Tài khoản và hồ sơ', 'Đến khi bạn yêu cầu xóa tài khoản, trừ dữ liệu phải giữ theo quy định pháp luật'],
                  ['Đơn hàng và giao dịch', <>Theo thời hạn lưu chứng từ kế toán. <OwnerNote>số năm lưu trữ.</OwnerNote></>],
                  [
                    'Video kết xuất',
                    <>Trong thời gian bạn còn tài khoản và theo chính sách lưu trữ của hệ thống. <OwnerNote>số ngày lưu video trước khi xóa tự động.</OwnerNote></>,
                  ],
                  ['Ảnh tham chiếu', <>Gắn với tác vụ tương ứng. <OwnerNote>thời hạn xóa ảnh tải lên.</OwnerNote></>],
                  [
                    'Nhật ký kỹ thuật',
                    <>Chỉ giữ trong thời gian cần thiết cho bảo mật và khắc phục sự cố. <OwnerNote>số ngày.</OwnerNote></>,
                  ],
                ]
          }
        />
      </LegalSection>

      <LegalSection id="chia-se" title={v('5. Chia sẻ với bên thứ ba', '5. Sharing with third parties')}>
        <p>
          {en ? (
            <>
              {BRAND.name} <strong className="text-[#F8FAFC]">does not sell or rent</strong> personal data. We only transfer the minimum data
              to the technical partners needed to complete the service:
            </>
          ) : (
            <>
              {BRAND.name} <strong className="text-[#F8FAFC]">không bán và không cho thuê</strong> dữ liệu cá nhân. Chúng tôi chỉ
              chuyển dữ liệu tối thiểu cho các đối tác kỹ thuật cần thiết để hoàn tất dịch vụ:
            </>
          )}
        </p>
        <LegalTable
          headers={en ? ['Partner', 'Purpose', 'Data transferred'] : ['Đối tác', 'Mục đích', 'Dữ liệu được chuyển']}
          rows={
            en
              ? [
                  ['SePay', 'Verifying bank transfer transactions', 'Transaction code, amount, transfer note'],
                  ['Supabase', 'Sign-in and database', 'Email, profile, job history'],
                  ['GPU clusters and AI model providers', 'Rendering videos', 'Prompts, reference images, video parameters'],
                  ['Transactional email service', 'Sending sign-in and account notification emails', 'Recipient email, notification content'],
                  ['Google (Tag Manager, Analytics)', 'Measuring website use, only with your consent', 'Anonymised page-view events'],
                ]
              : [
                  ['SePay', 'Xác thực giao dịch chuyển khoản ngân hàng', 'Mã giao dịch, số tiền, nội dung chuyển khoản'],
                  ['Supabase', 'Đăng nhập và cơ sở dữ liệu', 'Email, hồ sơ, lịch sử tác vụ'],
                  ['Cụm GPU và nhà cung cấp mô hình AI', 'Kết xuất video', 'Câu lệnh, ảnh tham chiếu, thông số video'],
                  ['Dịch vụ gửi email giao dịch', 'Gửi email xác thực và thông báo tài khoản', 'Email nhận, nội dung thông báo'],
                  ['Google (Tag Manager, Analytics)', 'Đo lường sử dụng website, chỉ khi bạn đồng ý', 'Sự kiện truy cập đã ẩn danh'],
                ]
          }
        />
        <p>
          {v(
            'Các đối tác chỉ được xử lý dữ liệu theo hướng dẫn của chúng tôi và không được dùng cho mục đích khác.',
            'Partners may only process data on our instructions and may not use it for any other purpose.'
          )}
        </p>
        <OwnerNote>
          {v(
            'thông tin đơn vị lưu trữ dữ liệu tại Việt Nam nếu có yêu cầu lưu trữ nội địa; danh sách đối tác xử lý dữ liệu cập nhật.',
            'details of a domestic data storage provider in Vietnam if local storage is required; an up-to-date list of data processors.'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="cookie" title={v('6. Cookie và phân tích', '6. Cookies and analytics')}>
        <LegalTable
          headers={en ? ['Cookie or storage', 'Type', 'Required?', 'Purpose'] : ['Cookie hoặc lưu trữ', 'Loại', 'Bắt buộc?', 'Mục đích']}
          rows={
            en
              ? [
                  ['Supabase sign-in session', 'Cookie', 'Yes', 'Keeps you securely signed in between visits'],
                  ['sn_cookie_consent', 'Browser storage', 'Yes', 'Remembers your cookie choice'],
                  ['Google Tag Manager and Analytics', 'Analytics cookies', 'No', 'Enabled only when you accept on the cookie banner'],
                ]
              : [
                  ['Phiên đăng nhập Supabase', 'Cookie', 'Có', 'Giữ bạn đăng nhập an toàn giữa các lần truy cập'],
                  ['sn_cookie_consent', 'Bộ nhớ trình duyệt', 'Có', 'Ghi nhớ lựa chọn cookie của bạn'],
                  ['Google Tag Manager và Analytics', 'Cookie phân tích', 'Không', 'Chỉ được bật khi bạn chấp nhận trên banner cookie'],
                ]
          }
        />
        <p>
          {en ? (
            <>
              We use Google Consent Mode v2. If you decline, analytics cookies are not enabled. Advertising cookies are always off, so we do
              not use your data to personalise advertising. You can change your choice at any time in{' '}
              <Link href="/settings" className="text-[#FF9F1C] hover:underline">Settings</Link>, under the analytics cookie choice section.
            </>
          ) : (
            <>
              Chúng tôi dùng Google Consent Mode v2. Nếu bạn từ chối, cookie phân tích không được bật. Cookie quảng cáo
              luôn ở trạng thái tắt, nên chúng tôi không dùng dữ liệu của bạn để cá nhân hóa quảng cáo. Bạn có thể đổi lựa chọn bất cứ lúc nào
              trong mục <Link href="/settings" className="text-[#FF9F1C] hover:underline">Cài đặt</Link>, phần Lựa chọn cookie phân tích.
            </>
          )}
        </p>
      </LegalSection>

      <LegalSection id="quyen" title={v('7. Quyền của bạn', '7. Your rights')}>
        <p>{v('Bạn có quyền:', 'You have the right to:')}</p>
        <LegalList
          items={
            en
              ? [
                  <><strong className="text-[#F8FAFC]">Access:</strong> view your profile, balance and job history directly on the Profile page.</>,
                  <><strong className="text-[#F8FAFC]">Rectify:</strong> change your display name, bio, creative field and avatar colour on the Profile page; change video defaults in Settings.</>,
                  <><strong className="text-[#F8FAFC]">Delete:</strong> request deletion of your account and personal data, except data we are legally required to keep.</>,
                  <><strong className="text-[#F8FAFC]">Withdraw consent:</strong> reset your cookie choice in Settings at any time.</>,
                  <><strong className="text-[#F8FAFC]">Object or restrict</strong> certain processing, and <strong className="text-[#F8FAFC]">complain</strong> to the competent authority.</>,
                ]
              : [
                  <><strong className="text-[#F8FAFC]">Truy cập:</strong> xem hồ sơ, số dư, lịch sử tác vụ ngay trong trang Hồ sơ.</>,
                  <><strong className="text-[#F8FAFC]">Chỉnh sửa:</strong> đổi tên hiển thị, giới thiệu, lĩnh vực và màu avatar trong trang Hồ sơ; đổi mặc định video trong Cài đặt.</>,
                  <><strong className="text-[#F8FAFC]">Xóa:</strong> yêu cầu xóa tài khoản và dữ liệu cá nhân, trừ dữ liệu chúng tôi buộc phải giữ theo pháp luật.</>,
                  <><strong className="text-[#F8FAFC]">Rút lại đồng ý:</strong> đặt lại lựa chọn cookie trong Cài đặt bất cứ lúc nào.</>,
                  <><strong className="text-[#F8FAFC]">Phản đối hoặc hạn chế</strong> một số cách xử lý dữ liệu, và <strong className="text-[#F8FAFC]">khiếu nại</strong> với cơ quan có thẩm quyền.</>,
                ]
          }
        />
        <p>
          {en ? (
            <>
              To exercise these rights, click <strong className="text-[#F8FAFC]">Send request</strong> in Settings, or email{' '}
              <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a> from the same email
              address you sign in with. We verify the sender’s rights before processing, to avoid disclosing data to someone else.
            </>
          ) : (
            <>
              Để thực hiện quyền, bấm <strong className="text-[#F8FAFC]">Gửi yêu cầu</strong> trong mục Cài đặt, hoặc gửi email tới{' '}
              <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a>{' '}
              từ đúng địa chỉ email đăng nhập. Chúng tôi xác minh quyền của người gửi trước khi xử lý để tránh lộ dữ liệu cho người khác.
            </>
          )}
        </p>
        <OwnerNote>
          {v(
            'thời gian phản hồi yêu cầu và thời gian hoàn tất việc xóa dữ liệu sau khi tài khoản bị xóa.',
            'response time for requests, and the time needed to complete data deletion after an account is deleted.'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="bao-mat" title={v('8. Bảo mật kỹ thuật', '8. Technical security')}>
        <p>
          {en ? (
            <>
              We apply several layers of protection: the website works only over HTTPS, uses HSTS, prevents the page from being embedded in
              other websites, limits the rate of sensitive actions, and keeps the database’s administrative key only on the server. Details are
              on the{' '}
              <Link href="/security" className="text-[#FF9F1C] hover:underline">Security page</Link>.
            </>
          ) : (
            <>
              Chúng tôi áp dụng nhiều lớp bảo vệ: website chỉ hoạt động qua HTTPS, bật HSTS, chống nhúng trang vào website khác,
              giới hạn tần suất thao tác nhạy cảm và khóa dịch vụ của cơ sở dữ liệu chỉ tồn tại trên máy chủ. Chi tiết xem tại{' '}
              <Link href="/security" className="text-[#FF9F1C] hover:underline">trang Bảo mật</Link>.
            </>
          )}
        </p>
        <p>
          {en ? (
            <>
              No system is absolutely secure. If we detect an incident that may affect your data, we will notify you and guide you through the
              steps to take. Vulnerabilities can be reported via the address published at{' '}
              <code className="text-[#CBD5E1]">/.well-known/security.txt</code>.
            </>
          ) : (
            <>
              Không có hệ thống nào an toàn tuyệt đối. Nếu phát hiện sự cố có thể ảnh hưởng đến dữ liệu của bạn, chúng tôi sẽ thông báo
              và hướng dẫn bạn các bước cần làm. Lỗ hổng có thể báo cáo qua địa chỉ công bố tại <code className="text-[#CBD5E1]">/.well-known/security.txt</code>.
            </>
          )}
        </p>
      </LegalSection>

      <LegalSection id="tre-em" title={v('9. Người dùng dưới 18 tuổi', '9. Users under 18')}>
        <p>
          {v(
            'Dịch vụ dành cho người từ đủ 18 tuổi, hoặc người dưới 18 tuổi đã có sự đồng ý của cha mẹ hoặc người giám hộ. Nếu chúng tôi phát hiện tài khoản được tạo mà không đủ điều kiện, chúng tôi có thể khóa tài khoản và xóa dữ liệu liên quan.',
            'The service is intended for people aged 18 or older, or for people under 18 who have the consent of a parent or guardian. If we find that an account was created without meeting these conditions, we may suspend the account and delete related data.'
          )}
        </p>
      </LegalSection>

      <LegalSection id="thay-doi" title={v('10. Thay đổi và liên hệ', '10. Changes and contact')}>
        <p>
          {v(
            'Khi chính sách thay đổi, chúng tôi cập nhật ngày ở đầu trang và thông báo trên website với những thay đổi quan trọng. Tiếp tục sử dụng dịch vụ sau khi thay đổi có hiệu lực đồng nghĩa với việc bạn chấp nhận nội dung mới.',
            'When the policy changes, we update the date at the top of the page and notify you on the website of important changes. Continuing to use the service after changes take effect means you accept the new content.'
          )}
        </p>
        <LegalList
          items={
            en
              ? [
                  <>Email: <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a></>,
                  <>Hotline: {BRAND.hotline} (8:00 – 20:00)</>,
                  <>Address: {BRAND.address}</>,
                ]
              : [
                  <>Email: <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a></>,
                  <>Hotline: {BRAND.hotline} (8:00 – 20:00)</>,
                  <>Địa chỉ: {BRAND.address}</>,
                ]
          }
        />
      </LegalSection>
    </LegalLayout>
  );
}
