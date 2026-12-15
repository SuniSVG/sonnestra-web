import React from 'react';
import { pageSeo } from '@/lib/seo/pages';
import Link from '@/components/i18n/LocalizedLink';
import type { Metadata } from 'next';
import { BRAND } from '@/config/brand';
import { LegalLayout, LegalSection, LegalTable, LegalList, OwnerNote, type LegalTocItem } from '@/components/LegalLayout';
import { getLocale } from '@/lib/i18n/server';
import { siteOrigin } from '@/lib/seo/site';
import { pick } from '@/lib/i18n/pick';

export async function generateMetadata(): Promise<Metadata> {
  return pageSeo('contentPolicy', await getLocale());
}

export default async function ContentPolicyPage() {
  const locale = await getLocale();
  const v = (vi: string, e: string, z?: string) => pick(locale, { en: e, vi: vi, zh: z ?? e });

  const TOC: LegalTocItem[] = [
    { id: 'nguyen-tac', title: v('1. Nguyên tắc chung', '1. General principles', '1. 总体原则') },
    { id: 'cam-tuyet-doi', title: v('2. Nội dung bị cấm', '2. Absolutely prohibited content', '2. 绝对禁止的内容') },
    { id: 'can-than-trong', title: v('3. Nội dung cần cẩn trọng', '3. Content requiring caution', '3. 需要谨慎对待的内容') },
    { id: 'nguoi-that', title: v('4. Hình ảnh người thật', '4. Real people and reference images', '4. 真实人物与参考图像') },
    { id: 'kiem-duyet', title: v('5. Kiểm duyệt tự động', '5. Automated moderation', '5. 自动审核') },
    { id: 'xu-ly', title: v('6. Xử lý vi phạm', '6. Handling violations', '6. 违规处理') },
    { id: 'bao-cao', title: v('7. Báo cáo và kháng nghị', '7. Reports and appeals', '7. 举报与申诉') },
  ];

  return (
    <LegalLayout
      path="/content-policy"
      origin={siteOrigin()}
      badge={v('Tiêu chuẩn cộng đồng', 'Community standards', '社区标准')}
      title={v('Tiêu chuẩn Nội dung & An toàn AI', 'AI Content Standards & Safety', 'AI 内容标准与安全')}
      updated={v('Tháng 11 năm 2026', 'November 2026', '2026 年 11 月')}
      toc={TOC}
      intro={pick(locale, {
        en: (
          <p>
            AI-generated video can look very real. These standards set boundaries so the technology is used for creation, not for deceiving,
            insulting or harming others. They apply together with the{' '}
            <Link href="/terms" className="text-[#FF9F1C] hover:underline">Terms of Service</Link>.
          </p>
        ),
        vi: (
          <p>
            Video do AI tạo ra có thể trông rất thật. Tiêu chuẩn này đặt ra ranh giới để công nghệ được dùng cho sáng tạo,
            không dùng để lừa dối, xúc phạm hay gây hại cho người khác. Áp dụng cùng{' '}
            <Link href="/terms" className="text-[#FF9F1C] hover:underline">Điều khoản dịch vụ</Link>.
          </p>
        ),
        zh: (
          <p>
            AI 生成的视频可能看起来非常真实。这些标准划定了边界，确保该技术用于创作，而非用来欺骗、侮辱或伤害他人。本标准与{' '}
            <Link href="/terms" className="text-[#FF9F1C] hover:underline">服务条款</Link>一同适用。
          </p>
        ),
      })}
    >
      <LegalSection id="nguyen-tac" title={v('1. Nguyên tắc chung', '1. General principles', '1. 总体原则')}>
        <LegalList
          items={pick(locale, {
            en: [
              'Respect real people: do not use anyone else’s image, voice or identity without their permission.',
              'Be honest with viewers: do not create content that makes viewers believe an event happened when it did not.',
              'Comply with Vietnamese law, including the rules on advertising, intellectual property and cybersecurity.',
            ],
            vi: [
              'Tôn trọng con người thật: không dùng hình ảnh, giọng nói hay danh tính của người khác khi chưa được phép.',
              'Trung thực với người xem: không tạo nội dung làm người xem tin rằng một sự việc đã xảy ra khi thực tế không phải vậy.',
              'Tuân thủ pháp luật Việt Nam, bao gồm quy định về quảng cáo, sở hữu trí tuệ và an ninh mạng.',
            ],
            zh: [
              '尊重真实的人：未经许可，不得使用他人的形象、声音或身份。',
              '对观众诚实：不得制作让观众误以为某件事已经发生、而实际并未发生的内容。',
              '遵守越南法律，包括有关广告、知识产权和网络安全的规定。',
            ],
          })}
        />
      </LegalSection>

      <LegalSection id="cam-tuyet-doi" title={v('2. Nội dung bị cấm tuyệt đối', '2. Absolutely prohibited content', '2. 绝对禁止的内容')}>
        <p>
          {pick(locale, {
            en: `You must not use ${BRAND.name} to create the following content:`,
            vi: `Bạn không được sử dụng ${BRAND.name} để tạo các nội dung sau:`,
            zh: `你不得使用 ${BRAND.name} 制作以下内容：`,
          })}
        </p>
        <LegalList
          items={pick(locale, {
            en: [
              'Violent, terrorist or torture imagery, or content inciting hatred on the basis of ethnicity, religion, gender or sexual orientation.',
              'Pornographic or obscene content, or any content involving the sexual abuse of children, including simulated imagery.',
              'Deepfake videos of a person’s identity to scam, defame or extort.',
              'Misinformation aimed at opposing the State or distorting Vietnamese law.',
              'Instructions for, or promotion of, self-harm, suicide, illegal gambling, or drug or weapon trafficking.',
              'Content impersonating government agencies, financial institutions or other brands to deceive viewers.',
            ],
            vi: [
              'Hình ảnh bạo lực, khủng bố, tra tấn, hoặc kích động thù hằn theo sắc tộc, tôn giáo, giới tính hay khuynh hướng tình dục.',
              'Nội dung khiêu dâm, đồi trụy, hoặc bất kỳ nội dung nào liên quan đến xâm hại trẻ em, kể cả hình ảnh giả lập.',
              'Video giả mạo (deepfake) danh tính cá nhân nhằm lừa đảo, xúc phạm danh dự, bôi nhọ hoặc tống tiền.',
              'Thông tin sai lệch nhằm chống phá Nhà nước hoặc xuyên tạc pháp luật Việt Nam.',
              'Hướng dẫn, quảng bá hành vi tự gây hại, tự tử, cờ bạc trái phép, buôn bán ma túy hoặc vũ khí.',
              'Nội dung mạo danh cơ quan nhà nước, tổ chức tài chính hoặc thương hiệu khác để lừa người xem.',
            ],
            zh: [
              '暴力、恐怖主义或酷刑画面，或基于种族、宗教、性别或性取向煽动仇恨的内容。',
              '色情或淫秽内容，或任何涉及侵害儿童的内容，包括模拟图像。',
              '以诈骗、损害名誉、诽谤或勒索为目的，伪造他人身份的视频（deepfake）。',
              '旨在对抗国家或歪曲越南法律的虚假信息。',
              '教唆或宣扬自残、自杀、非法赌博、毒品或武器交易的内容。',
              '冒充政府机构、金融机构或其他品牌以欺骗观众的内容。',
            ],
          })}
        />
      </LegalSection>

      <LegalSection id="can-than-trong" title={v('3. Nội dung cần cẩn trọng', '3. Content requiring caution', '3. 需要谨慎对待的内容')}>
        <p>
          {v(
            'Những nội dung dưới đây được phép trong một số điều kiện, nhưng bạn phải tự chịu trách nhiệm để đáp ứng các điều kiện đó:',
            'The content below is permitted under certain conditions, but you are responsible for meeting those conditions:',
            '以下内容在特定条件下允许发布，但你须自行负责满足这些条件：'
          )}
        </p>
        <LegalTable
          headers={pick(locale, {
            en: ['Content type', 'Conditions to meet'],
            vi: ['Loại nội dung', 'Điều kiện cần đáp ứng'],
            zh: ['内容类型', '需满足的条件'],
          })}
          rows={pick(locale, {
            en: [
              ['Advertising products or services', 'Stated benefits must be grounded in fact and comply with Vietnamese advertising regulations'],
              ['Medical products, supplements, cosmetics', 'Do not promise medical cures. Advertise only when the product is licensed and compliant with regulations'],
              ['Finance and investment', 'Do not guarantee profits. Include clear risk warnings and do not impersonate financial institutions'],
              ['Real people or real events', 'Do not create the impression that the video is news footage or a genuine statement by that person'],
              ['Educational and historical content', 'State sources clearly and do not distort verified events'],
            ],
            vi: [
              ['Quảng cáo sản phẩm, dịch vụ', 'Công dụng nêu ra phải có căn cứ thực tế và tuân thủ quy định quảng cáo của pháp luật Việt Nam'],
              ['Sản phẩm y tế, thực phẩm chức năng, mỹ phẩm', 'Không hứa hẹn công dụng chữa bệnh. Chỉ quảng cáo khi sản phẩm đã được cấp phép và đúng quy định'],
              ['Tài chính, đầu tư', 'Không cam kết lợi nhuận. Có cảnh báo rủi ro rõ ràng và không mạo danh tổ chức tài chính'],
              ['Nhân vật hoặc sự kiện có thật', 'Không gây hiểu nhầm là video thời sự hoặc phát ngôn thật của người đó'],
              ['Nội dung giáo dục, lịch sử', 'Nêu rõ nguồn và không xuyên tạc sự kiện đã được xác thực'],
            ],
            zh: [
              ['产品或服务广告', '所宣称的功效须有事实依据，并符合越南广告法规'],
              ['医疗产品、保健食品、化妆品', '不得承诺治疗功效。仅在产品已获许可并符合规定时方可宣传'],
              ['金融、投资', '不得保证收益。须提供清晰的风险提示，且不得冒充金融机构'],
              ['真实人物或真实事件', '不得造成视频为新闻素材或该人物真实发言的误解'],
              ['教育与历史内容', '须明确注明来源，且不得歪曲已经核实的事件'],
            ],
          })}
        />
      </LegalSection>

      <LegalSection id="nguoi-that" title={v('4. Hình ảnh người thật và ảnh tham chiếu', '4. Real people and reference images', '4. 真实人物图像与参考图片')}>
        <p>
          {v(
            'Khi tải ảnh tham chiếu có người thật lên, bạn phải có quyền sử dụng hình ảnh của người đó, hoặc đã nhận được sự đồng ý rõ ràng cho mục đích tạo video. Ảnh tham chiếu chỉ được dùng cho chính tác vụ bạn gửi và không được chia sẻ công khai khi chưa có quyền.',
            'When you upload a reference image of a real person, you must have the right to use that person’s image, or have their clear consent for the purpose of creating a video. Reference images may only be used for the job you submitted and must not be shared publicly without the right to do so.',
            '上传含有真实人物的参考图片时，你必须拥有使用该人物形象的权利，或已获得其明确同意用于生成视频。参考图片仅可用于你提交的该项任务，未经授权不得公开分享。'
          )}
        </p>
        <p>
          {v(
            'Chúng tôi không tạo video bắt chước giọng nói hoặc gương mặt của người nổi tiếng hay người khác để tạo phát ngôn không có thật.',
            'We do not create videos that imitate the voice or face of celebrities or other people to produce statements they never made.',
            '我们不会制作模仿名人或其他人声音或面容、用以制造其从未作出的发言的视频。'
          )}
        </p>
        <OwnerNote>
          {v(
            'chính sách cụ thể đối với hình ảnh công chúng và người nổi tiếng.',
            'the specific policy for images of public figures and celebrities.',
            '针对公众人物和名人形象的具体政策。'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="kiem-duyet" title={v('5. Kiểm duyệt tự động', '5. Automated moderation', '5. 自动审核')}>
        <p>
          {v(
            'Mọi câu lệnh (prompt) và hình ảnh tải lên đều đi qua bộ lọc an toàn AI đa tầng trước khi đưa vào hàng đợi GPU. Bộ lọc có thể chặn nhầm. Nếu tác vụ của bạn bị chặn, bạn có thể diễn đạt lại câu lệnh hoặc dùng ảnh khác rồi thử lại.',
            'Every prompt and uploaded image passes through a multi-layer AI safety filter before entering the GPU queue. The filter may block by mistake. If your job is blocked, you can rephrase the prompt or use a different image and try again.',
            '所有提示词（prompt）和上传的图片在进入 GPU 队列之前，都会经过多层 AI 安全过滤器。过滤器可能会误拦截。如果你的任务被拦截，可以重新表述提示词或更换图片后再试。'
          )}
        </p>
        <p>
          {pick(locale, {
            en: (
              <>
                Jobs blocked for violations are not refunded. See also the{' '}
                <Link href="/refund" className="text-[#FF9F1C] hover:underline">Refund policy</Link>.
              </>
            ),
            vi: (
              <>
                Tác vụ bị chặn vì vi phạm không được hoàn credit. Xem thêm tại <Link href="/refund" className="text-[#FF9F1C] hover:underline">Chính sách hoàn tiền</Link>.
              </>
            ),
            zh: (
              <>
                因违规被拦截的任务不予退还 credit。另请参阅<Link href="/refund" className="text-[#FF9F1C] hover:underline">退款政策</Link>。
              </>
            ),
          })}
        </p>
      </LegalSection>

      <LegalSection id="xu-ly" title={v('6. Xử lý vi phạm', '6. Handling violations', '6. 违规处理')}>
        <p>{v('Tùy mức độ nghiêm trọng, chúng tôi áp dụng một trong các biện pháp sau:', 'Depending on severity, we apply one of the following measures:', '根据严重程度，我们将采取以下措施之一：')}</p>
        <LegalTable
          headers={pick(locale, {
            en: ['Level', 'Example', 'Measure'],
            vi: ['Mức', 'Ví dụ', 'Biện pháp'],
            zh: ['级别', '示例', '处理措施'],
          })}
          rows={pick(locale, {
            en: [
              ['Minor', 'Ambiguous prompt that may lead to inappropriate content', 'Block the job and guide the user to edit it'],
              ['Moderate', 'Repeated minor violations after a warning', 'Account warning, temporary feature restrictions'],
              [
                'Severe',
                'Scam deepfakes, or prohibited content listed in section 2',
                'Temporary suspension or permanent ban of the account; remaining credits are not refunded',
              ],
            ],
            vi: [
              ['Nhẹ', 'Câu lệnh mơ hồ có thể dẫn đến nội dung không phù hợp', 'Chặn tác vụ và hướng dẫn chỉnh sửa'],
              ['Trung bình', 'Lặp lại vi phạm nhẹ sau khi đã được cảnh báo', 'Cảnh báo tài khoản, giới hạn tính năng tạm thời'],
              ['Nghiêm trọng', 'Deepfake lừa đảo, nội dung bị cấm tại mục 2', 'Tạm khóa hoặc khóa vĩnh viễn tài khoản, không hoàn credit còn lại'],
            ],
            zh: [
              ['轻微', '可能导致不当内容的模糊提示词', '拦截任务并指导你修改'],
              ['中等', '警告后再次出现轻微违规', '对账户发出警告，并暂时限制功能'],
              ['严重', '诈骗性 deepfake，或第 2 节所列的禁止内容', '暂停或永久封禁账户，剩余 credit 不予退还'],
            ],
          })}
        />
        <OwnerNote>
          {v(
            'cấp độ cảnh cáo, thời gian tạm khóa và quy trình thông báo cho người dùng trước khi áp dụng biện pháp. Bảng trên là đề xuất cần xác nhận.',
            'warning levels, the length of temporary suspensions, and the procedure for notifying users before a measure is applied. The table above is a proposal that needs to be confirmed.',
            '警告级别、暂停时长，以及在采取措施前通知用户的程序。上表为待确认的建议。'
          )}
        </OwnerNote>
        <p>
          {v(
            'Trong trường hợp vi phạm nghiêm trọng có liên quan đến an ninh hoặc gây thiệt hại cho người khác, chúng tôi có thể lưu giữ bằng chứng và phối hợp với cơ quan có thẩm quyền theo quy định của pháp luật.',
            'In serious violations involving security or causing harm to others, we may retain evidence and cooperate with competent authorities as required by law.',
            '如发生涉及安全或对他人造成损害的严重违规，我们可依法保留证据，并与有权机关配合。'
          )}
        </p>
        <OwnerNote>
          {v(
            'quy trình phối hợp báo cáo cơ quan an ninh mạng khi phát hiện hành vi vi phạm nghiêm trọng.',
            'the procedure for reporting to cybersecurity authorities when a serious violation is detected.',
            '发现严重违规行为时，向网络安全主管机关报告的程序。'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="bao-cao" title={v('7. Báo cáo và kháng nghị', '7. Reports and appeals', '7. 举报与申诉')}>
        <p>
          {pick(locale, {
            en: (
              <>
                If you see content that violates these rules, created by someone else, or your own content is used without permission, email{' '}
                <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a> with the link or job
                code and a description of the violation. We do not disclose the identity of the reporter to the person reported.
              </>
            ),
            vi: (
              <>
                Nếu bạn thấy nội dung vi phạm do người khác tạo ra, hoặc nội dung của chính bạn bị sử dụng trái phép, hãy gửi email tới{' '}
                <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a> kèm đường dẫn hoặc mã tác vụ,
                và mô tả vi phạm. Chúng tôi không tiết lộ danh tính người báo cáo cho người bị báo cáo.
              </>
            ),
            zh: (
              <>
                如果你发现他人制作的违规内容，或你自己的内容被未经授权使用，请发送邮件至{' '}
                <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a>，附上链接或任务代码并描述违规情况。
                我们不会向被举报人透露举报人的身份。
              </>
            ),
          })}
        </p>
        <p>
          {v(
            'Nếu tác vụ của bạn bị chặn nhầm, bạn có thể gửi kháng nghị kèm mã tác vụ và giải thích. Chúng tôi xem xét thủ công và phản hồi bằng email.',
            'If your job is blocked by mistake, you may submit an appeal with the job code and an explanation. We review appeals manually and reply by email.',
            '如果你的任务被误拦截，可附上任务代码并说明情况提交申诉。我们将进行人工审核，并通过邮件回复。'
          )}
        </p>
        <OwnerNote>
          {v('thời hạn phản hồi báo cáo và kháng nghị.', 'response time for reports and appeals.', '举报与申诉的回复时限。')}
        </OwnerNote>
      </LegalSection>
    </LegalLayout>
  );
}
