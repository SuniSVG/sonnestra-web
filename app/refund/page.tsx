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
    title: en
      ? `Refund & Credit Reservation Policy - ${BRAND.name}`
      : `Chính sách Hoàn tiền & Bảo lưu Credit - ${BRAND.name}`,
    description: en
      ? 'Automatic credit refunds when a job fails, VND refund conditions, handling of unmatched transfers and the complaint process at SONNESTRA.'
      : 'Hoàn credit tự động khi tác vụ lỗi, điều kiện hoàn tiền VND, cách xử lý giao dịch chưa khớp và quy trình khiếu nại tại SONNESTRA.',
  }, '/refund', en);
}

export default async function RefundPage() {
  const en = (await getLocale()) === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);

  const TOC: LegalTocItem[] = [
    { id: 'tu-dong', title: v('1. Hoàn credit tự động', '1. Automatic credit refunds') },
    { id: 'khong-hoan', title: v('2. Trường hợp không hoàn credit', '2. When credits are not refunded') },
    { id: 'hoan-vnd', title: v('3. Hoàn tiền VND', '3. VND refunds') },
    { id: 'giao-dich-loi', title: v('4. Chuyển khoản sai hoặc chưa khớp', '4. Incorrect or unmatched transfers') },
    { id: 'khieu-nai', title: v('5. Khiếu nại và hỗ trợ', '5. Complaints and support') },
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
      badge={v('Quyền lợi khách hàng', 'Customer rights')}
      title={v('Chính sách Hoàn tiền & Bảo lưu Credit', 'Refund & Credit Reservation Policy')}
      updated={v('Tháng 11 năm 2026', 'November 2026')}
      toc={TOC}
      intro={
        en ? (
          <p>
            This policy explains when credits are refunded automatically, when you can request a refund to your bank account, and how to
            file a complaint. For other conditions, see the{' '}
            <Link href="/terms" className="text-[#FF9F1C] hover:underline">Terms of Service</Link>.
          </p>
        ) : (
          <p>
            Chính sách này quy định khi nào credit được hoàn tự động, khi nào bạn có thể yêu cầu hoàn tiền về tài khoản ngân hàng và
            cách gửi khiếu nại. Các điều kiện khác xem tại{' '}
            <Link href="/terms" className="text-[#FF9F1C] hover:underline">Điều khoản dịch vụ</Link>.
          </p>
        )
      }
    >
      <LegalSection id="tu-dong" title={v('1. Hoàn credit tự động khi tác vụ thất bại', '1. Automatic credit refund when a job fails')}>
        <p>
          {en ? (
            <>
              If a video job hits a technical error during GPU rendering, or exceeds the time limit (timeout), the system automatically
              refunds <strong className="text-[#F8FAFC]">100% of the credits</strong> deducted for that job to your balance. You do not
              need to submit a request.
            </>
          ) : (
            <>
              Nếu tác vụ tạo video gặp lỗi kỹ thuật trong quá trình xử lý GPU, hoặc bị quá thời gian chờ (timeout), hệ thống tự động hoàn{' '}
              <strong className="text-[#F8FAFC]">100% số credit đã trừ</strong> của tác vụ đó về số dư của bạn. Bạn không cần gửi yêu cầu.
            </>
          )}
        </p>
        <LegalTable
          headers={[v('Tình huống', 'Situation'), v('Kết quả', 'Result'), v('Trạng thái hiển thị', 'Status shown')]}
          rows={
            en
              ? [
                  ['Technical error during rendering', '100% credits refunded automatically', 'Error, then "Credits refunded"'],
                  ['Job exceeds the time limit (timeout)', '100% credits refunded automatically', '"Credits refunded"'],
                  ['Job stopped by the system due to an infrastructure error', '100% credits refunded automatically', '"Credits refunded"'],
                ]
              : [
                  ['Lỗi kỹ thuật trong quá trình kết xuất', 'Hoàn 100% credit tự động', 'Lỗi, sau đó "Đã hoàn credit"'],
                  ['Tác vụ quá thời gian chờ (timeout)', 'Hoàn 100% credit tự động', '"Đã hoàn credit"'],
                  ['Tác vụ bị hệ thống dừng vì lỗi hạ tầng', 'Hoàn 100% credit tự động', '"Đã hoàn credit"'],
                ]
          }
        />
        <p>
          {en ? (
            <>
              Credits are refunded right after the system records the error. You can check your balance and job status on the{' '}
              <Link href="/profile" className="text-[#FF9F1C] hover:underline">Profile</Link> or{' '}
              <Link href="/dashboard" className="text-[#FF9F1C] hover:underline">Dashboard</Link> page.
            </>
          ) : (
            <>
              Credit được hoàn ngay sau khi hệ thống ghi nhận lỗi. Bạn có thể kiểm tra số dư và trạng thái tác vụ trong trang{' '}
              <Link href="/profile" className="text-[#FF9F1C] hover:underline">Hồ sơ</Link> hoặc{' '}
              <Link href="/dashboard" className="text-[#FF9F1C] hover:underline">Bảng điều khiển</Link>.
            </>
          )}
        </p>
      </LegalSection>

      <LegalSection id="khong-hoan" title={v('2. Trường hợp không hoàn credit', '2. When credits are not refunded')}>
        <p>{v('Credit không được hoàn tự động trong các trường hợp sau:', 'Credits are not refunded automatically in the following cases:')}</p>
        <LegalList
          items={
            en
              ? [
                  'The job completed with the settings you chose, even if you do not like the style or content of the video. This is a property of the AI model, not a technical error.',
                  'The job was blocked for violating the AI Content Standards.',
                  'Your account was suspended or terminated for violating the Terms of Service.',
                ]
              : [
                  'Tác vụ đã hoàn thành đúng thông số bạn chọn, dù bạn không thích phong cách hoặc nội dung của video. Đây là đặc tính của mô hình AI, không phải lỗi kỹ thuật.',
                  'Tác vụ bị chặn vì vi phạm Tiêu chuẩn nội dung AI.',
                  'Tài khoản bị tạm khóa hoặc chấm dứt do vi phạm Điều khoản dịch vụ.',
                ]
          }
        />
        <p>
          {en ? (
            <>
              If a video completes but has a clear problem (for example severe image corruption, wrong settings applied, or credits
              deducted incorrectly), use the <strong className="text-[#F8FAFC]">Report</strong> button on the job detail page so we can
              review it.
            </>
          ) : (
            <>
              Nếu video hoàn thành nhưng có lỗi rõ ràng (ví dụ hình ảnh hỏng nghiêm trọng, sai thông số đã chọn, hoặc bị trừ credit không đúng),
              hãy dùng nút <strong className="text-[#F8FAFC]">Báo lỗi</strong> tại trang chi tiết tác vụ để chúng tôi xem xét.
            </>
          )}
        </p>
        <OwnerNote>
          {v(
            'tiêu chí xét hoàn credit cho video có lỗi chất lượng và quy định hoàn credit khi bạn tự hủy tác vụ đã bắt đầu xử lý.',
            'criteria for crediting videos with quality defects, and the rule for refunds when a user cancels a job that has already started processing.'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="hoan-vnd" title={v('3. Hoàn tiền VND vào tài khoản ngân hàng', '3. VND refund to your bank account')}>
        <p>
          {en ? (
            <>
              For credit packages you bought but have <strong className="text-[#F8FAFC]">not used</strong>, you may request a refund to your
              bank account within <strong className="text-[#F8FAFC]">07 days</strong> of the payment date.
            </>
          ) : (
            <>
              Với gói credit đã mua nhưng <strong className="text-[#F8FAFC]">chưa sử dụng</strong>, bạn có thể yêu cầu hoàn tiền về tài khoản ngân hàng
              trong vòng <strong className="text-[#F8FAFC]">07 ngày</strong> kể từ ngày thanh toán đơn hàng.
            </>
          )}
        </p>
        <LegalTable
          headers={[v('Điều kiện', 'Condition'), v('Ghi chú', 'Notes')]}
          rows={
            en
              ? [
                  ['Request deadline', '07 days from payment, counted from when the order is confirmed'],
                  ['Credit condition', 'Applies only to credits not used for any job. Partially used credits are not refundable'],
                  ['Information required', 'Order ID, sign-in email, name of the bank account holder receiving the money, account number'],
                  [
                    'Processing fee',
                    <>May deduct bank or payment gateway fees. <OwnerNote>specific fee amount.</OwnerNote></>,
                  ],
                  [
                    'Processing time',
                    <>After verification, the money is transferred within the expected timeframe. <OwnerNote>committed number of business days.</OwnerNote></>,
                  ],
                ]
              : [
                  ['Thời hạn yêu cầu', '07 ngày kể từ ngày thanh toán, tính theo thời điểm đơn hàng được xác nhận'],
                  ['Điều kiện credit', 'Chỉ áp dụng cho credit chưa dùng cho bất kỳ tác vụ nào. Credit đã dùng một phần không được hoàn tiền'],
                  ['Thông tin cần gửi', 'Mã đơn hàng, email đăng nhập, tên chủ tài khoản ngân hàng nhận tiền, số tài khoản'],
                  ['Phí xử lý', <>Có thể khấu trừ phí ngân hàng hoặc phí cổng thanh toán. <OwnerNote>mức phí cụ thể.</OwnerNote></>],
                  [
                    'Thời gian xử lý',
                    <>Sau khi xác minh, tiền được chuyển trong khoảng thời gian dự kiến. <OwnerNote>số ngày làm việc cam kết.</OwnerNote></>,
                  ],
                ]
          }
        />
        <p>
          {en ? (
            <>Send your request to {mail} from the sign-in email address, including the information above.</>
          ) : (
            <>Gửi yêu cầu tới {mail} từ đúng email đăng nhập, kèm thông tin trên.</>
          )}
        </p>
      </LegalSection>

      <LegalSection id="giao-dich-loi" title={v('4. Chuyển khoản sai hoặc chưa khớp', '4. Incorrect or unmatched transfers')}>
        <p>
          {v(
            'Giao dịch chuyển khoản thiếu hoặc sai nội dung có thể chưa được cộng credit ngay. Chúng tôi đối soát thủ công các giao dịch này. Để được xử lý nhanh, hãy gửi:',
            'Transfers with a missing or incorrect reference may not be credited right away. We reconcile these transfers manually. To speed things up, please send:'
          )}
        </p>
        <LegalList
          items={
            en
              ? [
                  'A screenshot of the receipt or bank statement showing the amount, time and transfer reference.',
                  'The order ID or the credit package you wanted to top up.',
                  'The sign-in email of the account that should receive the credits.',
                ]
              : [
                  'Ảnh chụp biên lai hoặc sao kê giao dịch, có thể hiện số tiền, thời gian và nội dung chuyển khoản.',
                  'Mã đơn hàng hoặc gói credit bạn muốn nạp.',
                  'Email đăng nhập của tài khoản cần cộng credit.',
                ]
          }
        />
        <p>
          {v(
            'Sau khi giao dịch được khớp với đơn hàng, credit được cộng vào tài khoản đúng người. Chúng tôi không cộng credit cho giao dịch không xác minh được chủ tài khoản đặt đơn.',
            'Once the transfer is matched to the order, credits are added to the correct account. We do not credit transfers whose sender cannot be verified as the account that placed the order.'
          )}
        </p>
      </LegalSection>

      <LegalSection id="khieu-nai" title={v('5. Khiếu nại và hỗ trợ', '5. Complaints and support')}>
        <p>
          {en ? (
            <>
              If you notice a quality issue or an incorrect credit deduction, click <strong className="text-[#F8FAFC]">Report</strong> on the
              video detail page, or email {mail} with your order or job ID. We reply within{' '}
              <strong className="text-[#F8FAFC]">24 business hours</strong>.
            </>
          ) : (
            <>
              Khi phát hiện sự cố chất lượng hoặc trừ credit không chính xác, bạn có thể bấm <strong className="text-[#F8FAFC]">Báo lỗi</strong> tại trang
              chi tiết video, hoặc gửi email tới {mail} kèm mã đơn hàng hoặc mã tác vụ. Chúng tôi phản hồi trong vòng{' '}
              <strong className="text-[#F8FAFC]">24 giờ làm việc</strong>.
            </>
          )}
        </p>
        <p>
          {en
            ? `Support hotline: ${BRAND.hotline} (8:00 – 20:00). If you disagree with the review result, you may send additional feedback with evidence and we will review it again.`
            : `Hotline hỗ trợ: ${BRAND.hotline} (8:00 – 20:00). Nếu không đồng ý với kết quả xem xét, bạn có thể gửi phản hồi bổ sung kèm bằng chứng và chúng tôi sẽ xem xét lại.`}
        </p>
        <OwnerNote>
          {v(
            'thời hạn cam kết hoàn tiền vào tài khoản ngân hàng của khách (ví dụ 3–5 ngày làm việc) và quy trình xem xét lại khi khách không đồng ý.',
            'committed refund timeframe to the customer’s bank account (for example 3–5 business days) and the re-review process when a customer disagrees.'
          )}
        </OwnerNote>
      </LegalSection>
    </LegalLayout>
  );
}
