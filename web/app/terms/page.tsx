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
  return pageSeo('terms', await getLocale());
}

export default async function TermsPage() {
  const locale = await getLocale();
  const v = (vi: string, e: string, z?: string) => pick(locale, { en: e, vi: vi, zh: z ?? e });

  const TOC: LegalTocItem[] = [
    { id: 'chap-nhan', title: v('1. Chấp nhận điều khoản', '1. Acceptance of terms', '1. 接受条款') },
    { id: 'tai-khoan', title: v('2. Tài khoản', '2. Accounts', '2. 账户') },
    { id: 'credit', title: v('3. Credit và thanh toán', '3. Credits and payment', '3. Credit 与付款') },
    { id: 'quy-tac', title: v('4. Quy tắc sử dụng', '4. Acceptable use', '4. 使用规则') },
    { id: 'noi-dung', title: v('5. Nội dung và quyền sở hữu', '5. Content and ownership', '5. 内容与所有权') },
    { id: 'kha-dung', title: v('6. Tính khả dụng và thay đổi dịch vụ', '6. Availability and service changes', '6. 服务可用性与变更') },
    { id: 'cham-dut', title: v('7. Tạm khóa và chấm dứt', '7. Suspension and termination', '7. 暂停与终止') },
    { id: 'trach-nhiem', title: v('8. Giới hạn trách nhiệm', '8. Limitation of liability', '8. 责任限制') },
    { id: 'phap-luat', title: v('9. Luật áp dụng và tranh chấp', '9. Governing law and disputes', '9. 适用法律与争议解决') },
    { id: 'cap-nhat', title: v('10. Cập nhật điều khoản', '10. Updates to these terms', '10. 条款更新') },
  ];

  return (
    <LegalLayout
      path="/terms"
      origin={siteOrigin()}
      badge={v('Văn bản pháp lý', 'Legal document', '法律文件')}
      title={`${v('Điều khoản Dịch vụ', 'Terms of Service', '服务条款')} (${BRAND.name})`}
      updated={v('Tháng 11 năm 2026', 'November 2026', '2026 年 11 月')}
      toc={TOC}
      intro={pick(locale, {
        en: (
          <p>
            These terms govern your access to and use of the {BRAND.name} website and AI video generation service. Please read them
            carefully before buying credits or generating videos. Related policies:{' '}
            <Link href="/privacy" className="text-[#FF9F1C] hover:underline">Privacy</Link>,{' '}
            <Link href="/refund" className="text-[#FF9F1C] hover:underline">Refunds</Link>,{' '}
            <Link href="/content-policy" className="text-[#FF9F1C] hover:underline">AI Content Standards</Link>.
          </p>
        ),
        vi: (
          <p>
            Các điều khoản này điều chỉnh việc bạn truy cập và sử dụng website cùng dịch vụ tạo video bằng AI của {BRAND.name}.
            Đọc kỹ trước khi mua credit hoặc tạo video. Chính sách liên quan:{' '}
            <Link href="/privacy" className="text-[#FF9F1C] hover:underline">Bảo mật</Link>,{' '}
            <Link href="/refund" className="text-[#FF9F1C] hover:underline">Hoàn tiền</Link>,{' '}
            <Link href="/content-policy" className="text-[#FF9F1C] hover:underline">Tiêu chuẩn nội dung AI</Link>.
          </p>
        ),
        zh: (
          <p>
            本条款规范你访问和使用 {BRAND.name} 网站及 AI 视频生成服务的行为。购买 credit 或生成视频前请仔细阅读。相关政策：{' '}
            <Link href="/privacy" className="text-[#FF9F1C] hover:underline">隐私</Link>、{' '}
            <Link href="/refund" className="text-[#FF9F1C] hover:underline">退款</Link>、{' '}
            <Link href="/content-policy" className="text-[#FF9F1C] hover:underline">AI 内容标准</Link>。
          </p>
        ),
      })}
    >
      <LegalSection id="chap-nhan" title={v('1. Chấp nhận điều khoản', '1. Acceptance of terms', '1. 接受条款')}>
        <p>
          {pick(locale, {
            en: `By accessing or using ${BRAND.name}’s services, you confirm that you have read, understood and agreed to be bound by these terms. If you do not agree, please stop using the service.`,
            vi: `Bằng việc truy cập hoặc sử dụng dịch vụ của ${BRAND.name}, bạn xác nhận đã đọc, hiểu và đồng ý bị ràng buộc bởi các điều khoản này. Nếu không đồng ý, vui lòng ngừng sử dụng dịch vụ.`,
            zh: `访问或使用 ${BRAND.name} 的服务即表示你确认已阅读、理解并同意受本条款约束。如果你不同意，请停止使用本服务。`,
          })}
        </p>
        <p>{v('Để sử dụng dịch vụ, bạn cần:', 'To use the service, you must:', '使用本服务，你需要：')}</p>
        <LegalList
          items={pick(locale, {
            en: [
              'Be 18 or older, or have the consent of a parent or guardian, and have full legal capacity.',
              'Provide an accurate email address and be responsible for all activity under your account.',
              'Not use the service on behalf of another person without their consent.',
            ],
            vi: [
              'Đủ 18 tuổi, hoặc được cha mẹ hoặc người giám hộ đồng ý, và có năng lực hành vi dân sự đầy đủ.',
              'Cung cấp địa chỉ email chính xác và chịu trách nhiệm về mọi hoạt động diễn ra dưới tài khoản của mình.',
              'Không sử dụng dịch vụ thay cho người khác khi chưa có sự đồng ý của họ.',
            ],
            zh: [
              '年满 18 周岁，或已获得父母或监护人同意，并具有完全的民事行为能力。',
              '提供准确的邮箱地址，并对你账户下发生的所有活动负责。',
              '未经他人同意，不得代其使用本服务。',
            ],
          })}
        />
        <OwnerNote>
          {v(
            'số giấy chứng nhận đăng ký kinh doanh, cơ quan cấp và ngày cấp.',
            'business registration certificate number, issuing authority and issue date.',
            '营业执照编号、发证机关及发证日期。'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="tai-khoan" title={v('2. Tài khoản', '2. Accounts', '2. 账户')}>
        <p>
          {pick(locale, {
            en: 'You sign in with a link sent to your email or with a Google account through our authentication system. We do not store your password because the service does not require one.',
            vi: 'Bạn đăng nhập bằng liên kết gửi qua email hoặc bằng tài khoản Google thông qua hệ thống xác thực của chúng tôi. Chúng tôi không lưu mật khẩu của bạn vì dịch vụ không yêu cầu mật khẩu.',
            zh: '你可以通过发送到邮箱的登录链接，或通过 Google 账户，借助我们的身份验证系统登录。由于本服务不需要密码，我们不保存你的密码。',
          })}
        </p>
        <LegalList
          items={pick(locale, {
            en: [
              'You are responsible for protecting the email inbox you sign in with. Anyone with access to that email can sign in to your account.',
              'Each person should use one account. Do not share accounts or resell access.',
              'If you suspect unauthorised access, sign out of all devices in Settings and contact us immediately.',
            ],
            vi: [
              'Bạn chịu trách nhiệm bảo vệ hộp thư email đăng nhập. Ai có quyền truy cập email đó có thể đăng nhập vào tài khoản của bạn.',
              'Mỗi người nên dùng một tài khoản. Không chia sẻ tài khoản hoặc bán lại quyền truy cập.',
              'Nếu nghi ngờ tài khoản bị truy cập trái phép, hãy đăng xuất khỏi mọi thiết bị trong mục Cài đặt và liên hệ với chúng tôi ngay.',
            ],
            zh: [
              '你应保护好用于登录的邮箱。任何能访问该邮箱的人都可能登录你的账户。',
              '每人应使用一个账户。不得共享账户或转售访问权限。',
              '如怀疑账户被未经授权访问，请在设置中退出所有设备，并立即与我们联系。',
            ],
          })}
        />
      </LegalSection>

      <LegalSection id="credit" title={v('3. Credit và thanh toán', '3. Credits and payment', '3. Credit 与付款')}>
        <p>
          {pick(locale, {
            en: (
              <>
                <strong className="text-[#F8FAFC]">Credits</strong> are the internal unit of payment for rendering videos on the system.
                Credits are bought by bank transfer using the QR code or details provided on the payment page. The system reconciles
                automatically through SePay and adds credits once the transaction is confirmed.
              </>
            ),
            vi: (
              <>
                <strong className="text-[#F8FAFC]">Credit</strong> là đơn vị thanh toán nội bộ để kết xuất video trên hệ thống. Credit được mua
                bằng chuyển khoản ngân hàng theo mã QR hoặc thông tin được cung cấp tại trang thanh toán. Hệ thống tự động đối soát qua SePay và
                cộng credit sau khi giao dịch được xác nhận.
              </>
            ),
            zh: (
              <>
                <strong className="text-[#F8FAFC]">Credit</strong> 是系统内部用于渲染视频的支付单位。Credit 通过银行转账购买，请使用付款页面提供的二维码或信息付款。
                系统通过 SePay 自动对账，交易确认后将 credit 计入账户。
              </>
            ),
          })}
        </p>
        <LegalTable
          headers={pick(locale, {
            en: ['Item', 'Rule'],
            vi: ['Nội dung', 'Quy định'],
            zh: ['项目', '规则'],
          })}
          rows={pick(locale, {
            en: [
              ['Credit deduction', 'Each job deducts an amount of credits based on the engine, duration and resolution. The credit cost of each job is shown on the Products and Create video pages.'],
              ['Expiry', 'Credits do not expire, unless the account is terminated for policy violations.'],
              ['Failed jobs', 'Credits for jobs that fail due to a technical error or timeout are refunded 100% to your balance. See the Refunds page for details.'],
              ['Prices and plans', 'Prices may change. Changes do not affect credits you have already purchased.'],
            ],
            vi: [
              ['Mức trừ credit', 'Mỗi tác vụ trừ một lượng credit tương ứng với loại động cơ, thời lượng và độ phân giải. Mức credit của từng tác vụ được thể hiện trên trang Sản phẩm và trang Tạo video.'],
              ['Hạn sử dụng', 'Credit không có hạn sử dụng, trừ khi tài khoản bị chấm dứt do vi phạm chính sách.'],
              ['Tác vụ thất bại', 'Credit của tác vụ lỗi kỹ thuật hoặc quá thời gian chờ được hoàn 100% về số dư. Chi tiết tại trang Hoàn tiền.'],
              ['Giá và gói', 'Bảng giá có thể thay đổi. Thay đổi không ảnh hưởng đến credit bạn đã mua.'],
            ],
            zh: [
              ['credit 扣除', '每个任务根据引擎、时长和分辨率扣除相应数量的 credit。每个任务的 credit 消耗显示在产品页和创建视频页面。'],
              ['有效期', 'Credit 没有有效期，但因违反政策而终止的账户除外。'],
              ['失败任务', '因技术错误或超时而失败的任务，其 credit 将 100% 退回你的余额。详见退款页面。'],
              ['价格与套餐', '价格可能变动。价格变动不影响你已购买的 credit。'],
            ],
          })}
        />
        <OwnerNote>
          {v(
            'quy định chuyển nhượng credit giữa các tài khoản (nếu có), chính sách xử lý tài khoản không hoạt động trong thời gian dài.',
            'rules on transferring credits between accounts (if any), and the policy for handling long-inactive accounts.',
            'credit 在账户之间转让的规则（如有），以及长期不活跃账户的处理政策。'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="quy-tac" title={v('4. Quy tắc sử dụng', '4. Acceptable use', '4. 使用规则')}>
        <p>{v('Khi sử dụng dịch vụ, bạn không được:', 'When using the service, you must not:', '使用本服务时，你不得：')}</p>
        <LegalList
          items={pick(locale, {
            en: [
              'Create content that violates Vietnamese law or falls within the prohibited categories of the AI Content Standards.',
              'Create deepfake videos of a real person’s image or voice without their consent.',
              'Upload images, audio or trademarks that you do not have the right to use.',
              'Intentionally scan for or exploit vulnerabilities, bypass rate limits or interfere with the system’s infrastructure.',
              'Use automated tools to create accounts in bulk, commit payment fraud or harvest data about other users.',
              'Resell, transfer or share access to the service beyond what is permitted.',
            ],
            vi: [
              'Tạo nội dung vi phạm pháp luật Việt Nam hoặc thuộc nhóm bị cấm trong Tiêu chuẩn nội dung AI.',
              'Tạo video giả mạo (deepfake) hình ảnh hoặc giọng nói của người thật khi chưa có sự đồng ý của họ.',
              'Tải lên hình ảnh, âm thanh hoặc nhãn hiệu mà bạn không có quyền sử dụng.',
              'Cố ý dò quét, khai thác lỗ hổng, vượt qua giới hạn tần suất hoặc can thiệp vào hạ tầng của hệ thống.',
              'Sử dụng công cụ tự động để tạo tài khoản hàng loạt, gian lận thanh toán hoặc thu thập dữ liệu của người dùng khác.',
              'Bán lại, chuyển nhượng hoặc chia sẻ kết quả truy cập dịch vụ ngoài phạm vi cho phép.',
            ],
            zh: [
              '创建违反越南法律或属于 AI 内容标准所禁止类别的内容。',
              '未经真人同意，制作其形象或声音的深度伪造（deepfake）视频。',
              '上传你没有使用权的图片、音频或商标。',
              '故意扫描或利用漏洞、绕过频率限制，或干扰系统基础设施。',
              '使用自动化工具批量注册账户、进行支付欺诈，或收集其他用户的数据。',
              '超出允许范围转售、转让或分享本服务的访问权限。',
            ],
          })}
        />
      </LegalSection>

      <LegalSection id="noi-dung" title={v('5. Nội dung và quyền sở hữu', '5. Content and ownership', '5. 内容与所有权')}>
        <p>
          {pick(locale, {
            en: (
              <>
                <strong className="text-[#F8FAFC]">Your content.</strong> You keep the rights to the prompts and images you upload, and you
                warrant that you have the right to use them. You allow us to process this content to the extent necessary to perform the job
                and operate the service.
              </>
            ),
            vi: (
              <>
                <strong className="text-[#F8FAFC]">Nội dung của bạn.</strong> Bạn giữ quyền đối với câu lệnh và hình ảnh bạn tải lên, và bảo đảm bạn có quyền
                sử dụng chúng. Bạn cho phép chúng tôi xử lý nội dung này trong phạm vi cần thiết để thực hiện tác vụ và vận hành dịch vụ.
              </>
            ),
            zh: (
              <>
                <strong className="text-[#F8FAFC]">你的内容。</strong> 你保留所上传的提示词和图片的权利，并保证你有权使用它们。你允许我们在执行任务和运营服务所必需的范围内处理这些内容。
              </>
            ),
          })}
        </p>
        <p>
          {pick(locale, {
            en: (
              <>
                <strong className="text-[#F8FAFC]">Rendered videos.</strong> Customers may use successfully rendered videos from their account
                for commercial purposes, consistent with the terms of the underlying AI model provider and Vietnamese law.
              </>
            ),
            vi: (
              <>
                <strong className="text-[#F8FAFC]">Video kết xuất.</strong> Khách hàng được sử dụng video kết xuất thành công từ tài khoản của mình cho mục đích
                thương mại, phù hợp với điều khoản của nhà cung cấp mô hình AI nền tảng và pháp luật Việt Nam.
              </>
            ),
            zh: (
              <>
                <strong className="text-[#F8FAFC]">已渲染的视频。</strong> 客户可在符合底层 AI 模型提供方条款及越南法律的前提下，将账户中成功渲染的视频用于商业用途。
              </>
            ),
          })}
        </p>
        <p>
          {pick(locale, {
            en: (
              <>
                <strong className="text-[#F8FAFC]">Platform.</strong> {BRAND.name} retains rights to the brand, interface, source code and
                technologies of the system.
              </>
            ),
            vi: (
              <>
                <strong className="text-[#F8FAFC]">Nền tảng.</strong> {BRAND.name} giữ quyền đối với thương hiệu, giao diện, mã nguồn và các công nghệ của hệ thống.
              </>
            ),
            zh: (
              <>
                <strong className="text-[#F8FAFC]">平台。</strong> {BRAND.name} 保留对系统的品牌、界面、源代码及技术的权利。
              </>
            ),
          })}
        </p>
        <OwnerNote>
          {v(
            'điều khoản phân định trách nhiệm bản quyền khi khách hàng tải lên hình ảnh có nhãn hiệu của bên thứ ba mà không được ủy quyền.',
            'terms allocating copyright responsibility when a customer uploads images bearing third-party trademarks without authorisation.',
            '客户未经授权上传带有第三方商标的图片时，划分版权责任的条款。'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="kha-dung" title={v('6. Tính khả dụng và thay đổi dịch vụ', '6. Availability and service changes', '6. 服务可用性与变更')}>
        <p>
          {pick(locale, {
            en: 'The service is provided as-is, as described on the website. Waiting times may vary depending on the volume in the GPU queue. We may pause the service for maintenance, update video generation engines or adjust features; where a change significantly affects you, we will announce it on the website in advance.',
            vi: 'Dịch vụ được cung cấp theo nguyên trạng (as-is) như đã mô tả trên website. Thời gian chờ có thể thay đổi tùy lượng tác vụ trong hàng đợi GPU. Chúng tôi có thể tạm dừng để bảo trì, cập nhật động cơ tạo video hoặc điều chỉnh tính năng; khi thay đổi ảnh hưởng đáng kể, chúng tôi sẽ thông báo trước trên website.',
            zh: '本服务按网站所述以“现状”（as-is）提供。等待时间可能因 GPU 队列中的任务量而变化。我们可能会暂停服务以进行维护、更新视频生成引擎或调整功能；如变更对你有重大影响，我们会提前在网站上公告。',
          })}
        </p>
        <p>
          {pick(locale, {
            en: 'Generated videos may not fully match your idea. Results depend on the AI model and the prompt. We do not guarantee that results will suit a particular advertising campaign or taste.',
            vi: 'Video được tạo ra có thể không hoàn toàn khớp với ý tưởng của bạn. Chất lượng kết quả phụ thuộc vào mô hình AI và câu lệnh. Chúng tôi không đảm bảo kết quả phù hợp với một chiến dịch quảng cáo hay thị hiếu cụ thể.',
            zh: '生成的视频可能无法完全符合你的构想。结果取决于 AI 模型和提示词。我们不保证结果适合特定的广告活动或个人喜好。',
          })}
        </p>
      </LegalSection>

      <LegalSection id="cham-dut" title={v('7. Tạm khóa và chấm dứt', '7. Suspension and termination', '7. 暂停与终止')}>
        <p>
          {pick(locale, {
            en: 'You may stop using the service and request deletion of your account at any time. We may suspend or terminate an account if you violate these terms or the AI Content Standards, or show signs of fraud or unauthorised use.',
            vi: 'Bạn có thể ngừng sử dụng dịch vụ và yêu cầu xóa tài khoản bất cứ lúc nào. Chúng tôi có thể tạm khóa hoặc chấm dứt tài khoản nếu bạn vi phạm Điều khoản này hoặc Tiêu chuẩn nội dung AI, hoặc có dấu hiệu gian lận, sử dụng trái phép.',
            zh: '你可以随时停止使用本服务，并申请删除账户。如果你违反本条款或 AI 内容标准，或出现欺诈、未经授权使用的迹象，我们可能暂停或终止你的账户。',
          })}
        </p>
        <p>
          {pick(locale, {
            en: (
              <>
                When an account is terminated for violation, unused credits are not refunded. In other cases, the handling of remaining credits
                follows the <Link href="/refund" className="text-[#FF9F1C] hover:underline">Refund policy</Link>.
              </>
            ),
            vi: (
              <>
                Khi tài khoản bị chấm dứt do vi phạm, credit chưa sử dụng không được hoàn lại. Trường hợp khác, việc xử lý credit còn lại
                thực hiện theo <Link href="/refund" className="text-[#FF9F1C] hover:underline">Chính sách hoàn tiền</Link>.
              </>
            ),
            zh: (
              <>
                因违规被终止的账户，未使用的 credit 不予退还。其他情况下，剩余 credit 的处理依照<Link href="/refund" className="text-[#FF9F1C] hover:underline">退款政策</Link>执行。
              </>
            ),
          })}
        </p>
        <OwnerNote>
          {v(
            'cấp độ cảnh cáo và quy trình thông báo trước khi khóa tài khoản.',
            'warning levels and the notice procedure before an account is suspended.',
            '警告等级，以及暂停账户前的通知程序。'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="trach-nhiem" title={v('8. Giới hạn trách nhiệm', '8. Limitation of liability', '8. 责任限制')}>
        <p>
          {pick(locale, {
            en: `To the extent permitted by law, ${BRAND.name} is not liable for indirect damages, lost profits, data loss caused by your error, or business results not achieved from videos generated by the service.`,
            vi: `Trong phạm vi pháp luật cho phép, ${BRAND.name} không chịu trách nhiệm đối với thiệt hại gián tiếp, mất lợi nhuận, mất dữ liệu do lỗi của bạn, hoặc kết quả kinh doanh không đạt được khi sử dụng video do dịch vụ tạo ra.`,
            zh: `在法律允许的范围内，${BRAND.name} 不对间接损失、利润损失、因你的错误导致的数据丢失，或使用本服务生成的视频未能达到的商业效果承担责任。`,
          })}
        </p>
        <p>
          {pick(locale, {
            en: `${BRAND.name}’s total liability to you is limited as set out below, to the extent permitted by law.`,
            vi: `Tổng mức trách nhiệm của ${BRAND.name} đối với bạn được giới hạn theo quy định dưới đây, trong phạm vi pháp luật cho phép.`,
            zh: `在法律允许的范围内，${BRAND.name} 对你承担的全部责任受以下规定限制。`,
          })}
        </p>
        <OwnerNote>
          {v(
            'mức bồi thường tối đa cụ thể (ví dụ theo số tiền đã thanh toán) và các trường hợp loại trừ trách nhiệm được phép theo pháp luật hiện hành.',
            'the specific maximum compensation (for example, based on the amount paid) and the liability exclusions permitted under current law.',
            '具体的最高赔偿额（例如按已付金额计算），以及现行法律允许的责任排除情形。'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="phap-luat" title={v('9. Luật áp dụng và tranh chấp', '9. Governing law and disputes', '9. 适用法律与争议解决')}>
        <p>
          {pick(locale, {
            en: `These terms are governed by the laws of Vietnam. Disputes are first resolved through good-faith negotiation. If no agreement is reached within a reasonable time, the dispute is submitted to the competent court where ${BRAND.companyName} has its registered office.`,
            vi: `Điều khoản này được điều chỉnh bởi pháp luật Việt Nam. Mọi tranh chấp trước hết được giải quyết bằng thương lượng thiện chí. Nếu không đạt được thỏa thuận trong thời gian hợp lý, tranh chấp được đưa ra Tòa án có thẩm quyền tại nơi đặt trụ sở của ${BRAND.companyName}.`,
            zh: `本条款受越南法律管辖。争议首先通过善意协商解决。如在合理期限内未能达成一致，争议将提交至 ${BRAND.companyName} 注册办事处所在地有管辖权的法院。`,
          })}
        </p>
        <OwnerNote>
          {v(
            'xác nhận cơ chế giải quyết tranh chấp và nơi có thẩm quyền.',
            'confirmation of the dispute resolution mechanism and the competent authority.',
            '确认争议解决机制及管辖机关。'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="cap-nhat" title={v('10. Cập nhật điều khoản', '10. Updates to these terms', '10. 条款更新')}>
        <p>
          {pick(locale, {
            en: 'We may update these terms. The new version is posted on the website with its date of update. For material changes, we notify you before they take effect. Continuing to use the service after that point means you accept them.',
            vi: 'Chúng tôi có thể cập nhật Điều khoản này. Bản mới được đăng trên website kèm ngày cập nhật. Với thay đổi quan trọng, chúng tôi thông báo trước khi có hiệu lực. Tiếp tục sử dụng dịch vụ sau thời điểm đó đồng nghĩa với việc bạn chấp nhận.',
            zh: '我们可能会更新本条款。新版本将在网站上发布并注明更新日期。对于重大变更，我们会在生效前通知你。此后继续使用本服务即表示你接受更新后的条款。',
          })}
        </p>
        <p>
          {pick(locale, {
            en: (
              <>
                Contact: <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a>, hotline{' '}
                {BRAND.hotline}, {BRAND.address}.
              </>
            ),
            vi: (
              <>
                Liên hệ: <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a>,
                hotline {BRAND.hotline}, {BRAND.address}.
              </>
            ),
            zh: (
              <>
                联系方式：<a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a>，
                热线 {BRAND.hotline}，{BRAND.address}。
              </>
            ),
          })}
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
