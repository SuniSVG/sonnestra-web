import React from 'react';
import { pageSeo } from '@/lib/seo/pages';
import Link from '@/components/i18n/LocalizedLink';
import type { Metadata } from 'next';
import { BRAND } from '@/config/brand';
import { LegalLayout, LegalSection, LegalList, OwnerNote, type LegalTocItem } from '@/components/LegalLayout';
import { getLocale } from '@/lib/i18n/server';
import { siteOrigin } from '@/lib/seo/site';
import { pick } from '@/lib/i18n/pick';

export async function generateMetadata(): Promise<Metadata> {
  return pageSeo('copyright', await getLocale());
}

export default async function CopyrightPage() {
  const locale = await getLocale();
  const v = (vi: string, e: string, z?: string) => pick(locale, { en: e, vi: vi, zh: z ?? e });

  const TOC: LegalTocItem[] = [
    { id: 'quyen-ban', title: v('1. Quyền đối với nội dung', '1. Rights in content', '1. 对内容的权利') },
    { id: 'vi-pham', title: v('2. Nội dung bạn không được tải lên', '2. Content you may not upload', '2. 你不得上传的内容') },
    { id: 'thong-bao', title: v('3. Thông báo vi phạm bản quyền', '3. Copyright infringement notices', '3. 版权侵权通知') },
    { id: 'phan-doi', title: v('4. Phản đối và khôi phục', '4. Counter-notices and reinstatement', '4. 异议与恢复') },
    { id: 'tai-pham', title: v('5. Tài khoản tái phạm', '5. Repeat infringers', '5. 重复侵权者') },
    { id: 'thuc-thi', title: v('6. Thực thi và giới hạn', '6. Enforcement and limits', '6. 执行与限制') },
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
      badge={v('Sở hữu trí tuệ', 'Intellectual property', '知识产权')}
      title={v('Bản quyền & gỡ nội dung', 'Copyright & Takedowns', '版权与内容下架')}
      updated={v('Tháng 11 năm 2026', 'November 2026', '2026 年 11 月')}
      toc={TOC}
      intro={pick(locale, {
        en: (
          <p>
            This page describes how {BRAND.name} handles intellectual property claims and how rights holders can request removal of
            content. Your rights in your content are set out in the{' '}
            <Link href="/terms" className="text-[#FF9F1C] hover:underline">Terms of Service</Link>, section 5.
          </p>
        ),
        vi: (
          <p>
            Trang này mô tả cách {BRAND.name} xử lý các khiếu nại về quyền sở hữu trí tuệ và cách chủ sở hữu quyền có thể yêu cầu gỡ nội dung.
            Quyền đối với nội dung của bạn được quy định trong{' '}
            <Link href="/terms" className="text-[#FF9F1C] hover:underline">Điều khoản dịch vụ</Link>, mục 5.
          </p>
        ),
        zh: (
          <p>
            本页说明 {BRAND.name} 如何处理知识产权主张，以及权利人如何请求移除内容。你对自己内容所享有的权利，载于
            <Link href="/terms" className="text-[#FF9F1C] hover:underline">服务条款</Link>第 5 条。
          </p>
        ),
      })}
    >
      <LegalSection id="quyen-ban" title={v('1. Quyền đối với nội dung', '1. Rights in content', '1. 对内容的权利')}>
        <p>
          {v(
            'Bạn giữ quyền đối với câu lệnh, hình ảnh và âm thanh bạn tải lên, và bảo đảm bạn có quyền sử dụng chúng. Video kết xuất thành công từ tài khoản của bạn được sử dụng theo điều khoản đã nêu trong Điều khoản dịch vụ.',
            'You keep the rights to the prompts, images and audio you upload, and you warrant that you have the right to use them. Videos successfully rendered from your account are used under the terms set out in the Terms of Service.',
            '你保留对所上传提示词、图片和音频的权利，并保证你有权使用这些内容。从你的账户成功渲染的视频，将依据服务条款所载的条件使用。'
          )}
        </p>
        <p>
          {v(
            `${BRAND.name} giữ quyền đối với thương hiệu, giao diện, mã nguồn và công nghệ của hệ thống.`,
            `${BRAND.name} retains the rights to its brand, interface, source code and system technology.`,
            `${BRAND.name} 保留对其品牌、界面、源代码及系统技术的权利。`
          )}
        </p>
      </LegalSection>

      <LegalSection id="vi-pham" title={v('2. Nội dung bạn không được tải lên', '2. Content you may not upload', '2. 你不得上传的内容')}>
        <LegalList
          items={pick(locale, {
            en: [
                  'Copyrighted images, video, music or voices that you do not have the right to use.',
                  'Third-party trademarks, logos or fictional characters used to create content that causes confusion about origin or affiliation.',
                  'Verbatim copies of copyrighted works to include in, or redistribute as, a video.',
                ],
            vi: [
                  'Hình ảnh, video, âm nhạc hoặc giọng nói có bản quyền mà bạn không có quyền sử dụng.',
                  'Nhãn hiệu, logo hoặc nhân vật hư cấu của bên thứ ba để tạo nội dung gây nhầm lẫn về nguồn gốc hoặc sự liên kết.',
                  'Nội dung sao chép nguyên văn tác phẩm có bản quyền để đưa vào hoặc phân phối lại dưới dạng video.',
                ],
            zh: [
                  '你没有使用权的、受版权保护的图片、视频、音乐或声音。',
                  '第三方的商标、标志或虚构角色，用于制作会造成来源或关联混淆的内容。',
                  '将受版权保护的作品逐字复制后，纳入视频或以视频形式再分发的内容。',
                ],
          })}
        />
        <OwnerNote>
          {v(
            'xác định các trường hợp sử dụng hợp lý được chấp nhận và ranh giới với nội dung phái sinh, theo quy định của pháp luật Việt Nam về quyền tác giả.',
            'defining the permitted fair-use cases and the boundary with derivative content, under Vietnamese copyright law.',
            '界定可接受的合理使用情形，以及与衍生内容之间的界限，依照越南版权法的规定。'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="thong-bao" title={v('3. Thông báo vi phạm bản quyền', '3. Copyright infringement notices', '3. 版权侵权通知')}>
        <p>
          {pick(locale, {
            en: (
              <>
                If you are the owner or an authorised agent of a work and believe content on {BRAND.name} infringes your rights, send a notice
                to {mail} with the subject “Copyright notice”, including:
              </>
            ),
            vi: (
              <>
                Nếu bạn là chủ sở hữu hoặc người được ủy quyền của một tác phẩm và cho rằng nội dung trên {BRAND.name} xâm phạm quyền của bạn, hãy
                gửi thông báo đến {mail} với tiêu đề &quot;Thông báo bản quyền&quot;, gồm:
              </>
            ),
            zh: (
              <>
                如果你是某部作品的所有者或获授权的代理人，并认为 {BRAND.name} 上的内容侵犯了你的权利，请将通知发送至 {mail}，邮件主题为“版权通知”，并包含以下内容：
              </>
            ),
          })}
        </p>
        <LegalList
          items={pick(locale, {
            en: [
                  'Your contact information: full name, email and phone number.',
                  'A description of the infringed work and evidence of ownership or authorisation.',
                  'The exact link to the content to be removed on the service.',
                  'A good-faith statement that the use is not authorised by the rights owner, and a statement that the information in the notice is accurate.',
                  'Your signature or electronic confirmation.',
                ],
            vi: [
                  'Thông tin liên hệ của bạn: họ tên, email, số điện thoại.',
                  'Mô tả tác phẩm bị xâm phạm và bằng chứng quyền sở hữu hoặc ủy quyền.',
                  'Đường dẫn chính xác đến nội dung cần gỡ trên dịch vụ.',
                  'Tuyên bố thiện chí rằng việc sử dụng chưa được chủ sở hữu quyền cho phép, và tuyên bố thông tin trong thông báo là chính xác.',
                  'Chữ ký hoặc xác nhận điện tử của người gửi.',
                ],
            zh: [
                  '你的联系信息：姓名、电子邮箱和电话号码。',
                  '对被侵权作品的描述，以及所有权或授权的证明。',
                  '服务上需要移除的内容的准确链接。',
                  '善意声明：该使用未获权利所有人授权，并声明通知中的信息属实。',
                  '你的签名或电子确认。',
                ],
          })}
        />
        <p>
          {v(
            'Thông báo thiếu thông tin có thể không được xử lý. Gửi thông báo sai sự thật có thể gây trách nhiệm pháp lý cho người gửi.',
            'Notices missing information may not be processed. Submitting a knowingly false notice may create legal liability for the sender.',
            '缺少必要信息的通知可能不会被处理。明知不实仍提交通知，可能使发件人承担法律责任。'
          )}
        </p>
      </LegalSection>

      <LegalSection id="phan-doi" title={v('4. Phản đối và khôi phục', '4. Counter-notices and reinstatement', '4. 异议与恢复')}>
        <p>
          {v(
            'Khi nội dung bị gỡ theo thông báo, chúng tôi thông báo cho người tạo nội dung. Người tạo có thể gửi phản đối kèm căn cứ hợp pháp để yêu cầu khôi phục. Nếu bên khiếu nại không khởi kiện hoặc không có thông báo về việc tiếp tục tranh chấp trong thời hạn hợp lý, nội dung có thể được khôi phục.',
            'When content is removed following a notice, we inform the content creator. The creator may send a counter-notice with a lawful basis to request reinstatement. If the complainant does not file a lawsuit or give notice of continuing the dispute within a reasonable time, the content may be reinstated.',
            '内容依据通知被移除后，我们会通知内容创作者。创作者可提交附有合法依据的异议，请求恢复内容。如果投诉方在合理期限内既未提起诉讼，也未通知将继续争议，内容可能会被恢复。'
          )}
        </p>
        <OwnerNote>
          {v(
            'thời hạn xử lý thông báo, thời hạn chờ phản đối và quy trình chuyển tiếp thông báo cho các bên.',
            'notice processing timeframe, waiting period for counter-notices and the process for forwarding notices to the parties.',
            '通知处理时限、异议等待期，以及向各方转交通知的流程。'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="tai-pham" title={v('5. Tài khoản tái phạm', '5. Repeat infringers', '5. 重复侵权者')}>
        <p>
          {pick(locale, {
            en: (
              <>
                We may suspend or terminate accounts with multiple confirmed copyright infringements. Remaining credits on a suspended account
                are handled under the <Link href="/refund" className="text-[#FF9F1C] hover:underline">Refund Policy</Link>.
              </>
            ),
            vi: (
              <>
                Chúng tôi có thể tạm khóa hoặc chấm dứt tài khoản có nhiều vi phạm bản quyền được xác nhận. Credit còn lại của tài khoản bị khóa
                được xử lý theo <Link href="/refund" className="text-[#FF9F1C] hover:underline">Chính sách hoàn tiền</Link>.
              </>
            ),
            zh: (
              <>
                对于多次经确认侵犯版权的账户，我们可能会暂停或终止。被暂停账户中剩余的 credit，按
                <Link href="/refund" className="text-[#FF9F1C] hover:underline">退款政策</Link>处理。
              </>
            ),
          })}
        </p>
      </LegalSection>

      <LegalSection id="thuc-thi" title={v('6. Thực thi và giới hạn', '6. Enforcement and limits', '6. 执行与限制')}>
        <p>
          {v(
            'Chúng tôi xử lý thông báo theo quy định pháp luật Việt Nam và điều khoản dịch vụ. Chúng tôi không phải là bên giải quyết tranh chấp quyền sở hữu giữa các cá nhân hoặc tổ chức và không đưa ra nhận định pháp lý thay cho cơ quan có thẩm quyền.',
            'We process notices under Vietnamese law and the Terms of Service. We are not a party that resolves ownership disputes between individuals or organisations, and we do not issue legal rulings in place of competent authorities.',
            '我们依据越南法律及服务条款处理通知。我们并非解决个人或组织之间所有权争议的一方，也不会代替主管机关作出法律裁定。'
          )}
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
