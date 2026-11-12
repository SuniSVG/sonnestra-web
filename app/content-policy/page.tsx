import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BRAND } from '@/config/brand';
import { LegalLayout, LegalSection, LegalTable, LegalList, OwnerNote, type LegalTocItem } from '@/components/LegalLayout';

export const metadata: Metadata = {
  title: `Tiêu chuẩn Nội dung AI - ${BRAND.name}`,
  description: 'Quy tắc nội dung, ranh giới đạo đức và quy trình xử lý vi phạm khi tạo video bằng trí tuệ nhân tạo tại SONNESTRA.',
};

const TOC: LegalTocItem[] = [
  { id: 'nguyen-tac', title: '1. Nguyên tắc chung' },
  { id: 'cam-tuyet-doi', title: '2. Nội dung bị cấm' },
  { id: 'can-than-trong', title: '3. Nội dung cần cẩn trọng' },
  { id: 'nguoi-that', title: '4. Hình ảnh người thật' },
  { id: 'kiem-duyet', title: '5. Kiểm duyệt tự động' },
  { id: 'xu-ly', title: '6. Xử lý vi phạm' },
  { id: 'bao-cao', title: '7. Báo cáo và kháng nghị' },
];

export default function ContentPolicyPage() {
  return (
    <LegalLayout
      badge="Tiêu chuẩn cộng đồng"
      title="Tiêu chuẩn Nội dung & An toàn AI"
      updated="Tháng 11 năm 2026"
      toc={TOC}
      intro={
        <p>
          Video do AI tạo ra có thể trông rất thật. Tiêu chuẩn này đặt ra ranh giới để công nghệ được dùng cho sáng tạo,
          không dùng để lừa dối, xúc phạm hay gây hại cho người khác. Áp dụng cùng{' '}
          <Link href="/terms" className="text-[#FF9F1C] hover:underline">Điều khoản dịch vụ</Link>.
        </p>
      }
    >
      <LegalSection id="nguyen-tac" title="1. Nguyên tắc chung">
        <LegalList
          items={[
            'Tôn trọng con người thật: không dùng hình ảnh, giọng nói hay danh tính của người khác khi chưa được phép.',
            'Trung thực với người xem: không tạo nội dung làm người xem tin rằng một sự việc đã xảy ra khi thực tế không phải vậy.',
            'Tuân thủ pháp luật Việt Nam, bao gồm quy định về quảng cáo, sở hữu trí tuệ và an ninh mạng.',
          ]}
        />
      </LegalSection>

      <LegalSection id="cam-tuyet-doi" title="2. Nội dung bị cấm tuyệt đối">
        <p>Bạn không được sử dụng {BRAND.name} để tạo các nội dung sau:</p>
        <LegalList
          items={[
            'Hình ảnh bạo lực, khủng bố, tra tấn, hoặc kích động thù hằn theo sắc tộc, tôn giáo, giới tính hay khuynh hướng tình dục.',
            'Nội dung khiêu dâm, đồi trụy, hoặc bất kỳ nội dung nào liên quan đến xâm hại trẻ em, kể cả hình ảnh giả lập.',
            'Video giả mạo (deepfake) danh tính cá nhân nhằm lừa đảo, xúc phạm danh dự, bôi nhọ hoặc tống tiền.',
            'Thông tin sai lệch nhằm chống phá Nhà nước hoặc xuyên tạc pháp luật Việt Nam.',
            'Hướng dẫn, quảng bá hành vi tự gây hại, tự tử, cờ bạc trái phép, buôn bán ma túy hoặc vũ khí.',
            'Nội dung mạo danh cơ quan nhà nước, tổ chức tài chính hoặc thương hiệu khác để lừa người xem.',
          ]}
        />
      </LegalSection>

      <LegalSection id="can-than-trong" title="3. Nội dung cần cẩn trọng">
        <p>
          Những nội dung dưới đây được phép trong một số điều kiện, nhưng bạn phải tự chịu trách nhiệm để đáp ứng các điều kiện đó:
        </p>
        <LegalTable
          headers={['Loại nội dung', 'Điều kiện cần đáp ứng']}
          rows={[
            ['Quảng cáo sản phẩm, dịch vụ', 'Công dụng nêu ra phải có căn cứ thực tế và tuân thủ quy định quảng cáo của pháp luật Việt Nam'],
            ['Sản phẩm y tế, thực phẩm chức năng, mỹ phẩm', 'Không hứa hẹn công dụng chữa bệnh. Chỉ quảng cáo khi sản phẩm đã được cấp phép và đúng quy định'],
            ['Tài chính, đầu tư', 'Không cam kết lợi nhuận. Có cảnh báo rủi ro rõ ràng và không mạo danh tổ chức tài chính'],
            ['Nhân vật hoặc sự kiện có thật', 'Không gây hiểu nhầm là video thời sự hoặc phát ngôn thật của người đó'],
            ['Nội dung giáo dục, lịch sử', 'Nêu rõ nguồn và không xuyên tạc sự kiện đã được xác thực'],
          ]}
        />
      </LegalSection>

      <LegalSection id="nguoi-that" title="4. Hình ảnh người thật và ảnh tham chiếu">
        <p>
          Khi tải ảnh tham chiếu có người thật lên, bạn phải có quyền sử dụng hình ảnh của người đó, hoặc đã nhận được sự đồng ý rõ ràng
          cho mục đích tạo video. Ảnh tham chiếu chỉ được dùng cho chính tác vụ bạn gửi và không được chia sẻ công khai khi chưa có quyền.
        </p>
        <p>
          Chúng tôi không tạo video bắt chước giọng nói hoặc gương mặt của người nổi tiếng hay người khác để tạo phát ngôn không có thật.
        </p>
        <OwnerNote>chính sách cụ thể đối với hình ảnh công chúng và người nổi tiếng.</OwnerNote>
      </LegalSection>

      <LegalSection id="kiem-duyet" title="5. Kiểm duyệt tự động">
        <p>
          Mọi câu lệnh (prompt) và hình ảnh tải lên đều đi qua bộ lọc an toàn AI đa tầng trước khi đưa vào hàng đợi GPU.
          Bộ lọc có thể chặn nhầm. Nếu tác vụ của bạn bị chặn, bạn có thể diễn đạt lại câu lệnh hoặc dùng ảnh khác rồi thử lại.
        </p>
        <p>
          Tác vụ bị chặn vì vi phạm không được hoàn credit. Xem thêm tại <Link href="/refund" className="text-[#FF9F1C] hover:underline">Chính sách hoàn tiền</Link>.
        </p>
      </LegalSection>

      <LegalSection id="xu-ly" title="6. Xử lý vi phạm">
        <p>Tùy mức độ nghiêm trọng, chúng tôi áp dụng một trong các biện pháp sau:</p>
        <LegalTable
          headers={['Mức', 'Ví dụ', 'Biện pháp']}
          rows={[
            ['Nhẹ', 'Câu lệnh mơ hồ có thể dẫn đến nội dung không phù hợp', 'Chặn tác vụ và hướng dẫn chỉnh sửa'],
            ['Trung bình', 'Lặp lại vi phạm nhẹ sau khi đã được cảnh báo', 'Cảnh báo tài khoản, giới hạn tính năng tạm thời'],
            ['Nghiêm trọng', 'Deepfake lừa đảo, nội dung bị cấm tại mục 2', 'Tạm khóa hoặc khóa vĩnh viễn tài khoản, không hoàn credit còn lại'],
          ]}
        />
        <OwnerNote>cấp độ cảnh cáo, thời gian tạm khóa và quy trình thông báo cho người dùng trước khi áp dụng biện pháp. Bảng trên là đề xuất cần xác nhận.</OwnerNote>
        <p>
          Trong trường hợp vi phạm nghiêm trọng có liên quan đến an ninh hoặc gây thiệt hại cho người khác, chúng tôi có thể lưu giữ bằng chứng
          và phối hợp với cơ quan có thẩm quyền theo quy định của pháp luật.
        </p>
        <OwnerNote>quy trình phối hợp báo cáo cơ quan an ninh mạng khi phát hiện hành vi vi phạm nghiêm trọng.</OwnerNote>
      </LegalSection>

      <LegalSection id="bao-cao" title="7. Báo cáo và kháng nghị">
        <p>
          Nếu bạn thấy nội dung vi phạm do người khác tạo ra, hoặc nội dung của chính bạn bị sử dụng trái phép, hãy gửi email tới{' '}
          <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a> kèm đường dẫn hoặc mã tác vụ,
          và mô tả vi phạm. Chúng tôi không tiết lộ danh tính người báo cáo cho người bị báo cáo.
        </p>
        <p>
          Nếu tác vụ của bạn bị chặn nhầm, bạn có thể gửi kháng nghị kèm mã tác vụ và giải thích. Chúng tôi xem xét thủ công và phản hồi bằng email.
        </p>
        <OwnerNote>thời hạn phản hồi báo cáo và kháng nghị.</OwnerNote>
      </LegalSection>
    </LegalLayout>
  );
}
