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
    title: en ? `Terms of Service - ${BRAND.name}` : `Điều khoản Dịch vụ - ${BRAND.name}`,
    description: en
      ? `Terms of use for ${BRAND.name}’s AI video service: accounts, credits, acceptable use, content ownership and liability.`
      : 'Điều khoản sử dụng dịch vụ tạo video AI SONNESTRA: tài khoản, credit, quy tắc sử dụng, quyền sở hữu nội dung và trách nhiệm.',
  }, '/terms', en);
}

export default async function TermsPage() {
  const en = (await getLocale()) === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);

  const TOC: LegalTocItem[] = [
    { id: 'chap-nhan', title: v('1. Chấp nhận điều khoản', '1. Acceptance of terms') },
    { id: 'tai-khoan', title: v('2. Tài khoản', '2. Accounts') },
    { id: 'credit', title: v('3. Credit và thanh toán', '3. Credits and payment') },
    { id: 'quy-tac', title: v('4. Quy tắc sử dụng', '4. Acceptable use') },
    { id: 'noi-dung', title: v('5. Nội dung và quyền sở hữu', '5. Content and ownership') },
    { id: 'kha-dung', title: v('6. Tính khả dụng và thay đổi dịch vụ', '6. Availability and service changes') },
    { id: 'cham-dut', title: v('7. Tạm khóa và chấm dứt', '7. Suspension and termination') },
    { id: 'trach-nhiem', title: v('8. Giới hạn trách nhiệm', '8. Limitation of liability') },
    { id: 'phap-luat', title: v('9. Luật áp dụng và tranh chấp', '9. Governing law and disputes') },
    { id: 'cap-nhat', title: v('10. Cập nhật điều khoản', '10. Updates to these terms') },
  ];

  return (
    <LegalLayout
        path="/terms"
        origin={siteOrigin()}
      badge={v('Văn bản pháp lý', 'Legal document')}
      title={`${v('Điều khoản Dịch vụ', 'Terms of Service')} (${BRAND.name})`}
      updated={v('Tháng 11 năm 2026', 'November 2026')}
      toc={TOC}
      intro={
        en ? (
          <p>
            These terms govern your access to and use of the {BRAND.name} website and AI video generation service. Please read them
            carefully before buying credits or generating videos. Related policies:{' '}
            <Link href="/privacy" className="text-[#FF9F1C] hover:underline">Privacy</Link>,{' '}
            <Link href="/refund" className="text-[#FF9F1C] hover:underline">Refunds</Link>,{' '}
            <Link href="/content-policy" className="text-[#FF9F1C] hover:underline">AI Content Standards</Link>.
          </p>
        ) : (
          <p>
            Các điều khoản này điều chỉnh việc bạn truy cập và sử dụng website cùng dịch vụ tạo video bằng AI của {BRAND.name}.
            Đọc kỹ trước khi mua credit hoặc tạo video. Chính sách liên quan:{' '}
            <Link href="/privacy" className="text-[#FF9F1C] hover:underline">Bảo mật</Link>,{' '}
            <Link href="/refund" className="text-[#FF9F1C] hover:underline">Hoàn tiền</Link>,{' '}
            <Link href="/content-policy" className="text-[#FF9F1C] hover:underline">Tiêu chuẩn nội dung AI</Link>.
          </p>
        )
      }
    >
      <LegalSection id="chap-nhan" title={v('1. Chấp nhận điều khoản', '1. Acceptance of terms')}>
        <p>
          {en
            ? `By accessing or using ${BRAND.name}’s services, you confirm that you have read, understood and agreed to be bound by these terms. If you do not agree, please stop using the service.`
            : `Bằng việc truy cập hoặc sử dụng dịch vụ của ${BRAND.name}, bạn xác nhận đã đọc, hiểu và đồng ý bị ràng buộc bởi các điều khoản này. Nếu không đồng ý, vui lòng ngừng sử dụng dịch vụ.`}
        </p>
        <p>{v('Để sử dụng dịch vụ, bạn cần:', 'To use the service, you must:')}</p>
        <LegalList
          items={
            en
              ? [
                  'Be 18 or older, or have the consent of a parent or guardian, and have full legal capacity.',
                  'Provide an accurate email address and be responsible for all activity under your account.',
                  'Not use the service on behalf of another person without their consent.',
                ]
              : [
                  'Đủ 18 tuổi, hoặc được cha mẹ hoặc người giám hộ đồng ý, và có năng lực hành vi dân sự đầy đủ.',
                  'Cung cấp địa chỉ email chính xác và chịu trách nhiệm về mọi hoạt động diễn ra dưới tài khoản của mình.',
                  'Không sử dụng dịch vụ thay cho người khác khi chưa có sự đồng ý của họ.',
                ]
          }
        />
        <OwnerNote>
          {v(
            'số giấy chứng nhận đăng ký kinh doanh, cơ quan cấp và ngày cấp.',
            'business registration certificate number, issuing authority and issue date.'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="tai-khoan" title={v('2. Tài khoản', '2. Accounts')}>
        <p>
          {en
            ? 'You sign in with a link sent to your email or with a Google account through our authentication system. We do not store your password because the service does not require one.'
            : 'Bạn đăng nhập bằng liên kết gửi qua email hoặc bằng tài khoản Google thông qua hệ thống xác thực của chúng tôi. Chúng tôi không lưu mật khẩu của bạn vì dịch vụ không yêu cầu mật khẩu.'}
        </p>
        <LegalList
          items={
            en
              ? [
                  'You are responsible for protecting the email inbox you sign in with. Anyone with access to that email can sign in to your account.',
                  'Each person should use one account. Do not share accounts or resell access.',
                  'If you suspect unauthorised access, sign out of all devices in Settings and contact us immediately.',
                ]
              : [
                  'Bạn chịu trách nhiệm bảo vệ hộp thư email đăng nhập. Ai có quyền truy cập email đó có thể đăng nhập vào tài khoản của bạn.',
                  'Mỗi người nên dùng một tài khoản. Không chia sẻ tài khoản hoặc bán lại quyền truy cập.',
                  'Nếu nghi ngờ tài khoản bị truy cập trái phép, hãy đăng xuất khỏi mọi thiết bị trong mục Cài đặt và liên hệ với chúng tôi ngay.',
                ]
          }
        />
      </LegalSection>

      <LegalSection id="credit" title={v('3. Credit và thanh toán', '3. Credits and payment')}>
        <p>
          {en ? (
            <>
              <strong className="text-[#F8FAFC]">Credits</strong> are the internal unit of payment for rendering videos on the system.
              Credits are bought by bank transfer using the QR code or details provided on the payment page. The system reconciles
              automatically through SePay and adds credits once the transaction is confirmed.
            </>
          ) : (
            <>
              <strong className="text-[#F8FAFC]">Credit</strong> là đơn vị thanh toán nội bộ để kết xuất video trên hệ thống. Credit được mua
              bằng chuyển khoản ngân hàng theo mã QR hoặc thông tin được cung cấp tại trang thanh toán. Hệ thống tự động đối soát qua SePay và
              cộng credit sau khi giao dịch được xác nhận.
            </>
          )}
        </p>
        <LegalTable
          headers={en ? ['Item', 'Rule'] : ['Nội dung', 'Quy định']}
          rows={
            en
              ? [
                  ['Credit deduction', 'Each job deducts an amount of credits based on the engine, duration and resolution. The credit cost of each job is shown on the Products and Create video pages.'],
                  ['Expiry', 'Credits do not expire, unless the account is terminated for policy violations.'],
                  ['Failed jobs', 'Credits for jobs that fail due to a technical error or timeout are refunded 100% to your balance. See the Refunds page for details.'],
                  ['Prices and plans', 'Prices may change. Changes do not affect credits you have already purchased.'],
                ]
              : [
                  ['Mức trừ credit', 'Mỗi tác vụ trừ một lượng credit tương ứng với loại động cơ, thời lượng và độ phân giải. Mức credit của từng tác vụ được thể hiện trên trang Sản phẩm và trang Tạo video.'],
                  ['Hạn sử dụng', 'Credit không có hạn sử dụng, trừ khi tài khoản bị chấm dứt do vi phạm chính sách.'],
                  ['Tác vụ thất bại', 'Credit của tác vụ lỗi kỹ thuật hoặc quá thời gian chờ được hoàn 100% về số dư. Chi tiết tại trang Hoàn tiền.'],
                  ['Giá và gói', 'Bảng giá có thể thay đổi. Thay đổi không ảnh hưởng đến credit bạn đã mua.'],
                ]
          }
        />
        <OwnerNote>
          {v(
            'quy định chuyển nhượng credit giữa các tài khoản (nếu có), chính sách xử lý tài khoản không hoạt động trong thời gian dài.',
            'rules on transferring credits between accounts (if any), and the policy for handling long-inactive accounts.'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="quy-tac" title={v('4. Quy tắc sử dụng', '4. Acceptable use')}>
        <p>{v('Khi sử dụng dịch vụ, bạn không được:', 'When using the service, you must not:')}</p>
        <LegalList
          items={
            en
              ? [
                  'Create content that violates Vietnamese law or falls within the prohibited categories of the AI Content Standards.',
                  'Create deepfake videos of a real person’s image or voice without their consent.',
                  'Upload images, audio or trademarks that you do not have the right to use.',
                  'Intentionally scan for or exploit vulnerabilities, bypass rate limits or interfere with the system’s infrastructure.',
                  'Use automated tools to create accounts in bulk, commit payment fraud or harvest data about other users.',
                  'Resell, transfer or share access to the service beyond what is permitted.',
                ]
              : [
                  'Tạo nội dung vi phạm pháp luật Việt Nam hoặc thuộc nhóm bị cấm trong Tiêu chuẩn nội dung AI.',
                  'Tạo video giả mạo (deepfake) hình ảnh hoặc giọng nói của người thật khi chưa có sự đồng ý của họ.',
                  'Tải lên hình ảnh, âm thanh hoặc nhãn hiệu mà bạn không có quyền sử dụng.',
                  'Cố ý dò quét, khai thác lỗ hổng, vượt qua giới hạn tần suất hoặc can thiệp vào hạ tầng của hệ thống.',
                  'Sử dụng công cụ tự động để tạo tài khoản hàng loạt, gian lận thanh toán hoặc thu thập dữ liệu của người dùng khác.',
                  'Bán lại, chuyển nhượng hoặc chia sẻ kết quả truy cập dịch vụ ngoài phạm vi cho phép.',
                ]
          }
        />
      </LegalSection>

      <LegalSection id="noi-dung" title={v('5. Nội dung và quyền sở hữu', '5. Content and ownership')}>
        <p>
          {en ? (
            <>
              <strong className="text-[#F8FAFC]">Your content.</strong> You keep the rights to the prompts and images you upload, and you
              warrant that you have the right to use them. You allow us to process this content to the extent necessary to perform the job
              and operate the service.
            </>
          ) : (
            <>
              <strong className="text-[#F8FAFC]">Nội dung của bạn.</strong> Bạn giữ quyền đối với câu lệnh và hình ảnh bạn tải lên, và bảo đảm bạn có quyền
              sử dụng chúng. Bạn cho phép chúng tôi xử lý nội dung này trong phạm vi cần thiết để thực hiện tác vụ và vận hành dịch vụ.
            </>
          )}
        </p>
        <p>
          {en ? (
            <>
              <strong className="text-[#F8FAFC]">Rendered videos.</strong> Customers may use successfully rendered videos from their account
              for commercial purposes, consistent with the terms of the underlying AI model provider and Vietnamese law.
            </>
          ) : (
            <>
              <strong className="text-[#F8FAFC]">Video kết xuất.</strong> Khách hàng được sử dụng video kết xuất thành công từ tài khoản của mình cho mục đích
              thương mại, phù hợp với điều khoản của nhà cung cấp mô hình AI nền tảng và pháp luật Việt Nam.
            </>
          )}
        </p>
        <p>
          {en ? (
            <>
              <strong className="text-[#F8FAFC]">Platform.</strong> {BRAND.name} retains rights to the brand, interface, source code and
              technologies of the system.
            </>
          ) : (
            <>
              <strong className="text-[#F8FAFC]">Nền tảng.</strong> {BRAND.name} giữ quyền đối với thương hiệu, giao diện, mã nguồn và các công nghệ của hệ thống.
            </>
          )}
        </p>
        <OwnerNote>
          {v(
            'điều khoản phân định trách nhiệm bản quyền khi khách hàng tải lên hình ảnh có nhãn hiệu của bên thứ ba mà không được ủy quyền.',
            'terms allocating copyright responsibility when a customer uploads images bearing third-party trademarks without authorisation.'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="kha-dung" title={v('6. Tính khả dụng và thay đổi dịch vụ', '6. Availability and service changes')}>
        <p>
          {en
            ? 'The service is provided as-is, as described on the website. Waiting times may vary depending on the volume in the GPU queue. We may pause the service for maintenance, update video generation engines or adjust features; where a change significantly affects you, we will announce it on the website in advance.'
            : 'Dịch vụ được cung cấp theo nguyên trạng (as-is) như đã mô tả trên website. Thời gian chờ có thể thay đổi tùy lượng tác vụ trong hàng đợi GPU. Chúng tôi có thể tạm dừng để bảo trì, cập nhật động cơ tạo video hoặc điều chỉnh tính năng; khi thay đổi ảnh hưởng đáng kể, chúng tôi sẽ thông báo trước trên website.'}
        </p>
        <p>
          {en
            ? 'Generated videos may not fully match your idea. Results depend on the AI model and the prompt. We do not guarantee that results will suit a particular advertising campaign or taste.'
            : 'Video được tạo ra có thể không hoàn toàn khớp với ý tưởng của bạn. Chất lượng kết quả phụ thuộc vào mô hình AI và câu lệnh. Chúng tôi không đảm bảo kết quả phù hợp với một chiến dịch quảng cáo hay thị hiếu cụ thể.'}
        </p>
      </LegalSection>

      <LegalSection id="cham-dut" title={v('7. Tạm khóa và chấm dứt', '7. Suspension and termination')}>
        <p>
          {en
            ? 'You may stop using the service and request deletion of your account at any time. We may suspend or terminate an account if you violate these terms or the AI Content Standards, or show signs of fraud or unauthorised use.'
            : 'Bạn có thể ngừng sử dụng dịch vụ và yêu cầu xóa tài khoản bất cứ lúc nào. Chúng tôi có thể tạm khóa hoặc chấm dứt tài khoản nếu bạn vi phạm Điều khoản này hoặc Tiêu chuẩn nội dung AI, hoặc có dấu hiệu gian lận, sử dụng trái phép.'}
        </p>
        <p>
          {en ? (
            <>
              When an account is terminated for violation, unused credits are not refunded. In other cases, the handling of remaining credits
              follows the <Link href="/refund" className="text-[#FF9F1C] hover:underline">Refund policy</Link>.
            </>
          ) : (
            <>
              Khi tài khoản bị chấm dứt do vi phạm, credit chưa sử dụng không được hoàn lại. Trường hợp khác, việc xử lý credit còn lại
              thực hiện theo <Link href="/refund" className="text-[#FF9F1C] hover:underline">Chính sách hoàn tiền</Link>.
            </>
          )}
        </p>
        <OwnerNote>
          {v(
            'cấp độ cảnh cáo và quy trình thông báo trước khi khóa tài khoản.',
            'warning levels and the notice procedure before an account is suspended.'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="trach-nhiem" title={v('8. Giới hạn trách nhiệm', '8. Limitation of liability')}>
        <p>
          {en
            ? `To the extent permitted by law, ${BRAND.name} is not liable for indirect damages, lost profits, data loss caused by your error, or business results not achieved from videos generated by the service.`
            : `Trong phạm vi pháp luật cho phép, ${BRAND.name} không chịu trách nhiệm đối với thiệt hại gián tiếp, mất lợi nhuận, mất dữ liệu do lỗi của bạn, hoặc kết quả kinh doanh không đạt được khi sử dụng video do dịch vụ tạo ra.`}
        </p>
        <p>
          {en
            ? `${BRAND.name}’s total liability to you is limited as set out below, to the extent permitted by law.`
            : `Tổng mức trách nhiệm của ${BRAND.name} đối với bạn được giới hạn theo quy định dưới đây, trong phạm vi pháp luật cho phép.`}
        </p>
        <OwnerNote>
          {v(
            'mức bồi thường tối đa cụ thể (ví dụ theo số tiền đã thanh toán) và các trường hợp loại trừ trách nhiệm được phép theo pháp luật hiện hành.',
            'the specific maximum compensation (for example, based on the amount paid) and the liability exclusions permitted under current law.'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="phap-luat" title={v('9. Luật áp dụng và tranh chấp', '9. Governing law and disputes')}>
        <p>
          {en
            ? `These terms are governed by the laws of Vietnam. Disputes are first resolved through good-faith negotiation. If no agreement is reached within a reasonable time, the dispute is submitted to the competent court where ${BRAND.companyName} has its registered office.`
            : `Điều khoản này được điều chỉnh bởi pháp luật Việt Nam. Mọi tranh chấp trước hết được giải quyết bằng thương lượng thiện chí. Nếu không đạt được thỏa thuận trong thời gian hợp lý, tranh chấp được đưa ra Tòa án có thẩm quyền tại nơi đặt trụ sở của ${BRAND.companyName}.`}
        </p>
        <OwnerNote>
          {v(
            'xác nhận cơ chế giải quyết tranh chấp và nơi có thẩm quyền.',
            'confirmation of the dispute resolution mechanism and the competent authority.'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="cap-nhat" title={v('10. Cập nhật điều khoản', '10. Updates to these terms')}>
        <p>
          {en
            ? 'We may update these terms. The new version is posted on the website with its date of update. For material changes, we notify you before they take effect. Continuing to use the service after that point means you accept them.'
            : 'Chúng tôi có thể cập nhật Điều khoản này. Bản mới được đăng trên website kèm ngày cập nhật. Với thay đổi quan trọng, chúng tôi thông báo trước khi có hiệu lực. Tiếp tục sử dụng dịch vụ sau thời điểm đó đồng nghĩa với việc bạn chấp nhận.'}
        </p>
        <p>
          {en ? (
            <>
              Contact: <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a>, hotline{' '}
              {BRAND.hotline}, {BRAND.address}.
            </>
          ) : (
            <>
              Liên hệ: <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a>,
              hotline {BRAND.hotline}, {BRAND.address}.
            </>
          )}
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
