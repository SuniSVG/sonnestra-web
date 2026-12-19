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
  return pageSeo('refund', await getLocale());
}

export default async function RefundPage() {
  const locale = await getLocale();
  const v = (vi: string, e: string, z?: string) => pick(locale, { en: e, vi: vi, zh: z ?? e });

  const TOC: LegalTocItem[] = [
    { id: 'tu-dong', title: v('1. Hoàn credit tự động', '1. Automatic credit refunds', '1. 任务失败自动退还 credit') },
    { id: 'khong-hoan', title: v('2. Trường hợp không hoàn credit', '2. When credits are not refunded', '2. 不予退还 credit 的情况') },
    { id: 'hoan-vnd', title: v('3. Hoàn tiền VND', '3. VND refunds', '3. 退还越南盾') },
    { id: 'giao-dich-loi', title: v('4. Chuyển khoản sai hoặc chưa khớp', '4. Incorrect or unmatched transfers', '4. 转账错误或未匹配') },
    { id: 'khieu-nai', title: v('5. Khiếu nại và hỗ trợ', '5. Complaints and support', '5. 投诉与支持') },
  ];

  const mail = (
    <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">
      {BRAND.supportEmail}
    </a>
  );

  return (
    <LegalLayout
      path="/refund"
      origin={siteOrigin()}
      badge={v('Quyền lợi khách hàng', 'Customer rights', '客户权益')}
      title={v('Chính sách Hoàn tiền & Bảo lưu Credit', 'Refund & Credit Reservation Policy', '退款与 Credit 保留政策')}
      updated={v('Tháng 11 năm 2026', 'November 2026', '2026 年 11 月')}
      toc={TOC}
      intro={
        pick(locale, {
          en: (
            <p>
              This policy explains when credits are refunded automatically, when you can request a refund to your bank account, and how to
              file a complaint. For other conditions, see the{' '}
              <Link href="/terms" className="text-[#FF9F1C] hover:underline">Terms of Service</Link>.
            </p>
          ),
          vi: (
            <p>
              Chính sách này quy định khi nào credit được hoàn tự động, khi nào bạn có thể yêu cầu hoàn tiền về tài khoản ngân hàng và
              cách gửi khiếu nại. Các điều kiện khác xem tại{' '}
              <Link href="/terms" className="text-[#FF9F1C] hover:underline">Điều khoản dịch vụ</Link>.
            </p>
          ),
          zh: (
            <p>
              本政策说明 credit 在哪些情况下会自动退还、何时可申请退款至银行账户，以及如何提交投诉。其他条件请参阅{' '}
              <Link href="/terms" className="text-[#FF9F1C] hover:underline">服务条款</Link>。
            </p>
          ),
        })
      }
    >
      <LegalSection id="tu-dong" title={v('1. Hoàn credit tự động khi tác vụ thất bại', '1. Automatic credit refund when a job fails', '1. 任务失败时自动退还 credit')}>
        <p>
          {pick(locale, {
            en: (
              <>
                If a video job hits a technical error during GPU rendering, or exceeds the time limit (timeout), the system automatically
                refunds <strong className="text-[#F8FAFC]">100% of the credits</strong> deducted for that job to your balance. You do not
                need to submit a request.
              </>
            ),
            vi: (
              <>
                Nếu tác vụ tạo video gặp lỗi kỹ thuật trong quá trình xử lý GPU, hoặc bị quá thời gian chờ (timeout), hệ thống tự động hoàn{' '}
                <strong className="text-[#F8FAFC]">100% số credit đã trừ</strong> của tác vụ đó về số dư của bạn. Bạn không cần gửi yêu cầu.
              </>
            ),
            zh: (
              <>
                如果视频生成任务在 GPU 渲染过程中出现技术错误，或超过时间限制（超时），系统会自动将该任务扣除的{' '}
                <strong className="text-[#F8FAFC]">100% credit</strong> 退回你的余额。你无需提交申请。
              </>
            ),
          })}
        </p>
        <LegalTable
          headers={[v('Tình huống', 'Situation', '情况'), v('Kết quả', 'Result', '结果'), v('Trạng thái hiển thị', 'Status shown', '显示状态')]}
          rows={
            pick(locale, {
              en: [
                ['Technical error during rendering', '100% credits refunded automatically', 'Error, then "Credits refunded"'],
                ['Job exceeds the time limit (timeout)', '100% credits refunded automatically', '"Credits refunded"'],
                ['Job stopped by the system due to an infrastructure error', '100% credits refunded automatically', '"Credits refunded"'],
              ],
              vi: [
                ['Lỗi kỹ thuật trong quá trình kết xuất', 'Hoàn 100% credit tự động', 'Lỗi, sau đó "Đã hoàn credit"'],
                ['Tác vụ quá thời gian chờ (timeout)', 'Hoàn 100% credit tự động', '"Đã hoàn credit"'],
                ['Tác vụ bị hệ thống dừng vì lỗi hạ tầng', 'Hoàn 100% credit tự động', '"Đã hoàn credit"'],
              ],
              zh: [
                ['渲染过程中出现技术错误', '自动退还 100% credit', '显示错误，随后显示“已退还 credit”'],
                ['任务超过时间限制（超时）', '自动退还 100% credit', '“已退还 credit”'],
                ['任务因基础设施错误被系统停止', '自动退还 100% credit', '“已退还 credit”'],
              ],
            })
          }
        />
        <p>
          {pick(locale, {
            en: (
              <>
                Credits are refunded right after the system records the error. You can check your balance and job status on the{' '}
                <Link href="/profile" className="text-[#FF9F1C] hover:underline">Profile</Link> or{' '}
                <Link href="/dashboard" className="text-[#FF9F1C] hover:underline">Dashboard</Link> page.
              </>
            ),
            vi: (
              <>
                Credit được hoàn ngay sau khi hệ thống ghi nhận lỗi. Bạn có thể kiểm tra số dư và trạng thái tác vụ trong trang{' '}
                <Link href="/profile" className="text-[#FF9F1C] hover:underline">Hồ sơ</Link> hoặc{' '}
                <Link href="/dashboard" className="text-[#FF9F1C] hover:underline">Bảng điều khiển</Link>.
              </>
            ),
            zh: (
              <>
                系统记录错误后，credit 会立即退还。你可以在{' '}
                <Link href="/profile" className="text-[#FF9F1C] hover:underline">个人资料</Link> 或{' '}
                <Link href="/dashboard" className="text-[#FF9F1C] hover:underline">控制面板</Link> 页面查看余额和任务状态。
              </>
            ),
          })}
        </p>
      </LegalSection>

      <LegalSection id="khong-hoan" title={v('2. Trường hợp không hoàn credit', '2. When credits are not refunded', '2. 不予退还 credit 的情况')}>
        <p>{v('Credit không được hoàn tự động trong các trường hợp sau:', 'Credits are not refunded automatically in the following cases:', '以下情况下，credit 不会自动退还：')}</p>
        <LegalList
          items={
            pick(locale, {
              en: [
                'The job completed with the settings you chose, even if you do not like the style or content of the video. This is a property of the AI model, not a technical error.',
                'The job was blocked for violating the AI Content Standards.',
                'Your account was suspended or terminated for violating the Terms of Service.',
              ],
              vi: [
                'Tác vụ đã hoàn thành đúng thông số bạn chọn, dù bạn không thích phong cách hoặc nội dung của video. Đây là đặc tính của mô hình AI, không phải lỗi kỹ thuật.',
                'Tác vụ bị chặn vì vi phạm Tiêu chuẩn nội dung AI.',
                'Tài khoản bị tạm khóa hoặc chấm dứt do vi phạm Điều khoản dịch vụ.',
              ],
              zh: [
                '任务已按你选择的参数完成，即使你不喜欢视频的风格或内容。这是 AI 模型的特性，不属于技术错误。',
                '任务因违反 AI 内容标准而被拦截。',
                '账户因违反服务条款而被暂停或终止。',
              ],
            })
          }
        />
        <p>
          {pick(locale, {
            en: (
              <>
                If a video completes but has a clear problem (for example severe image corruption, wrong settings applied, or credits
                deducted incorrectly), use the <strong className="text-[#F8FAFC]">Report</strong> button on the job detail page so we can
                review it.
              </>
            ),
            vi: (
              <>
                Nếu video hoàn thành nhưng có lỗi rõ ràng (ví dụ hình ảnh hỏng nghiêm trọng, sai thông số đã chọn, hoặc bị trừ credit không đúng),
                hãy dùng nút <strong className="text-[#F8FAFC]">Báo lỗi</strong> tại trang chi tiết tác vụ để chúng tôi xem xét.
              </>
            ),
            zh: (
              <>
                如果视频已完成但存在明显问题（例如严重的画面损坏、应用了错误的参数，或 credit 被错误扣除），请在任务详情页使用{' '}
                <strong className="text-[#F8FAFC]">举报</strong> 按钮，以便我们审核。
              </>
            ),
          })}
        </p>
        <OwnerNote>
          {v(
            'tiêu chí xét hoàn credit cho video có lỗi chất lượng và quy định hoàn credit khi bạn tự hủy tác vụ đã bắt đầu xử lý.',
            'criteria for crediting videos with quality defects, and the rule for refunds when a user cancels a job that has already started processing.',
            '质量有缺陷的视频的 credit 补偿标准，以及用户在任务已开始处理后取消时的退款规则。'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="hoan-vnd" title={v('3. Hoàn tiền VND vào tài khoản ngân hàng', '3. VND refund to your bank account', '3. 退还越南盾至银行账户')}>
        <p>
          {pick(locale, {
            en: (
              <>
                For credit packages you bought but have <strong className="text-[#F8FAFC]">not used</strong>, you may request a refund to your
                bank account within <strong className="text-[#F8FAFC]">07 days</strong> of the payment date.
              </>
            ),
            vi: (
              <>
                Với gói credit đã mua nhưng <strong className="text-[#F8FAFC]">chưa sử dụng</strong>, bạn có thể yêu cầu hoàn tiền về tài khoản ngân hàng
                trong vòng <strong className="text-[#F8FAFC]">07 ngày</strong> kể từ ngày thanh toán đơn hàng.
              </>
            ),
            zh: (
              <>
                对于已购买但<strong className="text-[#F8FAFC]">未使用</strong>的 credit 套餐，你可以在付款之日起{' '}
                <strong className="text-[#F8FAFC]">07 天</strong> 内申请退还至银行账户。
              </>
            ),
          })}
        </p>
        <LegalTable
          headers={[v('Điều kiện', 'Condition', '条件'), v('Ghi chú', 'Notes', '备注')]}
          rows={
            pick(locale, {
              en: [
                ['Request deadline', '07 days from payment, counted from when the order is confirmed'],
                ['Credit condition', 'Applies only to credits not used for any job. Partially used credits are not refundable'],
                ['Information required', 'Order ID, sign-in email, name of the bank account holder receiving the money, account number'],
                ['Processing fee', <>May deduct bank or payment gateway fees. <OwnerNote>specific fee amount.</OwnerNote></>],
                ['Processing time', <>After verification, the money is transferred within the expected timeframe. <OwnerNote>committed number of business days.</OwnerNote></>],
              ],
              vi: [
                ['Thời hạn yêu cầu', '07 ngày kể từ ngày thanh toán, tính theo thời điểm đơn hàng được xác nhận'],
                ['Điều kiện credit', 'Chỉ áp dụng cho credit chưa dùng cho bất kỳ tác vụ nào. Credit đã dùng một phần không được hoàn tiền'],
                ['Thông tin cần gửi', 'Mã đơn hàng, email đăng nhập, tên chủ tài khoản ngân hàng nhận tiền, số tài khoản'],
                ['Phí xử lý', <>Có thể khấu trừ phí ngân hàng hoặc phí cổng thanh toán. <OwnerNote>mức phí cụ thể.</OwnerNote></>],
                ['Thời gian xử lý', <>Sau khi xác minh, tiền được chuyển trong khoảng thời gian dự kiến. <OwnerNote>số ngày làm việc cam kết.</OwnerNote></>],
              ],
              zh: [
                ['申请期限', '自付款之日起 07 天内，从订单确认时开始计算'],
                ['credit 条件', '仅适用于未用于任何任务的 credit。已部分使用的 credit 不予退款'],
                ['所需信息', '订单编号、登录邮箱、收款银行账户的户主姓名、账号'],
                ['手续费', <>可能扣除银行或支付网关手续费。<OwnerNote>具体费用金额。</OwnerNote></>],
                ['处理时间', <>核实后，款项将在预计时间内转出。<OwnerNote>承诺的工作日天数。</OwnerNote></>],
              ],
            })
          }
        />
        <p>
          {pick(locale, {
            en: <>Send your request to {mail} from the sign-in email address, including the information above.</>,
            vi: <>Gửi yêu cầu tới {mail} từ đúng email đăng nhập, kèm thông tin trên.</>,
            zh: <>请使用登录邮箱，将申请连同以上信息发送至 {mail}。</>,
          })}
        </p>
      </LegalSection>

      <LegalSection id="giao-dich-loi" title={v('4. Chuyển khoản sai hoặc chưa khớp', '4. Incorrect or unmatched transfers', '4. 转账错误或未匹配')}>
        <p>
          {v(
            'Giao dịch chuyển khoản thiếu hoặc sai nội dung có thể chưa được cộng credit ngay. Chúng tôi đối soát thủ công các giao dịch này. Để được xử lý nhanh, hãy gửi:',
            'Transfers with a missing or incorrect reference may not be credited right away. We reconcile these transfers manually. To speed things up, please send:',
            '转账金额缺失或附言错误的，credit 可能不会立即到账。我们会人工对账这些转账。为便于快速处理，请提供：'
          )}
        </p>
        <LegalList
          items={
            pick(locale, {
              en: [
                'A screenshot of the receipt or bank statement showing the amount, time and transfer reference.',
                'The order ID or the credit package you wanted to top up.',
                'The sign-in email of the account that should receive the credits.',
              ],
              vi: [
                'Ảnh chụp biên lai hoặc sao kê giao dịch, có thể hiện số tiền, thời gian và nội dung chuyển khoản.',
                'Mã đơn hàng hoặc gói credit bạn muốn nạp.',
                'Email đăng nhập của tài khoản cần cộng credit.',
              ],
              zh: [
                '收据或银行流水截图，需显示金额、时间和转账附言。',
                '订单编号或你要充值的 credit 套餐。',
                '应接收 credit 的账户登录邮箱。',
              ],
            })
          }
        />
        <p>
          {v(
            'Sau khi giao dịch được khớp với đơn hàng, credit được cộng vào tài khoản đúng người. Chúng tôi không cộng credit cho giao dịch không xác minh được chủ tài khoản đặt đơn.',
            'Once the transfer is matched to the order, credits are added to the correct account. We do not credit transfers whose sender cannot be verified as the account that placed the order.',
            '交易与订单匹配后，credit 会计入正确的账户。无法核实下单人身份的转账，我们不会计入 credit。'
          )}
        </p>
      </LegalSection>

      <LegalSection id="khieu-nai" title={v('5. Khiếu nại và hỗ trợ', '5. Complaints and support', '5. 投诉与支持')}>
        <p>
          {pick(locale, {
            en: (
              <>
                If you notice a quality issue or an incorrect credit deduction, click <strong className="text-[#F8FAFC]">Report</strong> on the
                video detail page, or email {mail} with your order or job ID. We reply within{' '}
                <strong className="text-[#F8FAFC]">24 business hours</strong>.
              </>
            ),
            vi: (
              <>
                Khi phát hiện sự cố chất lượng hoặc trừ credit không chính xác, bạn có thể bấm <strong className="text-[#F8FAFC]">Báo lỗi</strong> tại trang
                chi tiết video, hoặc gửi email tới {mail} kèm mã đơn hàng hoặc mã tác vụ. Chúng tôi phản hồi trong vòng{' '}
                <strong className="text-[#F8FAFC]">24 giờ làm việc</strong>.
              </>
            ),
            zh: (
              <>
                如果你发现质量问题或 credit 扣除不正确，可以在视频详情页点击{' '}
                <strong className="text-[#F8FAFC]">举报</strong>，或将订单编号或任务编号发送至 {mail}。我们会在{' '}
                <strong className="text-[#F8FAFC]">24 个工作小时</strong>内回复。
              </>
            ),
          })}
        </p>
        <p>
          {pick(locale, {
            en: `Support hotline: ${BRAND.hotline} (8:00 – 20:00). If you disagree with the review result, you may send additional feedback with evidence and we will review it again.`,
            vi: `Hotline hỗ trợ: ${BRAND.hotline} (8:00 – 20:00). Nếu không đồng ý với kết quả xem xét, bạn có thể gửi phản hồi bổ sung kèm bằng chứng và chúng tôi sẽ xem xét lại.`,
            zh: `支持热线：${BRAND.hotline}（8:00 – 20:00）。如果你不同意审核结果，可以提交附有证据的补充反馈，我们将重新审核。`,
          })}
        </p>
        <OwnerNote>
          {v(
            'thời hạn cam kết hoàn tiền vào tài khoản ngân hàng của khách (ví dụ 3–5 ngày làm việc) và quy trình xem xét lại khi khách không đồng ý.',
            'committed refund timeframe to the customer’s bank account (for example 3–5 business days) and the re-review process when a customer disagrees.',
            '向客户银行账户退款的承诺时限（例如 3–5 个工作日），以及客户不同意时的复审流程。'
          )}
        </OwnerNote>
      </LegalSection>
    </LegalLayout>
  );
}
