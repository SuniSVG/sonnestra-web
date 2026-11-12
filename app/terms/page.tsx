import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BRAND } from '@/config/brand';
import { LegalLayout, LegalSection, LegalTable, LegalList, OwnerNote, type LegalTocItem } from '@/components/LegalLayout';

export const metadata: Metadata = {
  title: `Điều khoản Dịch vụ - ${BRAND.name}`,
  description: 'Điều khoản sử dụng dịch vụ tạo video AI SONNESTRA: tài khoản, credit, quy tắc sử dụng, quyền sở hữu nội dung và trách nhiệm.',
};

const TOC: LegalTocItem[] = [
  { id: 'chap-nhan', title: '1. Chấp nhận điều khoản' },
  { id: 'tai-khoan', title: '2. Tài khoản' },
  { id: 'credit', title: '3. Credit và thanh toán' },
  { id: 'quy-tac', title: '4. Quy tắc sử dụng' },
  { id: 'noi-dung', title: '5. Nội dung và quyền sở hữu' },
  { id: 'kha-dung', title: '6. Tính khả dụng và thay đổi dịch vụ' },
  { id: 'cham-dut', title: '7. Tạm khóa và chấm dứt' },
  { id: 'trach-nhiem', title: '8. Giới hạn trách nhiệm' },
  { id: 'phap-luat', title: '9. Luật áp dụng và tranh chấp' },
  { id: 'cap-nhat', title: '10. Cập nhật điều khoản' },
];

export default function TermsPage() {
  return (
    <LegalLayout
      badge="Văn bản pháp lý"
      title={`Điều khoản Dịch vụ (${BRAND.name})`}
      updated="Tháng 11 năm 2026"
      toc={TOC}
      intro={
        <p>
          Các điều khoản này điều chỉnh việc bạn truy cập và sử dụng website cùng dịch vụ tạo video bằng AI của {BRAND.name}.
          Đọc kỹ trước khi mua credit hoặc tạo video. Chính sách liên quan:{' '}
          <Link href="/privacy" className="text-[#FF9F1C] hover:underline">Bảo mật</Link>,{' '}
          <Link href="/refund" className="text-[#FF9F1C] hover:underline">Hoàn tiền</Link>,{' '}
          <Link href="/content-policy" className="text-[#FF9F1C] hover:underline">Tiêu chuẩn nội dung AI</Link>.
        </p>
      }
    >
      <LegalSection id="chap-nhan" title="1. Chấp nhận điều khoản">
        <p>
          Bằng việc truy cập hoặc sử dụng dịch vụ của {BRAND.name}, bạn xác nhận đã đọc, hiểu và đồng ý bị ràng buộc bởi các điều khoản này.
          Nếu không đồng ý, vui lòng ngừng sử dụng dịch vụ.
        </p>
        <p>Để sử dụng dịch vụ, bạn cần:</p>
        <LegalList
          items={[
            'Đủ 18 tuổi, hoặc được cha mẹ hoặc người giám hộ đồng ý, và có năng lực hành vi dân sự đầy đủ.',
            'Cung cấp địa chỉ email chính xác và chịu trách nhiệm về mọi hoạt động diễn ra dưới tài khoản của mình.',
            'Không sử dụng dịch vụ thay cho người khác khi chưa có sự đồng ý của họ.',
          ]}
        />
        <OwnerNote>số giấy chứng nhận đăng ký kinh doanh, cơ quan cấp và ngày cấp.</OwnerNote>
      </LegalSection>

      <LegalSection id="tai-khoan" title="2. Tài khoản">
        <p>
          Bạn đăng nhập bằng liên kết gửi qua email hoặc bằng tài khoản Google thông qua hệ thống xác thực của chúng tôi.
          Chúng tôi không lưu mật khẩu của bạn vì dịch vụ không yêu cầu mật khẩu.
        </p>
        <LegalList
          items={[
            'Bạn chịu trách nhiệm bảo vệ hộp thư email đăng nhập. Ai có quyền truy cập email đó có thể đăng nhập vào tài khoản của bạn.',
            'Mỗi người nên dùng một tài khoản. Không chia sẻ tài khoản hoặc bán lại quyền truy cập.',
            'Nếu nghi ngờ tài khoản bị truy cập trái phép, hãy đăng xuất khỏi mọi thiết bị trong mục Cài đặt và liên hệ với chúng tôi ngay.',
          ]}
        />
      </LegalSection>

      <LegalSection id="credit" title="3. Credit và thanh toán">
        <p>
          <strong className="text-[#F8FAFC]">Credit</strong> là đơn vị thanh toán nội bộ để kết xuất video trên hệ thống. Credit được mua
          bằng chuyển khoản ngân hàng theo mã QR hoặc thông tin được cung cấp tại trang thanh toán. Hệ thống tự động đối soát qua SePay và
          cộng credit sau khi giao dịch được xác nhận.
        </p>
        <LegalTable
          headers={['Nội dung', 'Quy định']}
          rows={[
            ['Mức trừ credit', 'Mỗi tác vụ trừ một lượng credit tương ứng với loại động cơ, thời lượng và độ phân giải. Mức credit của từng tác vụ được thể hiện trên trang Sản phẩm và trang Tạo video.'],
            ['Hạn sử dụng', 'Credit không có hạn sử dụng, trừ khi tài khoản bị chấm dứt do vi phạm chính sách.'],
            ['Tác vụ thất bại', 'Credit của tác vụ lỗi kỹ thuật hoặc quá thời gian chờ được hoàn 100% về số dư. Chi tiết tại trang Hoàn tiền.'],
            ['Giá và gói', 'Bảng giá có thể thay đổi. Thay đổi không ảnh hưởng đến credit bạn đã mua.'],
          ]}
        />
        <OwnerNote>quy định chuyển nhượng credit giữa các tài khoản (nếu có), chính sách xử lý tài khoản không hoạt động trong thời gian dài.</OwnerNote>
      </LegalSection>

      <LegalSection id="quy-tac" title="4. Quy tắc sử dụng">
        <p>Khi sử dụng dịch vụ, bạn không được:</p>
        <LegalList
          items={[
            'Tạo nội dung vi phạm pháp luật Việt Nam hoặc thuộc nhóm bị cấm trong Tiêu chuẩn nội dung AI.',
            'Tạo video giả mạo (deepfake) hình ảnh hoặc giọng nói của người thật khi chưa có sự đồng ý của họ.',
            'Tải lên hình ảnh, âm thanh hoặc nhãn hiệu mà bạn không có quyền sử dụng.',
            'Cố ý dò quét, khai thác lỗ hổng, vượt qua giới hạn tần suất hoặc can thiệp vào hạ tầng của hệ thống.',
            'Sử dụng công cụ tự động để tạo tài khoản hàng loạt, gian lận thanh toán hoặc thu thập dữ liệu của người dùng khác.',
            'Bán lại, chuyển nhượng hoặc chia sẻ kết quả truy cập dịch vụ ngoài phạm vi cho phép.',
          ]}
        />
      </LegalSection>

      <LegalSection id="noi-dung" title="5. Nội dung và quyền sở hữu">
        <p>
          <strong className="text-[#F8FAFC]">Nội dung của bạn.</strong> Bạn giữ quyền đối với câu lệnh và hình ảnh bạn tải lên, và bảo đảm bạn có quyền
          sử dụng chúng. Bạn cho phép chúng tôi xử lý nội dung này trong phạm vi cần thiết để thực hiện tác vụ và vận hành dịch vụ.
        </p>
        <p>
          <strong className="text-[#F8FAFC]">Video kết xuất.</strong> Khách hàng được sử dụng video kết xuất thành công từ tài khoản của mình cho mục đích
          thương mại, phù hợp với điều khoản của nhà cung cấp mô hình AI nền tảng và pháp luật Việt Nam.
        </p>
        <p>
          <strong className="text-[#F8FAFC]">Nền tảng.</strong> {BRAND.name} giữ quyền đối với thương hiệu, giao diện, mã nguồn và các công nghệ của hệ thống.
        </p>
        <OwnerNote>điều khoản phân định trách nhiệm bản quyền khi khách hàng tải lên hình ảnh có nhãn hiệu của bên thứ ba mà không được ủy quyền.</OwnerNote>
      </LegalSection>

      <LegalSection id="kha-dung" title="6. Tính khả dụng và thay đổi dịch vụ">
        <p>
          Dịch vụ được cung cấp theo nguyên trạng (as-is) như đã mô tả trên website. Thời gian chờ có thể thay đổi tùy lượng tác vụ trong hàng đợi GPU.
          Chúng tôi có thể tạm dừng để bảo trì, cập nhật động cơ tạo video hoặc điều chỉnh tính năng; khi thay đổi ảnh hưởng đáng kể,
          chúng tôi sẽ thông báo trước trên website.
        </p>
        <p>
          Video được tạo ra có thể không hoàn toàn khớp với ý tưởng của bạn. Chất lượng kết quả phụ thuộc vào mô hình AI và câu lệnh.
          Chúng tôi không đảm bảo kết quả phù hợp với một chiến dịch quảng cáo hay thị hiếu cụ thể.
        </p>
      </LegalSection>

      <LegalSection id="cham-dut" title="7. Tạm khóa và chấm dứt">
        <p>
          Bạn có thể ngừng sử dụng dịch vụ và yêu cầu xóa tài khoản bất cứ lúc nào. Chúng tôi có thể tạm khóa hoặc chấm dứt tài khoản nếu bạn vi phạm
          Điều khoản này hoặc Tiêu chuẩn nội dung AI, hoặc có dấu hiệu gian lận, sử dụng trái phép.
        </p>
        <p>
          Khi tài khoản bị chấm dứt do vi phạm, credit chưa sử dụng không được hoàn lại. Trường hợp khác, việc xử lý credit còn lại
          thực hiện theo <Link href="/refund" className="text-[#FF9F1C] hover:underline">Chính sách hoàn tiền</Link>.
        </p>
        <OwnerNote>cấp độ cảnh cáo và quy trình thông báo trước khi khóa tài khoản.</OwnerNote>
      </LegalSection>

      <LegalSection id="trach-nhiem" title="8. Giới hạn trách nhiệm">
        <p>
          Trong phạm vi pháp luật cho phép, {BRAND.name} không chịu trách nhiệm đối với thiệt hại gián tiếp, mất lợi nhuận,
          mất dữ liệu do lỗi của bạn, hoặc kết quả kinh doanh không đạt được khi sử dụng video do dịch vụ tạo ra.
        </p>
        <p>
          Tổng mức trách nhiệm của {BRAND.name} đối với bạn được giới hạn theo quy định dưới đây, trong phạm vi pháp luật cho phép.
        </p>
        <OwnerNote>mức bồi thường tối đa cụ thể (ví dụ theo số tiền đã thanh toán) và các trường hợp loại trừ trách nhiệm được phép theo pháp luật hiện hành.</OwnerNote>
      </LegalSection>

      <LegalSection id="phap-luat" title="9. Luật áp dụng và tranh chấp">
        <p>
          Điều khoản này được điều chỉnh bởi pháp luật Việt Nam. Mọi tranh chấp trước hết được giải quyết bằng thương lượng thiện chí.
          Nếu không đạt được thỏa thuận trong thời gian hợp lý, tranh chấp được đưa ra Tòa án có thẩm quyền tại nơi đặt trụ sở của {BRAND.companyName}.
        </p>
        <OwnerNote>xác nhận cơ chế giải quyết tranh chấp và nơi có thẩm quyền.</OwnerNote>
      </LegalSection>

      <LegalSection id="cap-nhat" title="10. Cập nhật điều khoản">
        <p>
          Chúng tôi có thể cập nhật Điều khoản này. Bản mới được đăng trên website kèm ngày cập nhật. Với thay đổi quan trọng,
          chúng tôi thông báo trước khi có hiệu lực. Tiếp tục sử dụng dịch vụ sau thời điểm đó đồng nghĩa với việc bạn chấp nhận.
        </p>
        <p>
          Liên hệ: <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a>,
          hotline {BRAND.hotline}, {BRAND.address}.
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
