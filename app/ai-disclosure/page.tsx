import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BRAND } from '@/config/brand';
import { LegalLayout, LegalSection, LegalTable, LegalList, OwnerNote, type LegalTocItem } from '@/components/LegalLayout';

export const metadata: Metadata = {
  title: `Minh bạch nội dung do AI tạo - ${BRAND.name}`,
  description: `Cách ${BRAND.name} và người dùng công bố, gắn nhãn và sử dụng video, ảnh và giọng nói do AI tạo.`,
};

const TOC: LegalTocItem[] = [
  { id: 'pham-vi', title: '1. Phạm vi' },
  { id: 'nhan-ai', title: '2. Nhãn nội dung do AI tạo' },
  { id: 'nghia-vu', title: '3. Nghĩa vụ khi đăng tải' },
  { id: 'deepfake', title: '4. Giọng nói và khuôn mặt thật' },
  { id: 'dau-vao', title: '5. Dữ liệu đầu vào và huấn luyện' },
  { id: 'phat-hien', title: '6. Phát hiện và xử lý' },
  { id: 'lien-he', title: '7. Liên hệ' },
];

export default function AiDisclosurePage() {
  return (
    <LegalLayout
      badge="Minh bạch AI"
      title="Minh bạch nội dung do AI tạo"
      updated="Tháng 11 năm 2026"
      toc={TOC}
      intro={
        <p>
          Video, ảnh và giọng nói do {BRAND.name} tạo ra được sinh bởi mô hình trí tuệ nhân tạo. Trang này giải thích cách chúng tôi
          công bố điều đó, bạn cần làm gì khi đăng tải, và cách xử lý khi nội dung bị dùng sai. Xem thêm{' '}
          <Link href="/content-policy" className="text-[#FF9F1C] hover:underline">Tiêu chuẩn nội dung & An toàn AI</Link>{' '}
          và <Link href="/copyright" className="text-[#FF9F1C] hover:underline">Bản quyền & gỡ nội dung</Link>.
        </p>
      }
    >
      <LegalSection id="pham-vi" title="1. Phạm vi">
        <p>
          Trang này áp dụng cho mọi nội dung kết xuất từ dịch vụ, gồm video, ảnh, giọng đọc và kịch bản do hệ thống tạo ra từ câu lệnh
          hoặc ảnh tham chiếu của bạn. Nội dung bạn tự quay hoặc chỉnh sửa không do AI tạo ra thì không thuộc phạm vi này.
        </p>
      </LegalSection>

      <LegalSection id="nhan-ai" title="2. Nhãn nội dung do AI tạo">
        <p>
          Mỗi video và ảnh kết xuất được tạo bằng AI. Chúng tôi cung cấp thông tin này trong ứng dụng và trong dữ liệu tệp khi có thể.
        </p>
        <LegalTable
          headers={['Loại nội dung', 'Cách nhận diện', 'Ghi chú']}
          rows={[
            ['Video kết xuất', 'Thông tin "Được tạo bằng AI" trong trang tác vụ', <>Hiển thị trong ứng dụng. <OwnerNote>có đóng dấu nhãn trực tiếp lên khung hình hay không, và có ghi metadata vào tệp không.</OwnerNote></>],
            ['Ảnh kết xuất', 'Thông tin "Được tạo bằng AI" trong trang tác vụ', <>Hiển thị trong ứng dụng. <OwnerNote>metadata trong tệp PNG có chứa thông tin AI hay không.</OwnerNote></>],
            ['Giọng đọc', 'Ghi chú trong tác vụ', 'Giọng được tổng hợp bằng AI, không phải giọng người thật.'],
          ]}
        />
        <p>
          Bạn không được xóa, che hoặc làm sai lệch nhãn AI khi nội dung đó được đăng tải hoặc dùng để quảng cáo. Với giọng nói hoặc
          khuôn mặt của người khác, hãy xem mục 4.
        </p>
      </LegalSection>

      <LegalSection id="nghia-vu" title="3. Nghĩa vụ khi đăng tải">
        <p>Khi đăng tải nội dung do AI tạo lên mạng xã hội, website hoặc trong quảng cáo, bạn cần:</p>
        <LegalList
          items={[
            'Công bố rõ ràng rằng nội dung được tạo hoặc hỗ trợ bởi AI, nhất là khi người xem có thể hiểu nhầm là ghi hình thực tế.',
            'Không trình bày nội dung AI như bằng chứng về một sự kiện đã xảy ra, hoặc như phát biểu thật của một người thật.',
            'Tuân thủ quy định về quảng cáo, quyền tác giả và quyền riêng tư của nền tảng bạn đăng tải và pháp luật Việt Nam.',
          ]}
        />
        <OwnerNote>cam kết cụ thể về nghĩa vụ công bố nội dung AI theo quy định hiện hành về công nghệ số và trí tuệ nhân tạo tại Việt Nam, kèm thời điểm áp dụng.</OwnerNote>
      </LegalSection>

      <LegalSection id="deepfake" title="4. Giọng nói và khuôn mặt thật">
        <p>
          Bạn không được dùng dịch vụ để tạo video hoặc giọng nói giả mạo một người thật khi chưa có sự đồng ý rõ ràng của họ. Điều này
          áp dụng cho việc tạo nội dung nhằm lừa đảo, bôi nhọ, xúc phạm, quảng cáo sai sự thật, hoặc gán cho họ lời nói chưa từng nói.
        </p>
        <p>
          Khi dùng ảnh tham chiếu có người thật, bạn cần có quyền sử dụng hình ảnh đó. Chúng tôi có thể yêu cầu xác nhận quyền này khi
          nhận được khiếu nại.
        </p>
      </LegalSection>

      <LegalSection id="dau-vao" title="5. Dữ liệu đầu vào và huấn luyện">
        <p>
          Câu lệnh, ảnh tải lên và giọng đọc bạn cung cấp được xử lý để tạo nội dung cho bạn, theo{' '}
          <Link href="/privacy" className="text-[#FF9F1C] hover:underline">Chính sách bảo mật</Link>.
        </p>
        <p>
          <OwnerNote>cam kết về việc dữ liệu đầu vào và nội dung kết xuất có được dùng để huấn luyện mô hình hay không, và nhà cung cấp mô hình AI nền tảng có chính sách gì về việc này.</OwnerNote>
        </p>
      </LegalSection>

      <LegalSection id="phat-hien" title="6. Phát hiện và xử lý">
        <p>
          Chúng tôi có thể dùng công cụ kiểm duyệt tự động và rà soát thủ công để phát hiện nội dung AI giả mạo hoặc vi phạm. Khi phát
          hiện nội dung vi phạm mục 3 hoặc 4, chúng tôi có thể gỡ nội dung, tạm khóa tác vụ hoặc tài khoản theo{' '}
          <Link href="/content-policy" className="text-[#FF9F1C] hover:underline">Tiêu chuẩn nội dung</Link>.
        </p>
      </LegalSection>

      <LegalSection id="lien-he" title="7. Liên hệ">
        <p>
          Nếu bạn phát hiện nội dung AI giả mạo có sử dụng hình ảnh hoặc giọng nói của mình, gửi thông tin đến{' '}
          <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a>{' '}
          với tiêu đề "Khiếu nại AI", kèm đường dẫn nội dung và bằng chứng.
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
