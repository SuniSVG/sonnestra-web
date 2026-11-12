import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BRAND } from '@/config/brand';
import { LegalLayout, LegalSection, LegalTable, LegalList, OwnerNote, type LegalTocItem } from '@/components/LegalLayout';

export const metadata: Metadata = {
  title: `Chính sách Hoàn tiền & Bảo lưu Credit - ${BRAND.name}`,
  description: 'Hoàn credit tự động khi tác vụ lỗi, điều kiện hoàn tiền VND, cách xử lý giao dịch chưa khớp và quy trình khiếu nại tại SONNESTRA.',
};

const TOC: LegalTocItem[] = [
  { id: 'tu-dong', title: '1. Hoàn credit tự động' },
  { id: 'khong-hoan', title: '2. Trường hợp không hoàn credit' },
  { id: 'hoan-vnd', title: '3. Hoàn tiền VND' },
  { id: 'giao-dich-loi', title: '4. Chuyển khoản sai hoặc chưa khớp' },
  { id: 'khieu-nai', title: '5. Khiếu nại và hỗ trợ' },
];

export default function RefundPage() {
  return (
    <LegalLayout
      badge="Quyền lợi khách hàng"
      title="Chính sách Hoàn tiền & Bảo lưu Credit"
      updated="Tháng 11 năm 2026"
      toc={TOC}
      intro={
        <p>
          Chính sách này quy định khi nào credit được hoàn tự động, khi nào bạn có thể yêu cầu hoàn tiền về tài khoản ngân hàng và
          cách gửi khiếu nại. Các điều kiện khác xem tại{' '}
          <Link href="/terms" className="text-[#FF9F1C] hover:underline">Điều khoản dịch vụ</Link>.
        </p>
      }
    >
      <LegalSection id="tu-dong" title="1. Hoàn credit tự động khi tác vụ thất bại">
        <p>
          Nếu tác vụ tạo video gặp lỗi kỹ thuật trong quá trình xử lý GPU, hoặc bị quá thời gian chờ (timeout), hệ thống tự động hoàn{' '}
          <strong className="text-[#F8FAFC]">100% số credit đã trừ</strong> của tác vụ đó về số dư của bạn. Bạn không cần gửi yêu cầu.
        </p>
        <LegalTable
          headers={['Tình huống', 'Kết quả', 'Trạng thái hiển thị']}
          rows={[
            ['Lỗi kỹ thuật trong quá trình kết xuất', 'Hoàn 100% credit tự động', 'Lỗi, sau đó "Đã hoàn credit"'],
            ['Tác vụ quá thời gian chờ (timeout)', 'Hoàn 100% credit tự động', '"Đã hoàn credit"'],
            ['Tác vụ bị hệ thống dừng vì lỗi hạ tầng', 'Hoàn 100% credit tự động', '"Đã hoàn credit"'],
          ]}
        />
        <p>
          Credit được hoàn ngay sau khi hệ thống ghi nhận lỗi. Bạn có thể kiểm tra số dư và trạng thái tác vụ trong trang{' '}
          <Link href="/profile" className="text-[#FF9F1C] hover:underline">Hồ sơ</Link> hoặc{' '}
          <Link href="/dashboard" className="text-[#FF9F1C] hover:underline">Bảng điều khiển</Link>.
        </p>
      </LegalSection>

      <LegalSection id="khong-hoan" title="2. Trường hợp không hoàn credit">
        <p>Credit không được hoàn tự động trong các trường hợp sau:</p>
        <LegalList
          items={[
            'Tác vụ đã hoàn thành đúng thông số bạn chọn, dù bạn không thích phong cách hoặc nội dung của video. Đây là đặc tính của mô hình AI, không phải lỗi kỹ thuật.',
            'Tác vụ bị chặn vì vi phạm Tiêu chuẩn nội dung AI.',
            'Tài khoản bị tạm khóa hoặc chấm dứt do vi phạm Điều khoản dịch vụ.',
          ]}
        />
        <p>
          Nếu video hoàn thành nhưng có lỗi rõ ràng (ví dụ hình ảnh hỏng nghiêm trọng, sai thông số đã chọn, hoặc bị trừ credit không đúng),
          hãy dùng nút <strong className="text-[#F8FAFC]">Báo lỗi</strong> tại trang chi tiết tác vụ để chúng tôi xem xét.
        </p>
        <OwnerNote>tiêu chí xét hoàn credit cho video có lỗi chất lượng và quy định hoàn credit khi bạn tự hủy tác vụ đã bắt đầu xử lý.</OwnerNote>
      </LegalSection>

      <LegalSection id="hoan-vnd" title="3. Hoàn tiền VND vào tài khoản ngân hàng">
        <p>
          Với gói credit đã mua nhưng <strong className="text-[#F8FAFC]">chưa sử dụng</strong>, bạn có thể yêu cầu hoàn tiền về tài khoản ngân hàng
          trong vòng <strong className="text-[#F8FAFC]">07 ngày</strong> kể từ ngày thanh toán đơn hàng.
        </p>
        <LegalTable
          headers={['Điều kiện', 'Ghi chú']}
          rows={[
            ['Thời hạn yêu cầu', '07 ngày kể từ ngày thanh toán, tính theo thời điểm đơn hàng được xác nhận'],
            ['Điều kiện credit', 'Chỉ áp dụng cho credit chưa dùng cho bất kỳ tác vụ nào. Credit đã dùng một phần không được hoàn tiền'],
            ['Thông tin cần gửi', 'Mã đơn hàng, email đăng nhập, tên chủ tài khoản ngân hàng nhận tiền, số tài khoản'],
            ['Phí xử lý', <>Có thể khấu trừ phí ngân hàng hoặc phí cổng thanh toán. <OwnerNote>mức phí cụ thể.</OwnerNote></>],
            ['Thời gian xử lý', <>Sau khi xác minh, tiền được chuyển trong khoảng thời gian dự kiến. <OwnerNote>số ngày làm việc cam kết.</OwnerNote></>],
          ]}
        />
        <p>
          Gửi yêu cầu tới <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a>{' '}
          từ đúng email đăng nhập, kèm thông tin trên.
        </p>
      </LegalSection>

      <LegalSection id="giao-dich-loi" title="4. Chuyển khoản sai hoặc chưa khớp">
        <p>
          Giao dịch chuyển khoản thiếu hoặc sai nội dung có thể chưa được cộng credit ngay. Chúng tôi đối soát thủ công các giao dịch này.
          Để được xử lý nhanh, hãy gửi:
        </p>
        <LegalList
          items={[
            'Ảnh chụp biên lai hoặc sao kê giao dịch, có thể hiện số tiền, thời gian và nội dung chuyển khoản.',
            'Mã đơn hàng hoặc gói credit bạn muốn nạp.',
            'Email đăng nhập của tài khoản cần cộng credit.',
          ]}
        />
        <p>
          Sau khi giao dịch được khớp với đơn hàng, credit được cộng vào tài khoản đúng người. Chúng tôi không cộng credit cho giao dịch
          không xác minh được chủ tài khoản đặt đơn.
        </p>
      </LegalSection>

      <LegalSection id="khieu-nai" title="5. Khiếu nại và hỗ trợ">
        <p>
          Khi phát hiện sự cố chất lượng hoặc trừ credit không chính xác, bạn có thể bấm <strong className="text-[#F8FAFC]">Báo lỗi</strong> tại trang
          chi tiết video, hoặc gửi email tới{' '}
          <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a> kèm mã đơn hàng hoặc mã tác vụ.
          Chúng tôi phản hồi trong vòng <strong className="text-[#F8FAFC]">24 giờ làm việc</strong>.
        </p>
        <p>
          Hotline hỗ trợ: {BRAND.hotline} (8:00 – 20:00). Nếu không đồng ý với kết quả xem xét, bạn có thể gửi phản hồi bổ sung kèm bằng chứng
          và chúng tôi sẽ xem xét lại.
        </p>
        <OwnerNote>thời hạn cam kết hoàn tiền vào tài khoản ngân hàng của khách (ví dụ 3–5 ngày làm việc) và quy trình xem xét lại khi khách không đồng ý.</OwnerNote>
      </LegalSection>
    </LegalLayout>
  );
}
