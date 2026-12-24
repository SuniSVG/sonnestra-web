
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
    { id: 'chap-nhan', title: v('1. Chấp nhận và năng lực', '1. Acceptance and capacity', '1. 接受与行为能力') },
    { id: 'nha-cung-cap', title: v('2. Nhà cung cấp', '2. Service provider', '2. 服务提供方') },
    { id: 'tai-khoan', title: v('3. Tài khoản', '3. Accounts', '3. 账户') },
    { id: 'credit', title: v('4. Credit, giá và thanh toán', '4. Credits, prices and payment', '4. Credit、价格与付款') },
    { id: 'quy-tac', title: v('5. Quy tắc sử dụng và AI', '5. Acceptable use and AI', '5. 使用规则与 AI') },
    { id: 'noi-dung', title: v('6. Nội dung và sở hữu trí tuệ', '6. Content and intellectual property', '6. 内容与知识产权') },
    { id: 'du-lieu', title: v('7. Dữ liệu cá nhân', '7. Personal data', '7. 个人数据') },
    { id: 'kha-dung', title: v('8. Chất lượng và thay đổi dịch vụ', '8. Quality and service changes', '8. 服务质量与变更') },
    { id: 'cham-dut', title: v('9. Tạm khóa và chấm dứt', '9. Suspension and termination', '9. 暂停与终止') },
    { id: 'trach-nhiem', title: v('10. Giới hạn trách nhiệm', '10. Limitation of liability', '10. 责任限制') },
    { id: 'khieu-nai', title: v('11. Quyền người tiêu dùng và khiếu nại', '11. Consumer rights and complaints', '11. 消费者权利与投诉') },
    { id: 'phap-luat', title: v('12. Luật áp dụng và điều khoản chung', '12. Governing law and general terms', '12. 适用法律与一般条款') },
    { id: 'cap-nhat', title: v('13. Cập nhật điều khoản', '13. Updates to these terms', '13. 条款更新') },
  ];

  return (
    <LegalLayout
      path="/terms"
      origin={siteOrigin()}
      badge={v('Văn bản pháp lý', 'Legal document', '法律文件')}
      title={`${v('Điều khoản Dịch vụ', 'Terms of Service', '服务条款')} (${BRAND.name})`}
      updated={v('Tháng 12 năm 2026', 'December 2026', '2026 年 12 月')}
      toc={TOC}
      intro={pick(locale, {
        en: (
          <p>
            These terms govern your access to and use of the {BRAND.name} website ({BRAND.domain}) and its AI video generation service,
            operated by {BRAND.companyName}. The Vietnamese version is the legally binding text; other languages are for reference only.
            Please read these terms before buying credits or generating videos. Related policies:{' '}
            <Link href="/privacy" className="text-[#FF9F1C] hover:underline">Privacy</Link>,{' '}
            <Link href="/refund" className="text-[#FF9F1C] hover:underline">Refunds</Link>,{' '}
            <Link href="/content-policy" className="text-[#FF9F1C] hover:underline">AI Content Standards</Link>.
          </p>
        ),
        vi: (
          <p>
            Điều khoản này điều chỉnh việc bạn truy cập và sử dụng website {BRAND.domain} cùng dịch vụ tạo video bằng AI của {BRAND.name},
            do {BRAND.companyName} vận hành. Bản tiếng Việt là bản có giá trị pháp lý; các bản ngôn ngữ khác chỉ để tham khảo. Đọc kỹ trước khi
            mua credit hoặc tạo video. Chính sách liên quan:{' '}
            <Link href="/privacy" className="text-[#FF9F1C] hover:underline">Bảo mật</Link>,{' '}
            <Link href="/refund" className="text-[#FF9F1C] hover:underline">Hoàn tiền</Link>,{' '}
            <Link href="/content-policy" className="text-[#FF9F1C] hover:underline">Tiêu chuẩn nội dung AI</Link>.
          </p>
        ),
        zh: (
          <p>
            本条款规范你访问和使用 {BRAND.name} 网站（{BRAND.domain}）及 AI 视频生成服务的行为，服务由 {BRAND.companyName} 运营。越南语版本具有法律约束力，
            其他语言版本仅供参考。购买 credit 或生成视频前请仔细阅读。相关政策：{' '}
            <Link href="/privacy" className="text-[#FF9F1C] hover:underline">隐私</Link>、{' '}
            <Link href="/refund" className="text-[#FF9F1C] hover:underline">退款</Link>、{' '}
            <Link href="/content-policy" className="text-[#FF9F1C] hover:underline">AI 内容标准</Link>。
          </p>
        ),
      })}
    >
      {/* 1. Chấp nhận và năng lực */}
      <LegalSection id="chap-nhan" title={v('1. Chấp nhận và năng lực', '1. Acceptance and capacity', '1. 接受与行为能力')}>
        <p>
          {pick(locale, {
            en: `By accessing, registering for or using ${BRAND.name}’s services, you confirm that you have read, understood and agreed to these terms. Clicking to accept in the interface, signing in, or buying credits is an electronic contract under the Vietnamese Law on Electronic Transactions. If you do not agree, stop using the service.`,
            vi: `Bằng việc truy cập, đăng ký hoặc sử dụng dịch vụ của ${BRAND.name}, bạn xác nhận đã đọc, hiểu và đồng ý với Điều khoản này. Việc bạn nhấp chấp nhận trên giao diện, đăng nhập hoặc mua credit được xem là giao kết hợp đồng điện tử, có giá trị pháp lý theo Luật Giao dịch điện tử. Nếu không đồng ý, vui lòng ngừng sử dụng dịch vụ.`,
            zh: `访问、注册或使用 ${BRAND.name} 的服务即表示你确认已阅读、理解并同意本条款。在界面中点击同意、登录或购买 credit，即构成越南《电子交易法》下的电子合同。如不同意，请停止使用本服务。`,
          })}
        </p>
        <p>{v('Để sử dụng dịch vụ, bạn phải:', 'To use the service, you must:', '使用本服务，你必须：')}</p>
        <LegalList
          items={pick(locale, {
            en: [
              'Be 18 or older with full civil capacity. Users aged 15 to under 18 may register only with the prior consent of a parent or guardian. Users under 15 may use the service only through an account registered and supervised by a parent or guardian.',
              'Provide accurate information and keep it up to date.',
              'Not use the service on behalf of another person or organisation unless you are authorised to do so.',
            ],
            vi: [
              'Đủ 18 tuổi trở lên và có năng lực hành vi dân sự đầy đủ. Người từ đủ 15 đến dưới 18 tuổi chỉ được đăng ký khi có sự đồng ý trước của cha, mẹ hoặc người giám hộ. Người dưới 15 tuổi chỉ được sử dụng dịch vụ qua tài khoản do cha, mẹ hoặc người giám hộ đăng ký và giám sát.',
              'Cung cấp thông tin chính xác và cập nhật khi có thay đổi.',
              'Không sử dụng dịch vụ thay mặt người khác hoặc tổ chức khác khi chưa được ủy quyền hợp pháp.',
            ],
            zh: [
              '年满 18 周岁并具有完全民事行为能力。15 周岁至 18 周岁以下的用户，须事先获得父母或监护人同意后方可注册。15 周岁以下的用户，只能通过父母或监护人注册并监督的账户使用本服务。',
              '提供准确信息，并在信息变更时及时更新。',
              '除非获得合法授权，不得代表他人或其他组织使用本服务。',
            ],
          })}
        />
        <OwnerNote>
          {v(
            'thông tin hộ kinh doanh đã đăng ký (mã số, cơ quan cấp, ngày cấp) và xác nhận chính sách đối với người từ 15 đến dưới 18 tuổi.',
            'registration details of the household business (code, issuing authority, issue date) and confirmation of the policy for users aged 15 to under 18.',
            '个体工商户登记信息（编号、发证机关、发证日期），以及 15 至 18 周岁以下用户的政策确认。'
          )}
        </OwnerNote>
      </LegalSection>

      {/* 2. Nhà cung cấp */}
      <LegalSection id="nha-cung-cap" title={v('2. Nhà cung cấp', '2. Service provider', '2. 服务提供方')}>
        <p>
          {pick(locale, {
            en: `The service is provided by ${BRAND.companyName}, ${BRAND.address}, email ${BRAND.supportEmail}, hotline ${BRAND.hotline}. As a household business, the owner is personally responsible for the business’s obligations under Vietnamese law.`,
            vi: `Dịch vụ do ${BRAND.companyName} cung cấp. Địa chỉ: ${BRAND.address}. Email: ${BRAND.supportEmail}. Hotline: ${BRAND.hotline}. Là hộ kinh doanh, chủ hộ chịu trách nhiệm bằng toàn bộ tài sản của mình đối với nghĩa vụ phát sinh từ hoạt động kinh doanh theo quy định của pháp luật Việt Nam.`,
            zh: `本服务由 ${BRAND.companyName} 提供。地址：${BRAND.address}；邮箱：${BRAND.supportEmail}；热线：${BRAND.hotline}。作为个体工商户，经营者依越南法律对经营活动产生的义务承担个人责任。`,
          })}
        </p>
        <OwnerNote>
          {v(
            'mã số hộ kinh doanh, cơ quan đăng ký, ngày cấp, và xác nhận đã thông báo hoạt động thương mại điện tử với Bộ Công Thương theo quy định hiện hành; hiển thị các thông tin này đúng vị trí yêu cầu trên website.',
            'household business code, registering authority, issue date, and confirmation of the e-commerce notification to the Ministry of Industry and Trade under current rules, displayed where the rules require.',
            '个体工商户编号、登记机关、发证日期，以及按现行规定向工贸部完成电子商务备案的确认，并在网站要求的位置展示。'
          )}
        </OwnerNote>
      </LegalSection>

      {/* 3. Tài khoản */}
      <LegalSection id="tai-khoan" title={v('3. Tài khoản', '3. Accounts', '3. 账户')}>
        <p>
          {pick(locale, {
            en: 'You sign in with a link sent to your email or with a Google account through our authentication system. We do not store your password because the service does not use one.',
            vi: 'Bạn đăng nhập bằng liên kết gửi qua email hoặc bằng tài khoản Google thông qua hệ thống xác thực của chúng tôi. Chúng tôi không lưu mật khẩu vì dịch vụ không sử dụng mật khẩu.',
            zh: '你可以通过发送到邮箱的登录链接，或通过 Google 账户，借助我们的身份验证系统登录。由于本服务不使用密码，我们不保存密码。',
          })}
        </p>
        <LegalList
          items={pick(locale, {
            en: [
              'You are responsible for protecting the email inbox you sign in with. Anyone with access to that email can sign in to your account.',
              'Each person should use one account. Do not share accounts or resell access.',
              'If you suspect unauthorised access, sign out of all devices in Settings and contact us immediately. We may ask you to verify your identity before restoring access.',
            ],
            vi: [
              'Bạn chịu trách nhiệm bảo vệ hộp thư email dùng để đăng nhập. Ai truy cập được email đó có thể đăng nhập vào tài khoản của bạn.',
              'Mỗi người nên dùng một tài khoản. Không chia sẻ tài khoản hoặc bán lại quyền truy cập.',
              'Nếu nghi ngờ tài khoản bị truy cập trái phép, hãy đăng xuất khỏi mọi thiết bị trong mục Cài đặt và liên hệ với chúng tôi ngay. Chúng tôi có thể yêu cầu xác minh danh tính trước khi khôi phục quyền truy cập.',
            ],
            zh: [
              '你应保护好用于登录的邮箱。任何能访问该邮箱的人都可能登录你的账户。',
              '每人应使用一个账户。不得共享账户或转售访问权限。',
              '如怀疑账户被未经授权访问，请在设置中退出所有设备并立即与我们联系。恢复访问前，我们可能要求你核实身份。',
            ],
          })}
        />
      </LegalSection>

      {/* 4. Credit, giá và thanh toán */}
      <LegalSection id="credit" title={v('4. Credit, giá và thanh toán', '4. Credits, prices and payment', '4. Credit、价格与付款')}>
        <p>
          {pick(locale, {
            en: (
              <>
                <strong className="text-[#F8FAFC]">Credits</strong> are the internal unit used to pay for video rendering. Prices are shown in
                Vietnamese dong (VND) before you pay and include any applicable taxes. Credits are bought by bank transfer using the QR code or
                details on the payment page. Payments are reconciled automatically through SePay, and credits are added once the transaction is confirmed.
              </>
            ),
            vi: (
              <>
                <strong className="text-[#F8FAFC]">Credit</strong> là đơn vị thanh toán nội bộ để kết xuất video. Giá được niêm yết bằng đồng Việt Nam (VND),
                đã bao gồm thuế (nếu có) và được hiển thị trước khi bạn thanh toán. Credit được mua bằng chuyển khoản theo mã QR hoặc thông tin tại trang thanh toán.
                Hệ thống đối soát tự động qua SePay và cộng credit sau khi giao dịch được xác nhận.
              </>
            ),
            zh: (
              <>
                <strong className="text-[#F8FAFC]">Credit</strong> 是系统内部用于渲染视频的支付单位。价格以越南盾（VND）在付款前展示，并包含适用税费。Credit 通过银行转账购买，请使用付款页面提供的二维码或信息付款。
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
              ['Credit deduction', 'Each job deducts credits based on the engine, duration and resolution. The cost of each job is shown before you confirm it on the Products and Create video pages.'],
              ['Expiry and withdrawal', 'Purchased credits do not expire and we do not withdraw them unilaterally. Credits are withdrawn only in the cases in section 9 (fraud or unauthorised chargeback).'],
              ['Failed jobs', 'Credits for jobs that fail due to a technical error or timeout are refunded 100% to your balance, as set out in the Refunds page.'],
              ['Result not as described', 'If a job is not completed with the settings you chose, or the service does not work as described, you may request a review and a credit refund under the Refunds page.'],
              ['Prices and plans', 'Prices may change. A price change applies only to purchases made after it is published, and never affects credits you have already bought.'],
              ['Wrong transfer', 'If you transfer the wrong amount or the wrong reference, contact support with your transaction proof. We handle it under the Refunds page.'],
            ],
            vi: [
              ['Mức trừ credit', 'Mỗi tác vụ trừ một lượng credit tương ứng với động cơ, thời lượng và độ phân giải. Mức credit được hiển thị trước khi bạn xác nhận tại trang Sản phẩm và trang Tạo video.'],
              ['Hạn sử dụng và thu hồi', 'Credit đã mua không có hạn sử dụng và chúng tôi không tự ý thu hồi. Credit chỉ bị thu hồi trong các trường hợp nêu tại mục 9 (gian lận hoặc hoàn tiền trái phép).'],
              ['Tác vụ thất bại', 'Credit của tác vụ lỗi kỹ thuật hoặc quá thời gian chờ được hoàn 100% về số dư, theo Chính sách hoàn tiền.'],
              ['Kết quả không đúng mô tả', 'Nếu tác vụ không hoàn thành đúng thông số bạn đã chọn, hoặc dịch vụ không hoạt động như đã công bố, bạn có quyền yêu cầu xem xét và hoàn credit theo Chính sách hoàn tiền.'],
              ['Giá và gói', 'Bảng giá có thể thay đổi. Thay đổi giá chỉ áp dụng cho giao dịch mua sau khi được công bố và không ảnh hưởng đến credit bạn đã mua.'],
              ['Chuyển khoản sai', 'Nếu bạn chuyển sai số tiền hoặc sai nội dung đối chiếu, hãy liên hệ hỗ trợ kèm chứng từ giao dịch. Chúng tôi xử lý theo Chính sách hoàn tiền.'],
            ],
            zh: [
              ['credit 扣除', '每个任务根据引擎、时长和分辨率扣除相应数量的 credit。确认前，产品页和创建视频页会显示每个任务的 credit 消耗。'],
              ['有效期与收回', '已购买的 credit 没有有效期，我们不会单方面收回。仅在第 9 条所列情形（欺诈或未经授权的拒付）下才会收回。'],
              ['失败任务', '因技术错误或超时而失败的任务，其 credit 将 100% 退回你的余额，依退款页面执行。'],
              ['结果与描述不符', '如任务未按你选择的参数完成，或服务未按公示功能运行，你可依退款页面申请复核并退还 credit。'],
              ['价格与套餐', '价格可能变动。价格变动仅适用于公告后的购买，不影响你已购买的 credit。'],
              ['误转账', '如你转错金额或付款备注，请携带转账凭证联系支持。我们依退款页面处理。'],
            ],
          })}
        />
        <OwnerNote>
          {v(
            'đơn vị phát hành hóa đơn điện tử và cách yêu cầu xuất hóa đơn; quy định chuyển credit giữa các tài khoản (nếu có); và chính sách xử lý tài khoản không hoạt động trong thời gian dài.',
            'the entity issuing e-invoices and how to request one; rules on transferring credits between accounts (if any); and the policy for long-inactive accounts.',
            '电子发票的开具方及申请方式；账户间转让 credit 的规则（如有）；以及长期不活跃账户的处理政策。'
          )}
        </OwnerNote>
      </LegalSection>

      {/* 5. Quy tắc sử dụng và AI */}
      <LegalSection id="quy-tac" title={v('5. Quy tắc sử dụng và AI', '5. Acceptable use and AI', '5. 使用规则与 AI')}>
        <p>{v('Khi sử dụng dịch vụ, bạn không được:', 'When using the service, you must not:', '使用本服务时，你不得：')}</p>
        <LegalList
          items={pick(locale, {
            en: [
              'Create or publish content that breaks Vietnamese law, including content that threatens national security or public order, defames others, or sexualises or exploits children in any form.',
              'Create deepfakes of a real person’s image or voice without their consent, or use AI output to impersonate someone or to defraud.',
              'Use AI output to forge documents, certificates, invoices or any other official records.',
              'Upload images, audio or trademarks you have no right to use.',
              'Intentionally scan for or exploit vulnerabilities, bypass rate limits or interfere with the system’s infrastructure.',
              'Use automated tools to create accounts in bulk, commit payment fraud, scrape the service or harvest data about other users.',
              'Resell, transfer or share access to the service beyond what is permitted.',
            ],
            vi: [
              'Tạo hoặc đăng tải nội dung vi phạm pháp luật Việt Nam, bao gồm nội dung xâm phạm an ninh quốc gia, trật tự công cộng, bôi nhọ người khác, hoặc khai thác, xâm hại tình dục trẻ em dưới mọi hình thức.',
              'Tạo video giả mạo (deepfake) hình ảnh hoặc giọng nói của người thật khi chưa có sự đồng ý của họ, hoặc dùng kết quả AI để mạo danh hay lừa đảo.',
              'Dùng kết quả AI để làm giả giấy tờ, chứng chỉ, hóa đơn hoặc bất kỳ hồ sơ chính thức nào.',
              'Tải lên hình ảnh, âm thanh hoặc nhãn hiệu mà bạn không có quyền sử dụng.',
              'Cố ý dò quét, khai thác lỗ hổng, vượt giới hạn tần suất hoặc can thiệp vào hạ tầng của hệ thống.',
              'Dùng công cụ tự động để tạo tài khoản hàng loạt, gian lận thanh toán, thu thập (scrape) dịch vụ hoặc thu thập dữ liệu của người dùng khác.',
              'Bán lại, chuyển nhượng hoặc chia sẻ quyền truy cập dịch vụ ngoài phạm vi cho phép.',
            ],
            zh: [
              '创建或发布违反越南法律的内容，包括危害国家安全或公共秩序、诽谤他人，或以任何形式性化或剥削儿童的内容。',
              '未经真人同意，制作其形象或声音的深度伪造（deepfake），或利用 AI 输出进行冒充或诈骗。',
              '利用 AI 输出伪造证件、证书、发票或任何官方记录。',
              '上传你没有使用权的图片、音频或商标。',
              '故意扫描或利用漏洞、绕过频率限制，或干扰系统基础设施。',
              '使用自动化工具批量注册账户、进行支付欺诈、抓取（scrape）本服务，或收集其他用户的数据。',
              '超出允许范围转售、转让或分享本服务的访问权限。',
            ],
          })}
        />
        <p>
          {pick(locale, {
            en: (
              <>
                <strong className="text-[#F8FAFC]">AI disclosure and labelling.</strong> The service uses artificial intelligence. Videos it produces are AI-generated content.
                You must notify or label such content when you publish or share it publicly, as required by the Vietnamese Law on Artificial Intelligence
                (Law No. 134/2025/QH15, effective 1 March 2026) and its implementing decrees. Where we apply a visible label or machine-readable marker to
                exported videos, you must not remove or conceal it. AI results may be inaccurate and should be checked before you use them for important purposes.
              </>
            ),
            vi: (
              <>
                <strong className="text-[#F8FAFC]">Thông báo và gắn nhãn nội dung AI.</strong> Dịch vụ sử dụng trí tuệ nhân tạo và video do dịch vụ tạo ra là nội dung do AI tạo ra.
                Khi công bố hoặc chia sẻ công khai, bạn có trách nhiệm thông báo hoặc gắn nhãn đối với nội dung đó theo Luật Trí tuệ nhân tạo số 134/2025/QH15
                (có hiệu lực từ 01/03/2026) và các văn bản hướng dẫn thi hành khi pháp luật yêu cầu. Nếu chúng tôi gắn nhãn hiển thị hoặc đánh dấu
                (metadata) trên video xuất ra, bạn không được xóa hoặc che giấu nhãn đó. Kết quả AI có thể không chính xác và cần được kiểm tra trước khi dùng cho mục đích quan trọng.
              </>
            ),
            zh: (
              <>
                <strong className="text-[#F8FAFC]">AI 告知与标识。</strong> 本服务使用人工智能，所生成的视频属于 AI 生成内容。
                你在公开发布或分享此类内容时，须依越南《人工智能法》（第 134/2025/QH15 号，2026 年 3 月 1 日起施行）及其实施法规的要求进行告知或标识。
                如我们在导出视频上添加可见标识或机器可读标记，你不得删除或遮盖。AI 结果可能不准确，用于重要用途前应自行核实。
              </>
            ),
          })}
        </p>
        <OwnerNote>
          {v(
            'xác nhận cơ chế nhãn hiển thị hoặc metadata nhận diện AI đang áp dụng trên video xuất ra, để mô tả đúng trong đoạn trên.',
            'confirm whether visible labels or machine-readable AI markers are applied to exported videos, so the paragraph above matches the actual behaviour.',
            '确认导出视频是否已添加可见标识或 AI 机器可读标记，以使上段描述与实际相符。'
          )}
        </OwnerNote>
      </LegalSection>

      {/* 6. Nội dung và sở hữu trí tuệ */}
      <LegalSection id="noi-dung" title={v('6. Nội dung và sở hữu trí tuệ', '6. Content and intellectual property', '6. 内容与知识产权')}>
        <p>
          {pick(locale, {
            en: (
              <>
                <strong className="text-[#F8FAFC]">Your content.</strong> You keep the rights to the prompts, images and audio you upload, and you
                warrant that you have the right to use them. You grant us a non-exclusive, royalty-free licence, limited to the territory of the
                world and to the time your account is active, to store and process this content only as needed to run jobs and operate the service.
                Where law requires us to keep records, we keep them for the period the law sets.
              </>
            ),
            vi: (
              <>
                <strong className="text-[#F8FAFC]">Nội dung của bạn.</strong> Bạn giữ quyền đối với câu lệnh, hình ảnh và âm thanh bạn tải lên, và bảo đảm có quyền sử dụng chúng.
                Bạn cấp cho chúng tôi giấy phép không độc quyền, miễn phí, có phạm vi trên toàn thế giới và có hiệu lực trong thời gian tài khoản còn hoạt động,
                để lưu trữ và xử lý nội dung này chỉ trong phạm vi cần thiết để thực hiện tác vụ và vận hành dịch vụ. Trường hợp pháp luật yêu cầu lưu trữ chứng từ hoặc dữ liệu, chúng tôi lưu trong thời hạn luật định.
              </>
            ),
            zh: (
              <>
                <strong className="text-[#F8FAFC]">你的内容。</strong> 你保留所上传的提示词、图片和音频的权利，并保证你有权使用它们。你授予我们一项非独占、免费的许可，
                地域为全球，期限为你的账户有效期间，仅在执行任务和运营服务所必需的范围内存储和处理这些内容。法律要求保存的记录，我们将依法定期限保存。
              </>
            ),
          })}
        </p>
        <p>
          {pick(locale, {
            en: (
              <>
                <strong className="text-[#F8FAFC]">Rendered videos.</strong> Successfully rendered videos from your account belong to your use, for personal or commercial
                purposes, consistent with the terms of the underlying AI model providers and Vietnamese law. Copyright protection for AI-generated
                material depends on the human creative contribution and on the law, so we do not guarantee that any output will be protected.
              </>
            ),
            vi: (
              <>
                <strong className="text-[#F8FAFC]">Video kết xuất.</strong> Video kết xuất thành công từ tài khoản của bạn được bạn sử dụng cho mục đích cá nhân hoặc thương mại,
                phù hợp với điều khoản của nhà cung cấp mô hình AI nền tảng và pháp luật Việt Nam. Việc bảo hộ quyền tác giả đối với nội dung do AI tạo ra phụ thuộc vào
                mức độ sáng tạo của con người và quy định của pháp luật, nên chúng tôi không đảm bảo mọi kết quả đều được bảo hộ.
              </>
            ),
            zh: (
              <>
                <strong className="text-[#F8FAFC]">已渲染的视频。</strong> 你账户中成功渲染的视频供你用于个人或商业用途，但须符合底层 AI 模型提供方的条款及越南法律。
                AI 生成内容能否受版权保护，取决于人类的创作投入及法律规定，因此我们不保证任何输出都受到保护。
              </>
            ),
          })}
        </p>
        <p>
          {pick(locale, {
            en: (
              <>
                <strong className="text-[#F8FAFC]">Public videos.</strong> If you choose to publish a video to the public gallery or discovery pages, you grant us a
                non-exclusive licence to display, distribute and promote that video on the service. You may remove it at any time, and you must have the rights to everything it shows.
              </>
            ),
            vi: (
              <>
                <strong className="text-[#F8FAFC]">Video công khai.</strong> Nếu bạn chọn đưa video vào thư viện công khai hoặc trang khám phá của nền tảng, bạn cấp cho chúng tôi giấy phép không độc quyền
                để hiển thị, phân phối và quảng bá video đó trên dịch vụ. Bạn có thể gỡ video bất cứ lúc nào và phải có quyền đối với mọi thứ xuất hiện trong video.
              </>
            ),
            zh: (
              <>
                <strong className="text-[#F8FAFC]">公开视频。</strong> 如你选择将视频发布到公开作品库或发现页，即授予我们在本服务内展示、分发和推广该视频的非独占许可。
                你可随时将其撤下，并须对视频中出现的内容拥有相应权利。
              </>
            ),
          })}
        </p>
        <p>
          {pick(locale, {
            en: 'You must not use another person’s image, voice or name to create content without their consent. Under Article 32 of the Civil Code 2015, use of a person’s image requires their consent unless the law allows otherwise.',
            vi: 'Bạn không được sử dụng hình ảnh, giọng nói hoặc tên của người khác để tạo nội dung khi chưa có sự đồng ý của họ. Theo Điều 32 Bộ luật Dân sự 2015, việc sử dụng hình ảnh của một người cần có sự đồng ý của người đó, trừ trường hợp luật có quy định khác.',
            zh: '未经他人同意，不得使用其形象、声音或姓名制作内容。依《2015 年越南民法典》第 32 条，使用他人形象须经本人同意，法律另有规定的除外。',
          })}
        </p>
        <p>
          {pick(locale, {
            en: `${BRAND.name} retains rights to the brand, interface, source code and technology of the system. You may not copy, reverse-engineer, bulk-collect data from, or use the service to build a competing product.`,
            vi: `${BRAND.name} giữ quyền đối với thương hiệu, giao diện, mã nguồn và công nghệ của hệ thống. Bạn không được sao chép, dịch ngược, thu thập dữ liệu hàng loạt từ dịch vụ, hoặc dùng dịch vụ để xây dựng sản phẩm cạnh tranh.`,
            zh: `${BRAND.name} 保留对系统品牌、界面、源代码及技术的权利。你不得复制、逆向工程、批量采集本服务的数据，或利用本服务开发竞争性产品。`,
          })}
        </p>
        <OwnerNote>
          {v(
            'điều khoản phân định trách nhiệm bản quyền khi khách hàng tải lên hình ảnh có nhãn hiệu của bên thứ ba mà không được ủy quyền, và thời hạn lưu trữ nội dung sau khi xóa tài khoản.',
            'terms allocating copyright responsibility when a customer uploads images bearing third-party trademarks without authorisation, and the retention period for content after account deletion.',
            '客户未经授权上传带有第三方商标的图片时划分版权责任的条款，以及账户删除后内容的保存期限。'
          )}
        </OwnerNote>
      </LegalSection>

      {/* 7. Dữ liệu cá nhân */}
      <LegalSection id="du-lieu" title={v('7. Dữ liệu cá nhân', '7. Personal data', '7. 个人数据')}>
        <p>
          {pick(locale, {
            en: 'We process personal data under our Privacy Policy and the Vietnamese Law on Personal Data Protection (Law No. 91/2025/QH15, effective 1 January 2026) and its implementing decrees. We process data on the basis of your consent or another legal basis the law allows. We do not buy or sell personal data.',
            vi: 'Chúng tôi xử lý dữ liệu cá nhân theo Chính sách bảo mật, Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 (có hiệu lực từ 01/01/2026) và các văn bản hướng dẫn thi hành. Việc xử lý dựa trên sự đồng ý của bạn hoặc căn cứ pháp lý khác mà luật cho phép. Chúng tôi không mua bán dữ liệu cá nhân.',
            zh: '我们依据《隐私政策》及越南《个人数据保护法》（第 91/2025/QH15 号，2026 年 1 月 1 日起施行）及其实施法规处理个人数据。处理以你的同意或法律允许的其他法律依据为基础。我们不买卖个人数据。',
          })}
        </p>
        <p>
          {pick(locale, {
            en: 'You have rights over your personal data, including the right to be informed, to consent or withdraw consent, to access and correct it, to request deletion or restriction, to object to processing, and to complain under the law.',
            vi: 'Bạn có các quyền đối với dữ liệu cá nhân của mình, gồm quyền được biết, đồng ý hoặc rút lại đồng ý, truy cập và chỉnh sửa, yêu cầu xóa hoặc hạn chế xử lý, phản đối việc xử lý, và khiếu nại theo quy định của pháp luật.',
            zh: '你对个人数据享有权利，包括知情权、同意或撤回同意权、访问和更正权、要求删除或限制处理权、反对处理权，以及依法投诉的权利。',
          })}
        </p>
        <p>
          {pick(locale, {
            en: 'If you upload content that contains personal data of other people, you are responsible for having a lawful basis to do so.',
            vi: 'Nếu bạn tải lên nội dung có chứa dữ liệu cá nhân của người khác, bạn chịu trách nhiệm có căn cứ pháp lý hợp lệ để làm việc đó.',
            zh: '如你上传的内容包含他人的个人数据，你须对此具有合法依据并承担相应责任。',
          })}
        </p>
        <OwnerNote>
          {v(
            'bên kiểm soát và xử lý dữ liệu, thời hạn lưu trữ cho từng loại dữ liệu, và việc chuyển dữ liệu ra nước ngoài (nếu có) theo Luật Bảo vệ dữ liệu cá nhân 2025 và Nghị định hướng dẫn.',
            'the data controller/processor, retention periods for each data category, and any cross-border transfers under the 2025 Personal Data Protection Law and its implementing decree.',
            '数据控制者/处理者、各类数据的保存期限，以及依 2025 年《个人数据保护法》及其实施法规进行的任何跨境传输。'
          )}
        </OwnerNote>
      </LegalSection>

      {/* 8. Chất lượng và thay đổi dịch vụ */}
      <LegalSection id="kha-dung" title={v('8. Chất lượng và thay đổi dịch vụ', '8. Quality and service changes', '8. 服务质量与变更')}>
        <p>
          {pick(locale, {
            en: 'We provide the service as described on the website and at a quality appropriate to its ordinary purpose. Waiting times depend on the number of jobs in the GPU queue, and displayed estimates are indicative only.',
            vi: 'Chúng tôi cung cấp dịch vụ đúng như mô tả trên website và với chất lượng phù hợp mục đích thông thường của dịch vụ. Thời gian chờ phụ thuộc vào số tác vụ trong hàng đợi GPU; thời gian ước tính chỉ mang tính tham khảo.',
            zh: '我们按网站所述提供服务，质量须符合该服务的通常用途。等待时间取决于 GPU 队列中的任务数量，页面显示的预计时间仅供参考。',
          })}
        </p>
        <p>
          {pick(locale, {
            en: 'Because AI output is probabilistic, a video may not fully match your idea or suit a particular campaign or taste. That alone is not a service failure. However, jobs that fail, time out or do not match the settings and features as described remain subject to the Refunds page and to your consumer rights.',
            vi: 'Vì kết quả AI mang tính xác suất, video có thể không hoàn toàn khớp với ý tưởng hoặc phù hợp với một chiến dịch hay thị hiếu cụ thể. Riêng điều đó không phải là lỗi dịch vụ. Tuy nhiên, tác vụ thất bại, quá thời gian chờ hoặc không đúng thông số và tính năng đã công bố vẫn được xử lý theo Chính sách hoàn tiền và quyền người tiêu dùng của bạn.',
            zh: '由于 AI 输出具有概率性，视频可能无法完全符合你的构想，或不适合特定的广告活动或个人喜好。仅此并不构成服务故障。但失败、超时或与公示的参数及功能不符的任务，仍依退款页面及你作为消费者的权利处理。',
          })}
        </p>
        <p>
          {pick(locale, {
            en: 'We may pause the service for maintenance, update video generation engines or adjust features. Where a change materially reduces the features or rights you have, we will announce it on the website and by email to your registered address at least 7 days in advance, except where an urgent security measure or a legal requirement prevents this.',
            vi: 'Chúng tôi có thể tạm dừng dịch vụ để bảo trì, cập nhật động cơ tạo video hoặc điều chỉnh tính năng. Khi thay đổi làm giảm đáng kể tính năng hoặc quyền lợi bạn đang có, chúng tôi thông báo trên website và qua email đã đăng ký trước ít nhất 7 ngày, trừ trường hợp biện pháp bảo mật khẩn cấp hoặc yêu cầu của pháp luật không cho phép.',
            zh: '我们可能因维护暂停服务、更新视频生成引擎或调整功能。如变更实质性减少你现有的功能或权利，我们将提前至少 7 天在网站上并发送邮件至你登记的邮箱公告，但紧急安全措施或法律要求不允许提前通知的情况除外。',
          })}
        </p>
        <OwnerNote>
          {v(
            'xác nhận thời hạn thông báo 7 ngày và kênh thông báo chính thức.',
            'confirm the 7-day notice period and the official notice channels.',
            '确认 7 天的通知期限及正式通知渠道。'
          )}
        </OwnerNote>
      </LegalSection>

      {/* 9. Tạm khóa và chấm dứt */}
      <LegalSection id="cham-dut" title={v('9. Tạm khóa và chấm dứt', '9. Suspension and termination', '9. 暂停与终止')}>
        <p>
          {pick(locale, {
            en: 'You may stop using the service and request deletion of your account at any time, from Settings or by emailing support. We delete your data within the time the law requires, except records that the law requires us to keep, such as accounting and tax documents.',
            vi: 'Bạn có thể ngừng sử dụng và yêu cầu xóa tài khoản bất cứ lúc nào, trong mục Cài đặt hoặc qua email hỗ trợ. Chúng tôi xóa dữ liệu trong thời hạn pháp luật quy định, trừ các chứng từ mà pháp luật yêu cầu lưu giữ như chứng từ kế toán và thuế.',
            zh: '你可随时停止使用本服务，并可通过设置或致信支持邮箱申请删除账户。我们将在法律规定的期限内删除数据，但法律要求保存的记录（如会计和税务凭证）除外。',
          })}
        </p>
        <p>
          {pick(locale, {
            en: 'We may suspend or terminate an account for breach of these terms or the AI Content Standards, for signs of fraud, or for unauthorised use. Before suspending an account, we notify you by email, state the breach, and give you 7 days to respond or fix it, unless urgent action is needed to prevent fraud, an attack or a serious breach of law.',
            vi: 'Chúng tôi có thể tạm khóa hoặc chấm dứt tài khoản khi bạn vi phạm Điều khoản hoặc Tiêu chuẩn nội dung AI, có dấu hiệu gian lận, hoặc sử dụng trái phép. Trước khi tạm khóa, chúng tôi thông báo qua email, nêu rõ hành vi vi phạm và cho bạn 7 ngày để giải trình hoặc khắc phục, trừ trường hợp cần xử lý khẩn cấp để ngăn chặn gian lận, tấn công hoặc vi phạm pháp luật nghiêm trọng.',
            zh: '如你违反本条款或 AI 内容标准、有欺诈迹象或未经授权使用，我们可能暂停或终止你的账户。暂停前，我们会通过邮件告知并说明违规行为，并给予你 7 天时间说明或改正，但为防止欺诈、攻击或严重违法而需紧急处理的情况除外。',
          })}
        </p>
        <p>
          {pick(locale, {
            en: (
              <>
                When an account is terminated for fraud, only the credits connected with that fraud or an unauthorised chargeback are withdrawn. The remaining balance is
                refunded under the <Link href="/refund" className="text-[#FF9F1C] hover:underline">Refunds policy</Link>.
              </>
            ),
            vi: (
              <>
                Khi tài khoản bị chấm dứt do gian lận, chỉ phần credit liên quan đến gian lận hoặc hoàn tiền trái phép bị thu hồi. Số dư còn lại được hoàn theo{' '}
                <Link href="/refund" className="text-[#FF9F1C] hover:underline">Chính sách hoàn tiền</Link>.
              </>
            ),
            zh: (
              <>
                因欺诈而终止账户时，仅收回与该欺诈或未经授权拒付相关的 credit。剩余余额依<Link href="/refund" className="text-[#FF9F1C] hover:underline">退款政策</Link>退还。
              </>
            ),
          })}
        </p>
        <OwnerNote>
          {v(
            'quy trình và hạn chót hoàn tiền cho tài khoản bị chấm dứt; xác nhận thời hạn giải trình 7 ngày.',
            'the refund process and deadline for terminated accounts; confirm the 7-day response period.',
            '账户终止后的退款流程与期限；确认 7 天的答复期限。'
          )}
        </OwnerNote>
      </LegalSection>

      {/* 10. Giới hạn trách nhiệm */}
      <LegalSection id="trach-nhiem" title={v('10. Giới hạn trách nhiệm', '10. Limitation of liability', '10. 责任限制')}>
        <p>
          {pick(locale, {
            en: `To the extent permitted by law, ${BRAND.name} is not liable for indirect damages, lost profits, business results not achieved from videos produced by the service, or data loss caused by your own error, such as failing to download an exported file.`,
            vi: `Trong phạm vi pháp luật cho phép, ${BRAND.name} không chịu trách nhiệm đối với thiệt hại gián tiếp, mất lợi nhuận, kết quả kinh doanh không đạt được từ video do dịch vụ tạo ra, hoặc mất dữ liệu do lỗi của chính bạn, ví dụ không tải về tệp đã xuất.`,
            zh: `在法律允许的范围内，${BRAND.name} 不对间接损失、利润损失、因使用本服务生成的视频未能达到的商业效果，或因你自身错误（例如未下载已导出的文件）导致的数据丢失承担责任。`,
          })}
        </p>
        <p>
          {pick(locale, {
            en: `${BRAND.name}’s total liability to you for any claim is limited to the total amount you paid for credits in the 12 months before the event giving rise to the claim.`,
            vi: `Tổng trách nhiệm của ${BRAND.name} đối với bạn trong mọi khiếu nại không vượt quá tổng số tiền bạn đã thanh toán mua credit trong 12 tháng liền trước sự kiện phát sinh khiếu nại.`,
            zh: `就任何索赔，${BRAND.name} 对你承担的全部责任，以索赔事件发生前 12 个月内你已支付的 credit 总金额为限。`,
          })}
        </p>
        <p>
          {pick(locale, {
            en: 'These limits do not apply to liability that cannot be excluded by law. This includes liability for death or personal injury, for intentional acts or serious fault, and the consumer rights you have under the Vietnamese Law on Consumer Protection.',
            vi: 'Các giới hạn trên không áp dụng đối với trách nhiệm mà pháp luật không cho phép loại trừ, bao gồm trách nhiệm về tính mạng, sức khỏe, hành vi cố ý hoặc lỗi nghiêm trọng, và các quyền người tiêu dùng bạn có theo Luật Bảo vệ quyền lợi người tiêu dùng.',
            zh: '上述限制不适用于法律不允许排除的责任，包括对人身死亡或伤害的责任、故意行为或重大过失的责任，以及你依越南《消费者权益保护法》享有的消费者权利。',
          })}
        </p>
        <OwnerNote>
          {v(
            'mức trách nhiệm tối đa cụ thể và các trường hợp loại trừ trách nhiệm được phép theo Bộ luật Dân sự 2015 và Luật Bảo vệ quyền lợi người tiêu dùng 2023; cần kiểm tra lại trước khi công bố.',
            'the specific liability cap and the exclusions permitted under the Civil Code 2015 and the Consumer Protection Law 2023; have counsel review before publishing.',
            '具体责任上限，以及依《2015 年民法典》和《2023 年消费者权益保护法》允许的责任排除情形；发布前请律师复核。'
          )}
        </OwnerNote>
      </LegalSection>

      {/* 11. Quyền người tiêu dùng và khiếu nại */}
      <LegalSection id="khieu-nai" title={v('11. Quyền người tiêu dùng và khiếu nại', '11. Consumer rights and complaints', '11. 消费者权利与投诉')}>
        <p>
          {pick(locale, {
            en: 'As a consumer under the Vietnamese Law on Consumer Protection (Law No. 19/2023/QH15), you have the right to honest information, safety of your information, the right to choose, to complain and to claim compensation. Nothing in these terms removes those rights.',
            vi: 'Với tư cách người tiêu dùng theo Luật Bảo vệ quyền lợi người tiêu dùng số 19/2023/QH15, bạn có quyền được cung cấp thông tin trung thực, được bảo vệ thông tin cá nhân, quyền lựa chọn, quyền khiếu nại và quyền yêu cầu bồi thường. Không điều khoản nào trong văn bản này làm mất các quyền đó.',
            zh: '作为越南《消费者权益保护法》（第 19/2023/QH15 号）下的消费者，你享有获得真实信息、个人信息受保护、自主选择、投诉及请求赔偿的权利。本条款中的任何内容均不减损这些权利。',
          })}
        </p>
        <p>
          {pick(locale, {
            en: `Complaints: email ${BRAND.supportEmail} or call ${BRAND.hotline} with your account email, job ID (if any) and what you request. Refund and error reports follow the Refunds page, which states its own response times. We respond to other complaints within 15 working days of receiving complete information, or tell you why more time is needed.`,
            vi: `Khiếu nại: gửi email tới ${BRAND.supportEmail} hoặc gọi ${BRAND.hotline}, kèm email đăng nhập, mã tác vụ (nếu có) và yêu cầu của bạn. Yêu cầu hoàn tiền và báo lỗi thực hiện theo Chính sách hoàn tiền, trong đó có thời hạn phản hồi riêng. Các khiếu nại khác, chúng tôi phản hồi trong vòng 15 ngày làm việc kể từ khi nhận đủ thông tin, hoặc thông báo lý do cần thêm thời gian.`,
            zh: `投诉：请发送邮件至 ${BRAND.supportEmail} 或致电 ${BRAND.hotline}，并提供登录邮箱、任务编号（如有）及你的诉求。退款和报错依退款页面处理，该页面另有答复时限。其他投诉，我们将在收到完整信息后 15 个工作日内答复，或告知需要更多时间的原因。`,
          })}
        </p>
        <p>
          {pick(locale, {
            en: 'Disputes: we will first try to resolve them by negotiation and mediation within 30 days. If that fails, you may complain to the state agency for commerce or a consumer protection organisation, or bring a claim before a competent court under the Vietnamese Civil Procedure Code 2015.',
            vi: 'Tranh chấp: trước hết chúng tôi giải quyết bằng thương lượng và hòa giải trong thời hạn 30 ngày. Nếu không thành, bạn có quyền khiếu nại tới cơ quan quản lý nhà nước về thương mại hoặc tổ chức bảo vệ người tiêu dùng, hoặc khởi kiện tại Tòa án có thẩm quyền theo Bộ luật Tố tụng dân sự 2015.',
            zh: '争议：我们将首先在 30 天内通过协商和调解解决。如未能解决，你可向国家商业管理机构或消费者保护组织投诉，或依《2015 年越南民事诉讼法典》向有管辖权的法院提起诉讼。',
          })}
        </p>
        <OwnerNote>
          {v(
            'thẩm quyền Tòa án cho tranh chấp tiêu dùng (kể cả nơi cư trú của người tiêu dùng nếu pháp luật cho phép), và thông tin cơ quan giải quyết khiếu nại cụ thể.',
            'the court jurisdiction for consumer disputes (including the consumer’s place of residence where the law allows), and the specific complaint-handling bodies.',
            '消费者争议的法院管辖（在法律允许时包括消费者住所地），以及具体的投诉处理机构。'
          )}
        </OwnerNote>
      </LegalSection>

      {/* 12. Luật áp dụng và điều khoản chung */}
      <LegalSection id="phap-luat" title={v('12. Luật áp dụng và điều khoản chung', '12. Governing law and general terms', '12. 适用法律与一般条款')}>
        <p>
          {pick(locale, {
            en: `These terms are governed by the laws of Vietnam. The Vietnamese text prevails over any translation. If any provision is invalid under law, the remaining provisions stay in force. ${BRAND.name} is not liable for a failure caused by force majeure, as defined in Article 156 of the Civil Code 2015, provided we notify you and take reasonable steps to limit the effect.`,
            vi: `Điều khoản này được điều chỉnh bởi pháp luật Việt Nam. Bản tiếng Việt có giá trị hơn mọi bản dịch. Nếu một quy định bị vô hiệu theo pháp luật, các quy định còn lại vẫn có hiệu lực. ${BRAND.name} không chịu trách nhiệm khi không thực hiện được nghĩa vụ do sự kiện bất khả kháng theo Điều 156 Bộ luật Dân sự 2015, với điều kiện chúng tôi thông báo cho bạn và thực hiện biện pháp hợp lý để hạn chế hậu quả.`,
            zh: `本条款受越南法律管辖。越南语文本优先于任何译文。如某条款依法无效，其余条款仍然有效。依《2015 年民法典》第 156 条，因不可抗力导致的未能履行义务，${BRAND.name} 不承担责任，但须及时通知你并采取合理措施减轻影响。`,
          })}
        </p>
        <p>
          {pick(locale, {
            en: 'The service uses AI models and infrastructure provided by third parties. Their terms apply to the part of the service they provide, and we will tell you where they affect your use.',
            vi: 'Dịch vụ sử dụng mô hình AI và hạ tầng do bên thứ ba cung cấp. Điều khoản của họ áp dụng đối với phần dịch vụ tương ứng, và chúng tôi sẽ thông báo khi điều đó ảnh hưởng đến việc sử dụng của bạn.',
            zh: '本服务使用第三方提供的 AI 模型和基础设施，其条款适用于相应部分的服务；如其影响你的使用，我们将予以告知。',
          })}
        </p>
      </LegalSection>

      {/* 13. Cập nhật điều khoản */}
      <LegalSection id="cap-nhat" title={v('13. Cập nhật điều khoản', '13. Updates to these terms', '13. 条款更新')}>
        <p>
          {pick(locale, {
            en: 'We may update these terms. The new version is posted on the website with its update date and effective date. For material changes, we notify you by email and on the website at least 15 days before they take effect. If you do not accept the changes, you may stop using the service and ask for a refund of unused credits under the Refunds policy. Continuing to use the service after the effective date means you accept the new terms.',
            vi: 'Chúng tôi có thể cập nhật Điều khoản này. Bản mới được đăng trên website, ghi rõ ngày cập nhật và ngày có hiệu lực. Với thay đổi quan trọng, chúng tôi thông báo qua email và website ít nhất 15 ngày trước khi có hiệu lực. Nếu không chấp nhận thay đổi, bạn có thể ngừng sử dụng và yêu cầu hoàn credit chưa dùng theo Chính sách hoàn tiền. Tiếp tục sử dụng sau ngày có hiệu lực đồng nghĩa với việc bạn chấp nhận điều khoản mới.',
            zh: '我们可能更新本条款。新版本将在网站上发布，并注明更新日期和生效日期。对于重大变更，我们将在生效前至少 15 天通过邮件和网站通知你。如你不接受变更，可停止使用本服务，并依退款政策申请退还未使用的 credit。生效日期后继续使用本服务即表示你接受新条款。',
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
