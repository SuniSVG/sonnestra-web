import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BRAND } from '@/config/brand';
import { LegalLayout, LegalSection, LegalTable, LegalList, OwnerNote, type LegalTocItem } from '@/components/LegalLayout';

export const metadata: Metadata = {
  title: `Chính sách Bảo mật - ${BRAND.name}`,
  description: 'Chính sách bảo mật thông tin và dữ liệu cá nhân tại SONNESTRA: dữ liệu nào được thu thập, lưu ở đâu, chia sẻ với ai và quyền của bạn.',
};

const TOC: LegalTocItem[] = [
  { id: 'pham-vi', title: '1. Phạm vi áp dụng' },
  { id: 'thu-thap', title: '2. Dữ liệu thu thập' },
  { id: 'muc-dich', title: '3. Mục đích và cơ sở xử lý' },
  { id: 'luu-tru', title: '4. Lưu trữ và thời hạn' },
  { id: 'chia-se', title: '5. Chia sẻ với bên thứ ba' },
  { id: 'cookie', title: '6. Cookie và phân tích' },
  { id: 'quyen', title: '7. Quyền của bạn' },
  { id: 'bao-mat', title: '8. Bảo mật kỹ thuật' },
  { id: 'tre-em', title: '9. Người dùng dưới 18 tuổi' },
  { id: 'thay-doi', title: '10. Thay đổi và liên hệ' },
];

export default function PrivacyPage() {
  return (
    <LegalLayout
      badge="Bảo vệ dữ liệu"
      title="Chính sách Bảo mật Thông tin"
      updated="Tháng 11 năm 2026"
      toc={TOC}
      intro={
        <p>
          Chính sách này giải thích {BRAND.name} thu thập những dữ liệu nào khi bạn sử dụng website và dịch vụ tạo video,
          vì sao chúng tôi cần chúng, lưu ở đâu, chia sẻ với ai và bạn có thể làm gì với dữ liệu của mình. Vui lòng đọc cùng{' '}
          <Link href="/terms" className="text-[#FF9F1C] hover:underline">Điều khoản dịch vụ</Link>.
        </p>
      }
    >
      <LegalSection id="pham-vi" title="1. Phạm vi áp dụng">
        <p>
          Chính sách áp dụng cho website {BRAND.domain}, trang tạo video, trang hồ sơ, cài đặt và mọi tương tác với hệ thống
          của chúng tôi, kể cả email hệ thống gửi cho bạn.
        </p>
        <p>
          Đơn vị vận hành và chịu trách nhiệm về dữ liệu cá nhân là <strong className="text-[#F8FAFC]">{BRAND.companyName}</strong>,
          địa chỉ {BRAND.address}.
        </p>
        <OwnerNote>mã số doanh nghiệp, cơ quan cấp và ngày cấp giấy chứng nhận đăng ký doanh nghiệp.</OwnerNote>
      </LegalSection>

      <LegalSection id="thu-thap" title="2. Dữ liệu chúng tôi thu thập">
        <p>Chúng tôi chỉ thu thập dữ liệu cần để vận hành dịch vụ, bảo mật tài khoản và đối soát thanh toán. Cụ thể:</p>
        <LegalTable
          headers={['Nhóm dữ liệu', 'Ví dụ', 'Vì sao cần']}
          rows={[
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
          ]}
        />
        <p>
          Chúng tôi <strong className="text-[#F8FAFC]">không yêu cầu và không lưu</strong> số thẻ ngân hàng hay thông tin
          thẻ tín dụng. Thanh toán thực hiện bằng chuyển khoản.
        </p>
        <p>
          Khi viết câu lệnh hoặc tải ảnh lên, vui lòng không đưa vào thông tin nhạy cảm như giấy tờ tùy thân, số tài khoản,
          thông tin sức khỏe hay dữ liệu riêng tư của người khác mà bạn không có quyền sử dụng.
        </p>
      </LegalSection>

      <LegalSection id="muc-dich" title="3. Mục đích và cơ sở xử lý">
        <LegalList
          items={[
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
          ]}
        />
        <OwnerNote>căn cứ xử lý dữ liệu cụ thể theo Nghị định 13/2023/NĐ-CP và cam kết bảo vệ dữ liệu cá nhân của công ty.</OwnerNote>
      </LegalSection>

      <LegalSection id="luu-tru" title="4. Lưu trữ và thời hạn">
        <p>
          <strong className="text-[#F8FAFC]">Hồ sơ và tác vụ</strong> được lưu trên nền tảng cơ sở dữ liệu và xác thực của Supabase,
          được bảo vệ bằng kiểm soát truy cập theo dòng dữ liệu (Row Level Security). Mỗi người chỉ đọc được dữ liệu của chính mình.
        </p>
        <p>
          <strong className="text-[#F8FAFC]">Video kết xuất và ảnh tham chiếu</strong> được lưu trên máy chủ lưu trữ riêng biệt
          với kiểm soát quyền truy cập nghiêm ngặt. Đường dẫn tải video là liên kết có chữ ký xác thực, hết hạn sau{' '}
          <strong className="text-[#F8FAFC]">10 phút</strong>. Ảnh tham chiếu nằm trong kho riêng tư, không công khai.
        </p>
        <p>Thời hạn lưu trữ:</p>
        <LegalTable
          headers={['Loại dữ liệu', 'Thời hạn lưu']}
          rows={[
            ['Tài khoản và hồ sơ', 'Đến khi bạn yêu cầu xóa tài khoản, trừ dữ liệu phải giữ theo quy định pháp luật'],
            ['Đơn hàng và giao dịch', <>Theo thời hạn lưu chứng từ kế toán. <OwnerNote>số năm lưu trữ.</OwnerNote></>],
            ['Video kết xuất', <>Trong thời gian bạn còn tài khoản và theo chính sách lưu trữ của hệ thống. <OwnerNote>số ngày lưu video trước khi xóa tự động.</OwnerNote></>],
            ['Ảnh tham chiếu', <>Gắn với tác vụ tương ứng. <OwnerNote>thời hạn xóa ảnh tải lên.</OwnerNote></>],
            ['Nhật ký kỹ thuật', <>Chỉ giữ trong thời gian cần thiết cho bảo mật và khắc phục sự cố. <OwnerNote>số ngày.</OwnerNote></>],
          ]}
        />
      </LegalSection>

      <LegalSection id="chia-se" title="5. Chia sẻ với bên thứ ba">
        <p>
          {BRAND.name} <strong className="text-[#F8FAFC]">không bán và không cho thuê</strong> dữ liệu cá nhân. Chúng tôi chỉ
          chuyển dữ liệu tối thiểu cho các đối tác kỹ thuật cần thiết để hoàn tất dịch vụ:
        </p>
        <LegalTable
          headers={['Đối tác', 'Mục đích', 'Dữ liệu được chuyển']}
          rows={[
            ['SePay', 'Xác thực giao dịch chuyển khoản ngân hàng', 'Mã giao dịch, số tiền, nội dung chuyển khoản'],
            ['Supabase', 'Đăng nhập và cơ sở dữ liệu', 'Email, hồ sơ, lịch sử tác vụ'],
            ['Cụm GPU và nhà cung cấp mô hình AI', 'Kết xuất video', 'Câu lệnh, ảnh tham chiếu, thông số video'],
            ['Dịch vụ gửi email giao dịch', 'Gửi email xác thực và thông báo tài khoản', 'Email nhận, nội dung thông báo'],
            ['Google (Tag Manager, Analytics)', 'Đo lường sử dụng website, chỉ khi bạn đồng ý', 'Sự kiện truy cập đã ẩn danh'],
          ]}
        />
        <p>
          Các đối tác chỉ được xử lý dữ liệu theo hướng dẫn của chúng tôi và không được dùng cho mục đích khác.
        </p>
        <OwnerNote>thông tin đơn vị lưu trữ dữ liệu tại Việt Nam nếu có yêu cầu lưu trữ nội địa; danh sách đối tác xử lý dữ liệu cập nhật.</OwnerNote>
      </LegalSection>

      <LegalSection id="cookie" title="6. Cookie và phân tích">
        <LegalTable
          headers={['Cookie hoặc lưu trữ', 'Loại', 'Bắt buộc?', 'Mục đích']}
          rows={[
            ['Phiên đăng nhập Supabase', 'Cookie', 'Có', 'Giữ bạn đăng nhập an toàn giữa các lần truy cập'],
            ['sn_cookie_consent', 'Bộ nhớ trình duyệt', 'Có', 'Ghi nhớ lựa chọn cookie của bạn'],
            ['Google Tag Manager và Analytics', 'Cookie phân tích', 'Không', 'Chỉ được bật khi bạn chấp nhận trên banner cookie'],
          ]}
        />
        <p>
          Chúng tôi dùng Google Consent Mode v2. Nếu bạn từ chối, cookie phân tích không được bật. Cookie quảng cáo
          luôn ở trạng thái tắt, nên chúng tôi không dùng dữ liệu của bạn để cá nhân hóa quảng cáo. Bạn có thể đổi lựa chọn bất cứ lúc nào
          trong mục <Link href="/settings" className="text-[#FF9F1C] hover:underline">Cài đặt</Link>, phần Lựa chọn cookie phân tích.
        </p>
      </LegalSection>

      <LegalSection id="quyen" title="7. Quyền của bạn">
        <p>Bạn có quyền:</p>
        <LegalList
          items={[
            <><strong className="text-[#F8FAFC]">Truy cập:</strong> xem hồ sơ, số dư, lịch sử tác vụ ngay trong trang Hồ sơ.</>,
            <><strong className="text-[#F8FAFC]">Chỉnh sửa:</strong> đổi tên hiển thị, giới thiệu, lĩnh vực và màu avatar trong trang Hồ sơ; đổi mặc định video trong Cài đặt.</>,
            <><strong className="text-[#F8FAFC]">Xóa:</strong> yêu cầu xóa tài khoản và dữ liệu cá nhân, trừ dữ liệu chúng tôi buộc phải giữ theo pháp luật.</>,
            <><strong className="text-[#F8FAFC]">Rút lại đồng ý:</strong> đặt lại lựa chọn cookie trong Cài đặt bất cứ lúc nào.</>,
            <><strong className="text-[#F8FAFC]">Phản đối hoặc hạn chế</strong> một số cách xử lý dữ liệu, và <strong className="text-[#F8FAFC]">khiếu nại</strong> với cơ quan có thẩm quyền.</>,
          ]}
        />
        <p>
          Để thực hiện quyền, bấm <strong className="text-[#F8FAFC]">Gửi yêu cầu</strong> trong mục Cài đặt, hoặc gửi email tới{' '}
          <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a>{' '}
          từ đúng địa chỉ email đăng nhập. Chúng tôi xác minh quyền của người gửi trước khi xử lý để tránh lộ dữ liệu cho người khác.
        </p>
        <OwnerNote>thời gian phản hồi yêu cầu và thời gian hoàn tất việc xóa dữ liệu sau khi tài khoản bị xóa.</OwnerNote>
      </LegalSection>

      <LegalSection id="bao-mat" title="8. Bảo mật kỹ thuật">
        <p>
          Chúng tôi áp dụng nhiều lớp bảo vệ: website chỉ hoạt động qua HTTPS, bật HSTS, chống nhúng trang vào website khác,
          giới hạn tần suất thao tác nhạy cảm và khóa dịch vụ của cơ sở dữ liệu chỉ tồn tại trên máy chủ. Chi tiết xem tại{' '}
          <Link href="/security" className="text-[#FF9F1C] hover:underline">trang Bảo mật</Link>.
        </p>
        <p>
          Không có hệ thống nào an toàn tuyệt đối. Nếu phát hiện sự cố có thể ảnh hưởng đến dữ liệu của bạn, chúng tôi sẽ thông báo
          và hướng dẫn bạn các bước cần làm. Lỗ hổng có thể báo cáo qua địa chỉ công bố tại <code className="text-[#CBD5E1]">/.well-known/security.txt</code>.
        </p>
      </LegalSection>

      <LegalSection id="tre-em" title="9. Người dùng dưới 18 tuổi">
        <p>
          Dịch vụ dành cho người từ đủ 18 tuổi, hoặc người dưới 18 tuổi đã có sự đồng ý của cha mẹ hoặc người giám hộ.
          Nếu chúng tôi phát hiện tài khoản được tạo mà không đủ điều kiện, chúng tôi có thể khóa tài khoản và xóa dữ liệu liên quan.
        </p>
      </LegalSection>

      <LegalSection id="thay-doi" title="10. Thay đổi và liên hệ">
        <p>
          Khi chính sách thay đổi, chúng tôi cập nhật ngày ở đầu trang và thông báo trên website với những thay đổi quan trọng.
          Tiếp tục sử dụng dịch vụ sau khi thay đổi có hiệu lực đồng nghĩa với việc bạn chấp nhận nội dung mới.
        </p>
        <LegalList
          items={[
            <>Email: <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a></>,
            <>Hotline: {BRAND.hotline} (8:00 – 20:00)</>,
            <>Địa chỉ: {BRAND.address}</>,
          ]}
        />
      </LegalSection>
    </LegalLayout>
  );
}
