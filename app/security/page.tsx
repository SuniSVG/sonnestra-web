import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BRAND } from '@/config/brand';
import { LegalLayout, LegalSection, LegalTable, LegalList, OwnerNote, type LegalTocItem } from '@/components/LegalLayout';

export const metadata: Metadata = {
  title: `Bảo mật Hệ thống & Tài khoản - ${BRAND.name}`,
  description: 'Cách SONNESTRA bảo vệ tài khoản, dữ liệu, video, ảnh tham chiếu và thanh toán; cách báo cáo lỗ hổng bảo mật.',
};

const TOC: LegalTocItem[] = [
  { id: 'tong-quan', title: '1. Tổng quan' },
  { id: 'xac-thuc', title: '2. Xác thực đăng nhập' },
  { id: 'phien', title: '3. Phiên làm việc' },
  { id: 'truyen-tai', title: '4. Mã hóa khi truyền' },
  { id: 'phan-quyen', title: '5. Phân quyền dữ liệu' },
  { id: 'tep', title: '6. Video và ảnh tham chiếu' },
  { id: 'thanh-toan', title: '7. Thanh toán' },
  { id: 'chong-lam-dung', title: '8. Chống lạm dụng' },
  { id: 'trinh-duyet', title: '9. Bảo vệ trình duyệt' },
  { id: 'bi-mat-cau-hinh', title: '10. Khóa bí mật và cấu hình' },
  { id: 'vai-tro-ban', title: '11. Vai trò của bạn' },
  { id: 'bao-cao', title: '12. Báo cáo lỗ hổng' },
  { id: 'su-co', title: '13. Ứng phó sự cố' },
];

export default function SecurityPage() {
  return (
    <LegalLayout
      badge="Bảo mật"
      title="Bảo mật Hệ thống & Tài khoản"
      updated="Tháng 11 năm 2026"
      toc={TOC}
      intro={
        <p>
          Trang này mô tả các biện pháp bảo mật đang áp dụng tại {BRAND.name} để bảo vệ tài khoản và dữ liệu của bạn, đồng thời
          hướng dẫn cách bạn có thể góp phần giữ tài khoản an toàn. Thông tin về việc thu thập và xử lý dữ liệu xem tại{' '}
          <Link href="/privacy" className="text-[#FF9F1C] hover:underline">Chính sách bảo mật</Link>.
        </p>
      }
    >
      <LegalSection id="tong-quan" title="1. Tổng quan">
        <p>Chúng tôi bảo vệ dữ liệu theo nhiều lớp, để một lỗi ở một lớp không làm lộ toàn bộ hệ thống:</p>
        <LegalList
          items={[
            'Đăng nhập không cần mật khẩu, giảm nguy cơ lộ mật khẩu tái sử dụng.',
            'Máy chủ xác minh phiên đăng nhập trước khi xử lý mọi yêu cầu nhạy cảm, không tin vào thông tin do trình duyệt tự khai.',
            'Khóa quản trị cơ sở dữ liệu chỉ tồn tại trên máy chủ, không xuất hiện trong trình duyệt.',
            'Video và ảnh tham chiếu được truy cập qua liên kết có chữ ký và thời hạn ngắn.',
          ]}
        />
      </LegalSection>

      <LegalSection id="xac-thuc" title="2. Xác thực đăng nhập">
        <p>
          Bạn đăng nhập bằng một trong hai cách:
        </p>
        <LegalList
          items={[
            <>
              <strong className="text-[#F8FAFC]">Liên kết qua email (magic link):</strong> nhập email, bấm liên kết trong thư gửi tới hộp thư của bạn.
              Liên kết chỉ đăng nhập được vào tài khoản gắn với đúng địa chỉ email đó, và được xác nhận tại trang xác thực của hệ thống.
            </>,
            <>
              <strong className="text-[#F8FAFC]">Tài khoản Google:</strong> xác thực qua Google với giao thức OAuth, chúng tôi không nhận mật khẩu Google của bạn.
            </>,
          ]}
        />
        <p>
          Chúng tôi không lưu mật khẩu, vì dịch vụ không dùng mật khẩu. Vì vậy, <strong className="text-[#F8FAFC]">hộp thư email đăng nhập chính là chìa khóa tài khoản</strong>.
          Hãy bảo vệ hộp thư đó bằng xác thực hai lớp của nhà cung cấp email.
        </p>
      </LegalSection>

      <LegalSection id="phien" title="3. Phiên làm việc">
        <p>
          Phiên đăng nhập được lưu trong cookie do hệ thống xác thực quản lý. Cookie phiên được gửi đi khi cần và được làm mới tự động trong
          quá trình sử dụng.
        </p>
        <LegalList
          items={[
            <>Đăng xuất khỏi thiết bị hiện tại: bấm đăng xuất trên thanh điều hướng.</>,
            <>Đăng xuất khỏi <strong className="text-[#F8FAFC]">mọi thiết bị</strong>: vào <Link href="/settings" className="text-[#FF9F1C] hover:underline">Cài đặt</Link>, mục Tài khoản và bảo mật. Phiên ở tất cả thiết bị sẽ kết thúc, bạn cần đăng nhập lại.</>,
          ]}
        />
        <p>Hãy dùng chức năng này khi đăng nhập trên máy công cộng hoặc khi nghi ngờ tài khoản bị truy cập trái phép.</p>
      </LegalSection>

      <LegalSection id="truyen-tai" title="4. Mã hóa khi truyền dữ liệu">
        <LegalList
          items={[
            'Website chỉ hoạt động qua HTTPS. Trình duyệt được yêu cầu luôn dùng HTTPS cho tên miền này (HSTS), kể cả khi bạn gõ địa chỉ không có https://.',
            'Kết nối giữa website, cơ sở dữ liệu và máy chủ xử lý đều đi qua kênh được mã hóa.',
            'Liên kết tải video là HTTPS và có chữ ký xác thực.',
          ]}
        />
      </LegalSection>

      <LegalSection id="phan-quyen" title="5. Phân quyền dữ liệu">
        <p>
          Các bảng dữ liệu người dùng được bật <strong className="text-[#F8FAFC]">Row Level Security (RLS)</strong> ngay từ migration đầu tiên.
          Nhờ đó, ở tầng cơ sở dữ liệu, mỗi tài khoản chỉ đọc và ghi được dữ liệu của chính mình, kể cả khi có lỗi ở tầng ứng dụng.
        </p>
        <LegalList
          items={[
            'Quyền quản trị viên được kiểm tra trên máy chủ, không dựa vào thông tin do trình duyệt gửi lên.',
            'Các thao tác quản trị (duyệt thanh toán, cộng hoặc trừ credit) được ghi nhận và chỉ dành cho tài khoản quản trị được cấp quyền.',
            'Khóa dịch vụ có quyền truy cập đầy đủ chỉ được dùng trên máy chủ và worker xử lý, không bao giờ gửi tới trình duyệt.',
          ]}
        />
      </LegalSection>

      <LegalSection id="tep" title="6. Video và ảnh tham chiếu">
        <LegalTable
          headers={['Loại tệp', 'Cách bảo vệ']}
          rows={[
            [
              'Video kết xuất',
              'Chỉ tải được qua liên kết có chữ ký, gắn với đường dẫn cụ thể và hết hạn sau 10 phút. Sao chép liên kết để dùng sau thời hạn này sẽ không còn hiệu lực.',
            ],
            [
              'Ảnh tham chiếu',
              'Lưu trong kho riêng tư, không công khai. Tải lên bằng liên kết tải lên có thời hạn do máy chủ cấp. Giới hạn 10 MB và chỉ chấp nhận PNG, JPEG, WebP.',
            ],
            [
              'Ảnh tham chiếu khi kết xuất',
              'Worker tải ảnh bằng quyền dịch vụ nội bộ và kiểm tra chữ ký định dạng tệp trước khi xử lý, không chỉ dựa vào đuôi tệp.',
            ],
          ]}
        />
        <OwnerNote>thời hạn tự động xóa video và ảnh tham chiếu sau khi tác vụ hoàn tất (xem thêm mục Lưu trữ trong Chính sách bảo mật).</OwnerNote>
      </LegalSection>

      <LegalSection id="thanh-toan" title="7. Thanh toán">
        <LegalList
          items={[
            'Thanh toán bằng chuyển khoản ngân hàng. Chúng tôi không thu thập và không lưu thông tin thẻ.',
            'Thông báo giao dịch từ SePay được xác thực bằng khóa API. Hệ thống so sánh khóa theo cách chống dò thời gian (constant-time), nên không thể đoán khóa qua thời gian phản hồi.',
            'Credit chỉ được cộng khi giao dịch khớp với đơn hàng và nội dung chuyển khoản. Giao dịch không khớp được đối soát thủ công.',
          ]}
        />
      </LegalSection>

      <LegalSection id="chong-lam-dung" title="8. Chống lạm dụng">
        <p>Một số thao tác có giới hạn tần suất để ngăn tự động hóa và tấn công dò tìm:</p>
        <LegalTable
          headers={['Thao tác', 'Giới hạn']}
          rows={[
            ['Đặt đơn nạp credit', '5 lần mỗi phút cho mỗi tài khoản'],
            ['Cập nhật hồ sơ và cài đặt', '20 lần mỗi phút cho mỗi tài khoản'],
          ]}
        />
        <p>
          Giới hạn hiện là lớp bảo vệ cơ bản và được đếm theo từng máy chủ xử lý. Khi hạ tầng mở rộng, chúng tôi sẽ chuyển sang bộ đếm dùng chung.
        </p>
      </LegalSection>

      <LegalSection id="trinh-duyet" title="9. Bảo vệ trình duyệt">
        <p>Website gửi các tiêu đề bảo mật sau để bảo vệ bạn khi duyệt web:</p>
        <LegalTable
          headers={['Tiêu đề', 'Tác dụng']}
          rows={[
            ['X-Frame-Options: DENY', 'Không cho website khác nhúng trang này vào khung, chống tấn công giả mạo thao tác (clickjacking)'],
            ['X-Content-Type-Options: nosniff', 'Trình duyệt không tự đoán kiểu tệp, giảm rủi ro thực thi nội dung sai kiểu'],
            ['Referrer-Policy: strict-origin-when-cross-origin', 'Hạn chế thông tin địa chỉ trang được gửi sang website khác'],
            ['Permissions-Policy', 'Tắt quyền truy cập camera, micro và vị trí địa lý cho trang'],
            ['Strict-Transport-Security (HSTS)', 'Buộc trình duyệt dùng HTTPS cho tên miền'],
            ['Content-Security-Policy (đang giám sát)', 'Giới hạn nguồn script, kết nối và tài nguyên. Hiện đang ở chế độ báo cáo, sẽ bật chính thức sau khi rà soát cảnh báo'],
          ]}
        />
      </LegalSection>

      <LegalSection id="bi-mat-cau-hinh" title="10. Khóa bí mật và cấu hình">
        <LegalList
          items={[
            'Các khóa bí mật (khóa dịch vụ cơ sở dữ liệu, khóa API thanh toán, khóa truy cập mô hình AI, khóa ký liên kết) chỉ được lưu trong biến môi trường trên máy chủ.',
            'Khóa mô hình AI và khóa xử lý nằm trên máy chủ worker riêng, không đưa vào mã nguồn website hay trình duyệt.',
            'Khi nghi ngờ một khóa bị lộ, chúng tôi thu hồi và cấp khóa mới ngay, rồi cập nhật lại cấu hình trên các máy chủ liên quan.',
          ]}
        />
      </LegalSection>

      <LegalSection id="vai-tro-ban" title="11. Vai trò của bạn">
        <p>Bạn có thể giúp giữ tài khoản an toàn bằng cách:</p>
        <LegalList
          items={[
            'Bảo vệ hộp thư email đăng nhập bằng mật khẩu mạnh và xác thực hai lớp.',
            'Không chia sẻ liên kết đăng nhập gửi qua email cho bất kỳ ai, kể cả người tự xưng là nhân viên hỗ trợ.',
            'Đăng xuất khi dùng máy tính công cộng hoặc máy dùng chung.',
            'Không đưa thông tin nhạy cảm (giấy tờ tùy thân, số tài khoản, mật khẩu) vào câu lệnh hoặc ảnh tải lên.',
            'Liên hệ ngay nếu thấy giao dịch hoặc hoạt động lạ trong tài khoản.',
          ]}
        />
        <p>
          Nhân viên {BRAND.name} không bao giờ yêu cầu bạn cung cấp mật khẩu email, mã xác thực hai lớp hoặc chuyển tiền tới tài khoản cá nhân.
        </p>
      </LegalSection>

      <LegalSection id="bao-cao" title="12. Báo cáo lỗ hổng bảo mật">
        <p>
          Nếu bạn phát hiện lỗ hổng bảo mật, vui lòng báo cho chúng tôi trước khi công bố. Gửi email tới{' '}
          <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a>, tiêu đề bắt đầu bằng
          &quot;[Security]&quot;. Thông tin liên hệ được công bố theo chuẩn tại{' '}
          <code className="text-[#CBD5E1]">/.well-known/security.txt</code>.
        </p>
        <p>Để giúp chúng tôi tái hiện lỗi nhanh, hãy mô tả:</p>
        <LegalList
          items={[
            'Vị trí lỗi (đường dẫn trang hoặc API) và các bước tái hiện.',
            'Tác động bạn cho là có thể xảy ra.',
            'Không truy cập, sửa hoặc xóa dữ liệu của người khác khi thử nghiệm. Dừng lại ngay nếu thấy dữ liệu không thuộc về bạn.',
          ]}
        />
        <OwnerNote>thời hạn phản hồi báo cáo bảo mật, cam kết ghi nhận người báo cáo và các điều kiện áp dụng cho nghiên cứu bảo mật có thiện chí.</OwnerNote>
      </LegalSection>

      <LegalSection id="su-co" title="13. Ứng phó sự cố">
        <p>
          Khi phát hiện sự cố có thể ảnh hưởng đến dữ liệu, chúng tôi khoanh vùng và khắc phục, rà soát nguyên nhân, và thông báo tới những người dùng bị ảnh hưởng
          kèm hướng dẫn các bước cần làm, chẳng hạn đổi email đăng nhập hoặc đăng xuất khỏi mọi thiết bị.
        </p>
        <OwnerNote>quy trình và thời hạn thông báo sự cố cho cơ quan có thẩm quyền và người dùng theo quy định hiện hành (Nghị định 13/2023/NĐ-CP).</OwnerNote>
      </LegalSection>
    </LegalLayout>
  );
}
