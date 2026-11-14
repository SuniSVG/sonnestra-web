import React from 'react';
import { withSeo } from '@/lib/seo/meta';
import Link from '@/components/i18n/LocalizedLink';
import type { Metadata } from 'next';
import { BRAND } from '@/config/brand';
import { LegalLayout, LegalSection, LegalList, OwnerNote, type LegalTocItem } from '@/components/LegalLayout';
import { getLocale } from '@/lib/i18n/server';
import { siteOrigin } from '@/lib/seo/site';

export async function generateMetadata(): Promise<Metadata> {
  const en = (await getLocale()) === 'en';
  return withSeo({
    title: en ? `Copyright & Takedowns - ${BRAND.name}` : `Bản quyền & gỡ nội dung - ${BRAND.name}`,
    description: en
      ? `The copyright notice process, counter-notices and repeat-infringer policy of ${BRAND.name}.`
      : `Quy trình thông báo vi phạm bản quyền, phản đối và chính sách tài khoản tái phạm của ${BRAND.name}.`,
  }, '/copyright', en);
}

export default async function CopyrightPage() {
  const en = (await getLocale()) === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);

  const TOC: LegalTocItem[] = [
    { id: 'quyen-ban', title: v('1. Quyền đối với nội dung', '1. Rights in content') },
    { id: 'vi-pham', title: v('2. Nội dung bạn không được tải lên', '2. Content you may not upload') },
    { id: 'thong-bao', title: v('3. Thông báo vi phạm bản quyền', '3. Copyright infringement notices') },
    { id: 'phan-doi', title: v('4. Phản đối và khôi phục', '4. Counter-notices and reinstatement') },
    { id: 'tai-pham', title: v('5. Tài khoản tái phạm', '5. Repeat infringers') },
    { id: 'thuc-thi', title: v('6. Thực thi và giới hạn', '6. Enforcement and limits') },
  ];

  const mail = (
    <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">
      {BRAND.supportEmail}
    </a>
  );

  return (
    <LegalLayout
        path="/copyright"
        origin={siteOrigin()}
      badge={v('Sở hữu trí tuệ', 'Intellectual property')}
      title={v('Bản quyền & gỡ nội dung', 'Copyright & Takedowns')}
      updated={v('Tháng 11 năm 2026', 'November 2026')}
      toc={TOC}
      intro={
        en ? (
          <p>
            This page describes how {BRAND.name} handles intellectual property claims and how rights holders can request removal of
            content. Your rights in your content are set out in the{' '}
            <Link href="/terms" className="text-[#FF9F1C] hover:underline">Terms of Service</Link>, section 5.
          </p>
        ) : (
          <p>
            Trang này mô tả cách {BRAND.name} xử lý các khiếu nại về quyền sở hữu trí tuệ và cách chủ sở hữu quyền có thể yêu cầu gỡ nội dung.
            Quyền đối với nội dung của bạn được quy định trong{' '}
            <Link href="/terms" className="text-[#FF9F1C] hover:underline">Điều khoản dịch vụ</Link>, mục 5.
          </p>
        )
      }
    >
      <LegalSection id="quyen-ban" title={v('1. Quyền đối với nội dung', '1. Rights in content')}>
        <p>
          {v(
            'Bạn giữ quyền đối với câu lệnh, hình ảnh và âm thanh bạn tải lên, và bảo đảm bạn có quyền sử dụng chúng. Video kết xuất thành công từ tài khoản của bạn được sử dụng theo điều khoản đã nêu trong Điều khoản dịch vụ.',
            'You keep the rights to the prompts, images and audio you upload, and you warrant that you have the right to use them. Videos successfully rendered from your account are used under the terms set out in the Terms of Service.'
          )}
        </p>
        <p>
          {v(
            `${BRAND.name} giữ quyền đối với thương hiệu, giao diện, mã nguồn và công nghệ của hệ thống.`,
            `${BRAND.name} retains the rights to its brand, interface, source code and system technology.`
          )}
        </p>
      </LegalSection>

      <LegalSection id="vi-pham" title={v('2. Nội dung bạn không được tải lên', '2. Content you may not upload')}>
        <LegalList
          items={
            en
              ? [
                  'Copyrighted images, video, music or voices that you do not have the right to use.',
                  'Third-party trademarks, logos or fictional characters used to create content that causes confusion about origin or affiliation.',
                  'Verbatim copies of copyrighted works to include in, or redistribute as, a video.',
                ]
              : [
                  'Hình ảnh, video, âm nhạc hoặc giọng nói có bản quyền mà bạn không có quyền sử dụng.',
                  'Nhãn hiệu, logo hoặc nhân vật hư cấu của bên thứ ba để tạo nội dung gây nhầm lẫn về nguồn gốc hoặc sự liên kết.',
                  'Nội dung sao chép nguyên văn tác phẩm có bản quyền để đưa vào hoặc phân phối lại dưới dạng video.',
                ]
          }
        />
        <OwnerNote>
          {v(
            'xác định các trường hợp sử dụng hợp lý được chấp nhận và ranh giới với nội dung phái sinh, theo quy định của pháp luật Việt Nam về quyền tác giả.',
            'defining the permitted fair-use cases and the boundary with derivative content, under Vietnamese copyright law.'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="thong-bao" title={v('3. Thông báo vi phạm bản quyền', '3. Copyright infringement notices')}>
        <p>
          {en ? (
            <>
              If you are the owner or an authorised agent of a work and believe content on {BRAND.name} infringes your rights, send a notice
              to {mail} with the subject “Copyright notice”, including:
            </>
          ) : (
            <>
              Nếu bạn là chủ sở hữu hoặc người được ủy quyền của một tác phẩm và cho rằng nội dung trên {BRAND.name} xâm phạm quyền của bạn, hãy
              gửi thông báo đến {mail} với tiêu đề &quot;Thông báo bản quyền&quot;, gồm:
            </>
          )}
        </p>
        <LegalList
          items={
            en
              ? [
                  'Your contact information: full name, email and phone number.',
                  'A description of the infringed work and evidence of ownership or authorisation.',
                  'The exact link to the content to be removed on the service.',
                  'A good-faith statement that the use is not authorised by the rights owner, and a statement that the information in the notice is accurate.',
                  'Your signature or electronic confirmation.',
                ]
              : [
                  'Thông tin liên hệ của bạn: họ tên, email, số điện thoại.',
                  'Mô tả tác phẩm bị xâm phạm và bằng chứng quyền sở hữu hoặc ủy quyền.',
                  'Đường dẫn chính xác đến nội dung cần gỡ trên dịch vụ.',
                  'Tuyên bố thiện chí rằng việc sử dụng chưa được chủ sở hữu quyền cho phép, và tuyên bố thông tin trong thông báo là chính xác.',
                  'Chữ ký hoặc xác nhận điện tử của người gửi.',
                ]
          }
        />
        <p>
          {v(
            'Thông báo thiếu thông tin có thể không được xử lý. Gửi thông báo sai sự thật có thể gây trách nhiệm pháp lý cho người gửi.',
            'Notices missing information may not be processed. Submitting a knowingly false notice may create legal liability for the sender.'
          )}
        </p>
      </LegalSection>

      <LegalSection id="phan-doi" title={v('4. Phản đối và khôi phục', '4. Counter-notices and reinstatement')}>
        <p>
          {v(
            'Khi nội dung bị gỡ theo thông báo, chúng tôi thông báo cho người tạo nội dung. Người tạo có thể gửi phản đối kèm căn cứ hợp pháp để yêu cầu khôi phục. Nếu bên khiếu nại không khởi kiện hoặc không có thông báo về việc tiếp tục tranh chấp trong thời hạn hợp lý, nội dung có thể được khôi phục.',
            'When content is removed following a notice, we inform the content creator. The creator may send a counter-notice with a lawful basis to request reinstatement. If the complainant does not file a lawsuit or give notice of continuing the dispute within a reasonable time, the content may be reinstated.'
          )}
        </p>
        <OwnerNote>
          {v(
            'thời hạn xử lý thông báo, thời hạn chờ phản đối và quy trình chuyển tiếp thông báo cho các bên.',
            'notice processing timeframe, waiting period for counter-notices and the process for forwarding notices to the parties.'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="tai-pham" title={v('5. Tài khoản tái phạm', '5. Repeat infringers')}>
        <p>
          {en ? (
            <>
              We may suspend or terminate accounts with multiple confirmed copyright infringements. Remaining credits on a suspended account
              are handled under the <Link href="/refund" className="text-[#FF9F1C] hover:underline">Refund Policy</Link>.
            </>
          ) : (
            <>
              Chúng tôi có thể tạm khóa hoặc chấm dứt tài khoản có nhiều vi phạm bản quyền được xác nhận. Credit còn lại của tài khoản bị khóa
              được xử lý theo <Link href="/refund" className="text-[#FF9F1C] hover:underline">Chính sách hoàn tiền</Link>.
            </>
          )}
        </p>
      </LegalSection>

      <LegalSection id="thuc-thi" title={v('6. Thực thi và giới hạn', '6. Enforcement and limits')}>
        <p>
          {v(
            'Chúng tôi xử lý thông báo theo quy định pháp luật Việt Nam và điều khoản dịch vụ. Chúng tôi không phải là bên giải quyết tranh chấp quyền sở hữu giữa các cá nhân hoặc tổ chức và không đưa ra nhận định pháp lý thay cho cơ quan có thẩm quyền.',
            'We process notices under Vietnamese law and the Terms of Service. We are not a party that resolves ownership disputes between individuals or organisations, and we do not issue legal rulings in place of competent authorities.'
          )}
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
