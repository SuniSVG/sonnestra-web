import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BRAND } from '@/config/brand';
import { LegalLayout, LegalSection, LegalList, OwnerNote, type LegalTocItem } from '@/components/LegalLayout';

export const metadata: Metadata = {
  title: `Bản quyền & gỡ nội dung - ${BRAND.name}`,
  description: `Quy trình thông báo vi phạm bản quyền, phản đối và chính sách tài khoản tái phạm của ${BRAND.name}.`,
};

const TOC: LegalTocItem[] = [
  { id: 'quyen-ban', title: '1. Quyền đối với nội dung' },
  { id: 'vi-pham', title: '2. Nội dung bạn không được tải lên' },
  { id: 'thong-bao', title: '3. Thông báo vi phạm bản quyền' },
  { id: 'phan-doi', title: '4. Phản đối và khôi phục' },
  { id: 'tai-pham', title: '5. Tài khoản tái phạm' },
  { id: 'thuc-thi', title: '6. Thực thi và giới hạn' },
];

export default function CopyrightPage() {
  return (
    <LegalLayout
      badge="Sở hữu trí tuệ"
      title="Bản quyền & gỡ nội dung"
      updated="Tháng 11 năm 2026"
      toc={TOC}
      intro={
        <p>
          Trang này mô tả cách {BRAND.name} xử lý các khiếu nại về quyền sở hữu trí tuệ và cách chủ sở hữu quyền có thể yêu cầu gỡ nội dung.
          Quyền đối với nội dung của bạn được quy định trong{' '}
          <Link href="/terms" className="text-[#FF9F1C] hover:underline">Điều khoản dịch vụ</Link>, mục 5.
        </p>
      }
    >
      <LegalSection id="quyen-ban" title="1. Quyền đối với nội dung">
        <p>
          Bạn giữ quyền đối với câu lệnh, hình ảnh và âm thanh bạn tải lên, và bảo đảm bạn có quyền sử dụng chúng. Video kết xuất thành công
          từ tài khoản của bạn được sử dụng theo điều khoản đã nêu trong Điều khoản dịch vụ.
        </p>
        <p>
          {BRAND.name} giữ quyền đối với thương hiệu, giao diện, mã nguồn và công nghệ của hệ thống.
        </p>
      </LegalSection>

      <LegalSection id="vi-pham" title="2. Nội dung bạn không được tải lên">
        <LegalList
          items={[
            'Hình ảnh, video, âm nhạc hoặc giọng nói có bản quyền mà bạn không có quyền sử dụng.',
            'Nhãn hiệu, logo hoặc nhân vật hư cấu của bên thứ ba để tạo nội dung gây nhầm lẫn về nguồn gốc hoặc sự liên kết.',
            'Nội dung sao chép nguyên văn tác phẩm có bản quyền để đưa vào hoặc phân phối lại dưới dạng video.',
          ]}
        />
        <OwnerNote>xác định các trường hợp sử dụng hợp lý được chấp nhận và ranh giới với nội dung phái sinh, theo quy định của pháp luật Việt Nam về quyền tác giả.</OwnerNote>
      </LegalSection>

      <LegalSection id="thong-bao" title="3. Thông báo vi phạm bản quyền">
        <p>
          Nếu bạn là chủ sở hữu hoặc người được ủy quyền của một tác phẩm và cho rằng nội dung trên {BRAND.name} xâm phạm quyền của bạn, hãy
          gửi thông báo đến <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a> với
          tiêu đề "Thông báo bản quyền", gồm:
        </p>
        <LegalList
          items={[
            'Thông tin liên hệ của bạn: họ tên, email, số điện thoại.',
            'Mô tả tác phẩm bị xâm phạm và bằng chứng quyền sở hữu hoặc ủy quyền.',
            'Đường dẫn chính xác đến nội dung cần gỡ trên dịch vụ.',
            'Tuyên bố thiện chí rằng việc sử dụng chưa được chủ sở hữu quyền cho phép, và tuyên bố thông tin trong thông báo là chính xác.',
            'Chữ ký hoặc xác nhận điện tử của người gửi.',
          ]}
        />
        <p>
          Thông báo thiếu thông tin có thể không được xử lý. Gửi thông báo sai sự thật có thể gây trách nhiệm pháp lý cho người gửi.
        </p>
      </LegalSection>

      <LegalSection id="phan-doi" title="4. Phản đối và khôi phục">
        <p>
          Khi nội dung bị gỡ theo thông báo, chúng tôi thông báo cho người tạo nội dung. Người tạo có thể gửi phản đối kèm căn cứ hợp
          pháp để yêu cầu khôi phục. Nếu bên khiếu nại không khởi kiện hoặc không có thông báo về việc tiếp tục tranh chấp trong thời hạn
          hợp lý, nội dung có thể được khôi phục.
        </p>
        <OwnerNote>thời hạn xử lý thông báo, thời hạn chờ phản đối và quy trình chuyển tiếp thông báo cho các bên.</OwnerNote>
      </LegalSection>

      <LegalSection id="tai-pham" title="5. Tài khoản tái phạm">
        <p>
          Chúng tôi có thể tạm khóa hoặc chấm dứt tài khoản có nhiều vi phạm bản quyền được xác nhận. Credit còn lại của tài khoản bị khóa
          được xử lý theo <Link href="/refund" className="text-[#FF9F1C] hover:underline">Chính sách hoàn tiền</Link>.
        </p>
      </LegalSection>

      <LegalSection id="thuc-thi" title="6. Thực thi và giới hạn">
        <p>
          Chúng tôi xử lý thông báo theo quy định pháp luật Việt Nam và điều khoản dịch vụ. Chúng tôi không phải là bên giải quyết tranh
          chấp quyền sở hữu giữa các cá nhân hoặc tổ chức và không đưa ra nhận định pháp lý thay cho cơ quan có thẩm quyền.
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
