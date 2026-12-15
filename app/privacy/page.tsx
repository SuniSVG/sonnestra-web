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
  return pageSeo('privacy', await getLocale());
}

export default async function PrivacyPage() {
  const locale = await getLocale();
  const v = (vi: string, e: string, z?: string) => pick(locale, { en: e, vi: vi, zh: z ?? e });

  const TOC: LegalTocItem[] = [
    { id: 'pham-vi', title: v('1. Phạm vi áp dụng', '1. Scope', '1. 适用范围') },
    { id: 'thu-thap', title: v('2. Dữ liệu chúng tôi thu thập', '2. Data we collect', '2. 我们收集的数据') },
    { id: 'muc-dich', title: v('3. Mục đích và cơ sở xử lý', '3. Purposes and legal bases', '3. 处理目的与法律依据') },
    { id: 'luu-tru', title: v('4. Lưu trữ và thời hạn', '4. Storage and retention', '4. 存储与保存期限') },
    { id: 'chia-se', title: v('5. Chia sẻ với bên thứ ba', '5. Sharing with third parties', '5. 与第三方共享') },
    { id: 'cookie', title: v('6. Cookie và phân tích', '6. Cookies and analytics', '6. Cookie 与分析') },
    { id: 'quyen', title: v('7. Quyền của bạn', '7. Your rights', '7. 你的权利') },
    { id: 'bao-mat', title: v('8. Bảo mật kỹ thuật', '8. Technical security', '8. 技术安全') },
    { id: 'tre-em', title: v('9. Người dùng dưới 18 tuổi', '9. Users under 18', '9. 18 岁以下用户') },
    { id: 'thay-doi', title: v('10. Thay đổi và liên hệ', '10. Changes and contact', '10. 变更与联系') },
  ];

  return (
    <LegalLayout
        path="/privacy"
        origin={siteOrigin()}
      badge={v('Bảo vệ dữ liệu', 'Data protection', '数据保护')}
      title={v('Chính sách Bảo mật Thông tin', 'Privacy Policy', '隐私政策')}
      updated={v('Tháng 11 năm 2026', 'November 2026', '2026 年 11 月')}
      toc={TOC}
      intro={
        pick(locale, {
          en: (
            <p>
              This policy explains what data {BRAND.name} collects when you use the website and video generation service, why we need it,
              where it is stored, who we share it with, and what you can do with your data. Please read it together with the{' '}
              <Link href="/terms" className="text-[#FF9F1C] hover:underline">Terms of Service</Link>.
            </p>
          ),
          vi: (
            <p>
              Chính sách này giải thích {BRAND.name} thu thập những dữ liệu nào khi bạn sử dụng website và dịch vụ tạo video,
              vì sao chúng tôi cần chúng, lưu ở đâu, chia sẻ với ai và bạn có thể làm gì với dữ liệu của mình. Vui lòng đọc cùng{' '}
              <Link href="/terms" className="text-[#FF9F1C] hover:underline">Điều khoản dịch vụ</Link>.
            </p>
          ),
          zh: (
            <p>
              本政策说明你使用网站和视频生成服务时，{BRAND.name} 会收集哪些数据、为何需要这些数据、存储在何处、与谁共享，以及你可以如何处理自己的数据。请与{' '}
              <Link href="/terms" className="text-[#FF9F1C] hover:underline">服务条款</Link>一并阅读。
            </p>
          ),
        })
      }
    >
      <LegalSection id="pham-vi" title={v('1. Phạm vi áp dụng', '1. Scope', '1. 适用范围')}>
        <p>
          {pick(locale, {
            en: `This policy applies to the website ${BRAND.domain}, the video creation pages, profile pages, settings and all interactions with our system, including system emails sent to you.`,
            vi: `Chính sách áp dụng cho website ${BRAND.domain}, trang tạo video, trang hồ sơ, cài đặt và mọi tương tác với hệ thống của chúng tôi, kể cả email hệ thống gửi cho bạn.`,
            zh: `本政策适用于网站 ${BRAND.domain}、视频创建页面、个人资料页面、设置页面，以及你与我们系统的一切互动，包括我们发送给你的系统邮件。`,
          })}
        </p>
        <p>
          {pick(locale, {
            en: (
              <>
                The operator and controller of personal data is <strong className="text-[#F8FAFC]">{BRAND.companyName}</strong>, address{' '}
                {BRAND.address}.
              </>
            ),
            vi: (
              <>
                Đơn vị vận hành và chịu trách nhiệm về dữ liệu cá nhân là <strong className="text-[#F8FAFC]">{BRAND.companyName}</strong>,
                địa chỉ {BRAND.address}.
              </>
            ),
            zh: (
              <>
                个人数据的运营及负责单位为 <strong className="text-[#F8FAFC]">{BRAND.companyName}</strong>，地址 {BRAND.address}。
              </>
            ),
          })}
        </p>
        <OwnerNote>
          {v(
            'mã số doanh nghiệp, cơ quan cấp và ngày cấp giấy chứng nhận đăng ký doanh nghiệp.',
            'business registration code, issuing authority and issue date of the business registration certificate.',
            '企业登记编号、发证机关，以及企业登记证书的签发日期。'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="thu-thap" title={v('2. Dữ liệu chúng tôi thu thập', '2. Data we collect', '2. 我们收集的数据')}>
        <p>
          {v(
            'Chúng tôi chỉ thu thập dữ liệu cần để vận hành dịch vụ, bảo mật tài khoản và đối soát thanh toán. Cụ thể:',
            'We only collect data needed to operate the service, secure your account and reconcile payments. Specifically:',
            '我们仅收集运营服务、保障账户安全及核对付款所需的数据。具体包括：'
          )}
        </p>
        <LegalTable
          headers={pick(locale, {
            en: ['Data group', 'Examples', 'Why it is needed'],
            vi: ['Nhóm dữ liệu', 'Ví dụ', 'Vì sao cần'],
            zh: ['数据类别', '示例', '为何需要'],
          })}
          rows={pick(locale, {
            en: [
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
            ],
            vi: [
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
            ],
            zh: [
              [
                '账户',
                '登录邮箱、显示名称、注册时填写的姓名、账户创建时间',
                '登录、显示个人资料、发送与账户相关的通知',
              ],
              [
                '个人资料（可选）',
                '简短简介、创作领域、头像颜色、默认画面比例和分辨率',
                '个性化界面与推荐内容。你可以随时留空或删除这些信息',
              ],
              [
                '你创建的内容',
                '提示词（prompt）、上传的参考图片、视频参数（比例、分辨率、时长）',
                '执行你请求的视频生成任务',
              ],
              [
                '任务与 credit',
                '任务状态、开始与结束时间、已扣除或退还的 credit 数量、技术错误信息',
                '运行任务队列、出错时自动退还 credit、处理投诉',
              ],
              [
                '付款',
                '订单编号、金额、转账备注、通过 SePay 确认交易的时间',
                '核对并将 credit 准确计入对应账户',
              ],
              [
                '技术与安全',
                '错误日志、请求时间、短时间内的操作次数',
                '发现异常访问、防止滥用、排查故障',
              ],
              [
                '分析（仅在你同意时）',
                '通过 Google Tag Manager 收集的页面浏览事件',
                '衡量网站的使用情况，以改善体验',
              ],
            ],
          })}
        />
        <p>
          {pick(locale, {
            en: (
              <>
                We <strong className="text-[#F8FAFC]">do not request or store</strong> bank card numbers or credit card information. Payment is
                made by bank transfer.
              </>
            ),
            vi: (
              <>
                Chúng tôi <strong className="text-[#F8FAFC]">không yêu cầu và không lưu</strong> số thẻ ngân hàng hay thông tin
                thẻ tín dụng. Thanh toán thực hiện bằng chuyển khoản.
              </>
            ),
            zh: (
              <>
                我们<strong className="text-[#F8FAFC]">不会索取也不会保存</strong>银行卡号或信用卡信息。付款通过银行转账完成。
              </>
            ),
          })}
        </p>
        <p>
          {v(
            'Khi viết câu lệnh hoặc tải ảnh lên, vui lòng không đưa vào thông tin nhạy cảm như giấy tờ tùy thân, số tài khoản, thông tin sức khỏe hay dữ liệu riêng tư của người khác mà bạn không có quyền sử dụng.',
            'When writing prompts or uploading images, please do not include sensitive information such as identity documents, account numbers, health information or private data of others that you have no right to use.',
            '编写提示词或上传图片时，请勿包含敏感信息，例如身份证件、账号、健康信息，或你无权使用的他人隐私数据。'
          )}
        </p>
      </LegalSection>

      <LegalSection id="muc-dich" title={v('3. Mục đích và cơ sở xử lý', '3. Purposes and legal bases', '3. 处理目的与法律依据')}>
        <LegalList
          items={pick(locale, {
            en: [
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
            ],
            vi: [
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
            ],
            zh: [
              <>
                <strong className="text-[#F8FAFC]">履行合同：</strong>创建账户、处理视频任务、增加和扣除 credit、将结果交付给你。
              </>,
              <>
                <strong className="text-[#F8FAFC]">法定义务：</strong>依据越南法律保存会计和税务凭证。
              </>,
              <>
                <strong className="text-[#F8FAFC]">正当利益：</strong>保护账户、防止支付欺诈、防范系统滥用、提升服务质量。
              </>,
              <>
                <strong className="text-[#F8FAFC]">你的同意：</strong>分析类 Cookie 及非必需的个性化选项。你可以随时撤回同意。
              </>,
            ],
          })}
        />
        <OwnerNote>
          {v(
            'căn cứ xử lý dữ liệu cụ thể theo Nghị định 13/2023/NĐ-CP và cam kết bảo vệ dữ liệu cá nhân của công ty.',
            'the specific processing bases under Decree 13/2023/NĐ-CP and the company’s personal data protection commitments.',
            '依据 Nghị định 13/2023/NĐ-CP 的具体数据处理依据，以及公司对个人数据保护的承诺。'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="luu-tru" title={v('4. Lưu trữ và thời hạn', '4. Storage and retention', '4. 存储与保存期限')}>
        <p>
          {pick(locale, {
            en: (
              <>
                <strong className="text-[#F8FAFC]">Profiles and jobs</strong> are stored on Supabase’s database and authentication platform,
                protected by Row Level Security. Each person can read only their own data.
              </>
            ),
            vi: (
              <>
                <strong className="text-[#F8FAFC]">Hồ sơ và tác vụ</strong> được lưu trên nền tảng cơ sở dữ liệu và xác thực của Supabase,
                được bảo vệ bằng kiểm soát truy cập theo dòng dữ liệu (Row Level Security). Mỗi người chỉ đọc được dữ liệu của chính mình.
              </>
            ),
            zh: (
              <>
                <strong className="text-[#F8FAFC]">个人资料与任务</strong>存储在 Supabase 的数据库和身份验证平台上，并通过行级安全（Row Level Security）加以保护。每个人只能读取自己的数据。
              </>
            ),
          })}
        </p>
        <p>
          {pick(locale, {
            en: (
              <>
                <strong className="text-[#F8FAFC]">Rendered videos and reference images</strong> are stored on a separate storage server with
                strict access control. Video download links are signed links that expire after <strong className="text-[#F8FAFC]">10 minutes</strong>.
                Reference images are kept in a private store, not public.
              </>
            ),
            vi: (
              <>
                <strong className="text-[#F8FAFC]">Video kết xuất và ảnh tham chiếu</strong> được lưu trên máy chủ lưu trữ riêng biệt
                với kiểm soát quyền truy cập nghiêm ngặt. Đường dẫn tải video là liên kết có chữ ký xác thực, hết hạn sau{' '}
                <strong className="text-[#F8FAFC]">10 phút</strong>. Ảnh tham chiếu nằm trong kho riêng tư, không công khai.
              </>
            ),
            zh: (
              <>
                <strong className="text-[#F8FAFC]">已渲染的视频与参考图片</strong>存储在独立的存储服务器上，并实行严格的访问控制。视频下载链接为带签名的链接，
                <strong className="text-[#F8FAFC]">10 分钟</strong>后失效。参考图片保存在私有存储中，不对外公开。
              </>
            ),
          })}
        </p>
        <p>{v('Thời hạn lưu trữ:', 'Retention periods:', '保存期限：')}</p>
        <LegalTable
          headers={pick(locale, {
            en: ['Data type', 'Retention period'],
            vi: ['Loại dữ liệu', 'Thời hạn lưu'],
            zh: ['数据类型', '保存期限'],
          })}
          rows={pick(locale, {
            en: [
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
            ],
            vi: [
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
            ],
            zh: [
              ['账户与个人资料', '直至你申请删除账户为止，但法律规定必须保留的数据除外'],
              ['订单与交易', <>按会计凭证的保存期限执行。<OwnerNote>保存年限。</OwnerNote></>],
              [
                '已渲染的视频',
                <>在你的账户存续期间，并依照系统的存储政策。<OwnerNote>视频被自动删除前的保存天数。</OwnerNote></>,
              ],
              ['参考图片', <>与对应任务关联。<OwnerNote>上传图片被删除前的保存期限。</OwnerNote></>],
              [
                '技术日志',
                <>仅在安全防护和故障排查所需的期间内保留。<OwnerNote>保存天数。</OwnerNote></>,
              ],
            ],
          })}
        />
      </LegalSection>

      <LegalSection id="chia-se" title={v('5. Chia sẻ với bên thứ ba', '5. Sharing with third parties', '5. 与第三方共享')}>
        <p>
          {pick(locale, {
            en: (
              <>
                {BRAND.name} <strong className="text-[#F8FAFC]">does not sell or rent</strong> personal data. We only transfer the minimum data
                to the technical partners needed to complete the service:
              </>
            ),
            vi: (
              <>
                {BRAND.name} <strong className="text-[#F8FAFC]">không bán và không cho thuê</strong> dữ liệu cá nhân. Chúng tôi chỉ
                chuyển dữ liệu tối thiểu cho các đối tác kỹ thuật cần thiết để hoàn tất dịch vụ:
              </>
            ),
            zh: (
              <>
                {BRAND.name} <strong className="text-[#F8FAFC]">不出售也不出租</strong>个人数据。我们仅会将完成服务所必需的最少数据，提供给相关技术合作伙伴：
              </>
            ),
          })}
        </p>
        <LegalTable
          headers={pick(locale, {
            en: ['Partner', 'Purpose', 'Data transferred'],
            vi: ['Đối tác', 'Mục đích', 'Dữ liệu được chuyển'],
            zh: ['合作伙伴', '用途', '传输的数据'],
          })}
          rows={pick(locale, {
            en: [
              ['SePay', 'Verifying bank transfer transactions', 'Transaction code, amount, transfer note'],
              ['Supabase', 'Sign-in and database', 'Email, profile, job history'],
              ['GPU clusters and AI model providers', 'Rendering videos', 'Prompts, reference images, video parameters'],
              ['Transactional email service', 'Sending sign-in and account notification emails', 'Recipient email, notification content'],
              ['Google (Tag Manager, Analytics)', 'Measuring website use, only with your consent', 'Anonymised page-view events'],
            ],
            vi: [
              ['SePay', 'Xác thực giao dịch chuyển khoản ngân hàng', 'Mã giao dịch, số tiền, nội dung chuyển khoản'],
              ['Supabase', 'Đăng nhập và cơ sở dữ liệu', 'Email, hồ sơ, lịch sử tác vụ'],
              ['Cụm GPU và nhà cung cấp mô hình AI', 'Kết xuất video', 'Câu lệnh, ảnh tham chiếu, thông số video'],
              ['Dịch vụ gửi email giao dịch', 'Gửi email xác thực và thông báo tài khoản', 'Email nhận, nội dung thông báo'],
              ['Google (Tag Manager, Analytics)', 'Đo lường sử dụng website, chỉ khi bạn đồng ý', 'Sự kiện truy cập đã ẩn danh'],
            ],
            zh: [
              ['SePay', '验证银行转账交易', '交易编号、金额、转账备注'],
              ['Supabase', '登录与数据库', '邮箱、个人资料、任务历史'],
              ['GPU 集群及 AI 模型提供方', '渲染视频', '提示词、参考图片、视频参数'],
              ['交易类邮件服务', '发送登录验证及账户通知邮件', '收件邮箱、通知内容'],
              ['Google（Tag Manager、Analytics）', '衡量网站使用情况，仅在你同意时进行', '已匿名化的页面浏览事件'],
            ],
          })}
        />
        <p>
          {v(
            'Các đối tác chỉ được xử lý dữ liệu theo hướng dẫn của chúng tôi và không được dùng cho mục đích khác.',
            'Partners may only process data on our instructions and may not use it for any other purpose.',
            '合作伙伴仅可按照我们的指示处理数据，不得将数据用于其他任何目的。'
          )}
        </p>
        <OwnerNote>
          {v(
            'thông tin đơn vị lưu trữ dữ liệu tại Việt Nam nếu có yêu cầu lưu trữ nội địa; danh sách đối tác xử lý dữ liệu cập nhật.',
            'details of a domestic data storage provider in Vietnam if local storage is required; an up-to-date list of data processors.',
            '如需境内存储，则为越南境内的数据存储服务提供方的信息；以及最新的数据处理合作伙伴名单。'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="cookie" title={v('6. Cookie và phân tích', '6. Cookies and analytics', '6. Cookie 与分析')}>
        <LegalTable
          headers={pick(locale, {
            en: ['Cookie or storage', 'Type', 'Required?', 'Purpose'],
            vi: ['Cookie hoặc lưu trữ', 'Loại', 'Bắt buộc?', 'Mục đích'],
            zh: ['Cookie 或存储', '类型', '是否必需？', '用途'],
          })}
          rows={pick(locale, {
            en: [
              ['Supabase sign-in session', 'Cookie', 'Yes', 'Keeps you securely signed in between visits'],
              ['sn_cookie_consent', 'Browser storage', 'Yes', 'Remembers your cookie choice'],
              ['Google Tag Manager and Analytics', 'Analytics cookies', 'No', 'Enabled only when you accept on the cookie banner'],
            ],
            vi: [
              ['Phiên đăng nhập Supabase', 'Cookie', 'Có', 'Giữ bạn đăng nhập an toàn giữa các lần truy cập'],
              ['sn_cookie_consent', 'Bộ nhớ trình duyệt', 'Có', 'Ghi nhớ lựa chọn cookie của bạn'],
              ['Google Tag Manager và Analytics', 'Cookie phân tích', 'Không', 'Chỉ được bật khi bạn chấp nhận trên banner cookie'],
            ],
            zh: [
              ['Supabase 登录会话', 'Cookie', '是', '在两次访问之间安全地保持你的登录状态'],
              ['sn_cookie_consent', '浏览器存储', '是', '记住你的 Cookie 选择'],
              ['Google Tag Manager 与 Analytics', '分析类 Cookie', '否', '仅当你在 Cookie 横幅中接受时才启用'],
            ],
          })}
        />
        <p>
          {pick(locale, {
            en: (
              <>
                We use Google Consent Mode v2. If you decline, analytics cookies are not enabled. Advertising cookies are always off, so we do
                not use your data to personalise advertising. You can change your choice at any time in{' '}
                <Link href="/settings" className="text-[#FF9F1C] hover:underline">Settings</Link>, under the analytics cookie choice section.
              </>
            ),
            vi: (
              <>
                Chúng tôi dùng Google Consent Mode v2. Nếu bạn từ chối, cookie phân tích không được bật. Cookie quảng cáo
                luôn ở trạng thái tắt, nên chúng tôi không dùng dữ liệu của bạn để cá nhân hóa quảng cáo. Bạn có thể đổi lựa chọn bất cứ lúc nào
                trong mục <Link href="/settings" className="text-[#FF9F1C] hover:underline">Cài đặt</Link>, phần Lựa chọn cookie phân tích.
              </>
            ),
            zh: (
              <>
                我们使用 Google Consent Mode v2。如果你拒绝，分析类 Cookie 将不会启用。广告类 Cookie 始终处于关闭状态，因此我们不会利用你的数据进行广告个性化。你可以随时在
                <Link href="/settings" className="text-[#FF9F1C] hover:underline">设置</Link>中“分析 Cookie 选项”部分更改你的选择。
              </>
            ),
          })}
        </p>
      </LegalSection>

      <LegalSection id="quyen" title={v('7. Quyền của bạn', '7. Your rights', '7. 你的权利')}>
        <p>{v('Bạn có quyền:', 'You have the right to:', '你享有以下权利：')}</p>
        <LegalList
          items={pick(locale, {
            en: [
              <><strong className="text-[#F8FAFC]">Access:</strong> view your profile, balance and job history directly on the Profile page.</>,
              <><strong className="text-[#F8FAFC]">Rectify:</strong> change your display name, bio, creative field and avatar colour on the Profile page; change video defaults in Settings.</>,
              <><strong className="text-[#F8FAFC]">Delete:</strong> request deletion of your account and personal data, except data we are legally required to keep.</>,
              <><strong className="text-[#F8FAFC]">Withdraw consent:</strong> reset your cookie choice in Settings at any time.</>,
              <><strong className="text-[#F8FAFC]">Object or restrict</strong> certain processing, and <strong className="text-[#F8FAFC]">complain</strong> to the competent authority.</>,
            ],
            vi: [
              <><strong className="text-[#F8FAFC]">Truy cập:</strong> xem hồ sơ, số dư, lịch sử tác vụ ngay trong trang Hồ sơ.</>,
              <><strong className="text-[#F8FAFC]">Chỉnh sửa:</strong> đổi tên hiển thị, giới thiệu, lĩnh vực và màu avatar trong trang Hồ sơ; đổi mặc định video trong Cài đặt.</>,
              <><strong className="text-[#F8FAFC]">Xóa:</strong> yêu cầu xóa tài khoản và dữ liệu cá nhân, trừ dữ liệu chúng tôi buộc phải giữ theo pháp luật.</>,
              <><strong className="text-[#F8FAFC]">Rút lại đồng ý:</strong> đặt lại lựa chọn cookie trong Cài đặt bất cứ lúc nào.</>,
              <><strong className="text-[#F8FAFC]">Phản đối hoặc hạn chế</strong> một số cách xử lý dữ liệu, và <strong className="text-[#F8FAFC]">khiếu nại</strong> với cơ quan có thẩm quyền.</>,
            ],
            zh: [
              <><strong className="text-[#F8FAFC]">访问：</strong>直接在个人资料页面查看你的资料、余额和任务历史。</>,
              <><strong className="text-[#F8FAFC]">更正：</strong>在个人资料页面更改显示名称、简介、创作领域和头像颜色；在设置中更改视频默认选项。</>,
              <><strong className="text-[#F8FAFC]">删除：</strong>申请删除你的账户及个人数据，但法律要求我们保留的数据除外。</>,
              <><strong className="text-[#F8FAFC]">撤回同意：</strong>随时在设置中重置你的 Cookie 选择。</>,
              <><strong className="text-[#F8FAFC]">反对或限制</strong>某些数据处理方式，并向主管机关<strong className="text-[#F8FAFC]">投诉</strong>。</>,
            ],
          })}
        />
        <p>
          {pick(locale, {
            en: (
              <>
                To exercise these rights, click <strong className="text-[#F8FAFC]">Send request</strong> in Settings, or email{' '}
                <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a> from the same email
                address you sign in with. We verify the sender’s rights before processing, to avoid disclosing data to someone else.
              </>
            ),
            vi: (
              <>
                Để thực hiện quyền, bấm <strong className="text-[#F8FAFC]">Gửi yêu cầu</strong> trong mục Cài đặt, hoặc gửi email tới{' '}
                <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a>{' '}
                từ đúng địa chỉ email đăng nhập. Chúng tôi xác minh quyền của người gửi trước khi xử lý để tránh lộ dữ liệu cho người khác.
              </>
            ),
            zh: (
              <>
                如需行使上述权利，请在设置中点击<strong className="text-[#F8FAFC]">发送请求</strong>，或使用与登录时相同的邮箱地址，发送邮件至{' '}
                <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a>。我们会在处理前核实申请人的权利，以避免向他人泄露数据。
              </>
            ),
          })}
        </p>
        <OwnerNote>
          {v(
            'thời gian phản hồi yêu cầu và thời gian hoàn tất việc xóa dữ liệu sau khi tài khoản bị xóa.',
            'response time for requests, and the time needed to complete data deletion after an account is deleted.',
            '答复请求的时限，以及账户删除后完成数据删除所需的时间。'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="bao-mat" title={v('8. Bảo mật kỹ thuật', '8. Technical security', '8. 技术安全')}>
        <p>
          {pick(locale, {
            en: (
              <>
                We apply several layers of protection: the website works only over HTTPS, uses HSTS, prevents the page from being embedded in
                other websites, limits the rate of sensitive actions, and keeps the database’s administrative key only on the server. Details are
                on the{' '}
                <Link href="/security" className="text-[#FF9F1C] hover:underline">Security page</Link>.
              </>
            ),
            vi: (
              <>
                Chúng tôi áp dụng nhiều lớp bảo vệ: website chỉ hoạt động qua HTTPS, bật HSTS, chống nhúng trang vào website khác,
                giới hạn tần suất thao tác nhạy cảm và khóa dịch vụ của cơ sở dữ liệu chỉ tồn tại trên máy chủ. Chi tiết xem tại{' '}
                <Link href="/security" className="text-[#FF9F1C] hover:underline">trang Bảo mật</Link>.
              </>
            ),
            zh: (
              <>
                我们采取多层防护措施：网站仅通过 HTTPS 提供服务，启用 HSTS，防止页面被嵌入其他网站，限制敏感操作的频率，并且数据库的服务密钥仅保存在服务器上。详情请见
                <Link href="/security" className="text-[#FF9F1C] hover:underline">安全页面</Link>。
              </>
            ),
          })}
        </p>
        <p>
          {pick(locale, {
            en: (
              <>
                No system is absolutely secure. If we detect an incident that may affect your data, we will notify you and guide you through the
                steps to take. Vulnerabilities can be reported via the address published at{' '}
                <code className="text-[#CBD5E1]">/.well-known/security.txt</code>.
              </>
            ),
            vi: (
              <>
                Không có hệ thống nào an toàn tuyệt đối. Nếu phát hiện sự cố có thể ảnh hưởng đến dữ liệu của bạn, chúng tôi sẽ thông báo
                và hướng dẫn bạn các bước cần làm. Lỗ hổng có thể báo cáo qua địa chỉ công bố tại <code className="text-[#CBD5E1]">/.well-known/security.txt</code>.
              </>
            ),
            zh: (
              <>
                没有任何系统是绝对安全的。如果我们发现可能影响你数据的安全事件，将通知你并指导你需要采取的步骤。安全漏洞可通过{' '}
                <code className="text-[#CBD5E1]">/.well-known/security.txt</code> 中公布的地址报告。
              </>
            ),
          })}
        </p>
      </LegalSection>

      <LegalSection id="tre-em" title={v('9. Người dùng dưới 18 tuổi', '9. Users under 18', '9. 18 岁以下用户')}>
        <p>
          {v(
            'Dịch vụ dành cho người từ đủ 18 tuổi, hoặc người dưới 18 tuổi đã có sự đồng ý của cha mẹ hoặc người giám hộ. Nếu chúng tôi phát hiện tài khoản được tạo mà không đủ điều kiện, chúng tôi có thể khóa tài khoản và xóa dữ liệu liên quan.',
            'The service is intended for people aged 18 or older, or for people under 18 who have the consent of a parent or guardian. If we find that an account was created without meeting these conditions, we may suspend the account and delete related data.',
            '本服务面向年满 18 周岁的人士，或已获得父母或监护人同意的未满 18 周岁人士。如果我们发现账户在不符合条件的情况下被创建，我们可能会暂停该账户并删除相关数据。'
          )}
        </p>
      </LegalSection>

      <LegalSection id="thay-doi" title={v('10. Thay đổi và liên hệ', '10. Changes and contact', '10. 变更与联系')}>
        <p>
          {v(
            'Khi chính sách thay đổi, chúng tôi cập nhật ngày ở đầu trang và thông báo trên website với những thay đổi quan trọng. Tiếp tục sử dụng dịch vụ sau khi thay đổi có hiệu lực đồng nghĩa với việc bạn chấp nhận nội dung mới.',
            'When the policy changes, we update the date at the top of the page and notify you on the website of important changes. Continuing to use the service after changes take effect means you accept the new content.',
            '政策变更时，我们会更新页面顶部的日期，并就重要变更在网站上发布通知。变更生效后继续使用本服务，即表示你接受新的内容。'
          )}
        </p>
        <LegalList
          items={pick(locale, {
            en: [
              <>Email: <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a></>,
              <>Hotline: {BRAND.hotline} (8:00 – 20:00)</>,
              <>Address: {BRAND.address}</>,
            ],
            vi: [
              <>Email: <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a></>,
              <>Hotline: {BRAND.hotline} (8:00 – 20:00)</>,
              <>Địa chỉ: {BRAND.address}</>,
            ],
            zh: [
              <>邮箱：<a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a></>,
              <>热线：{BRAND.hotline}（8:00 – 20:00）</>,
              <>地址：{BRAND.address}</>,
            ],
          })}
        />
      </LegalSection>
    </LegalLayout>
  );
}
