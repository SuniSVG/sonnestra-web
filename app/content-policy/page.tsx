import React from 'react';
import { withSeo } from '@/lib/seo/meta';
import Link from '@/components/i18n/LocalizedLink';
import type { Metadata } from 'next';
import { BRAND } from '@/config/brand';
import { LegalLayout, LegalSection, LegalTable, LegalList, OwnerNote, type LegalTocItem } from '@/components/LegalLayout';
import { getLocale } from '@/lib/i18n/server';
import { siteOrigin } from '@/lib/seo/site';

export async function generateMetadata(): Promise<Metadata> {
  const en = (await getLocale()) === 'en';
  return withSeo({
    title: en ? `AI Content Standards - ${BRAND.name}` : `Tiêu chuẩn Nội dung AI - ${BRAND.name}`,
    description: en
      ? `Content rules, ethical boundaries and the violation process when creating AI-generated videos at ${BRAND.name}.`
      : 'Quy tắc nội dung, ranh giới đạo đức và quy trình xử lý vi phạm khi tạo video bằng trí tuệ nhân tạo tại SONNESTRA.',
  }, '/content-policy', en);
}

export default async function ContentPolicyPage() {
  const en = (await getLocale()) === 'en';
  const v = (vi: string, e: string) => (en ? e : vi);

  const TOC: LegalTocItem[] = [
    { id: 'nguyen-tac', title: v('1. Nguyên tắc chung', '1. General principles') },
    { id: 'cam-tuyet-doi', title: v('2. Nội dung bị cấm', '2. Absolutely prohibited content') },
    { id: 'can-than-trong', title: v('3. Nội dung cần cẩn trọng', '3. Content requiring caution') },
    { id: 'nguoi-that', title: v('4. Hình ảnh người thật', '4. Real people and reference images') },
    { id: 'kiem-duyet', title: v('5. Kiểm duyệt tự động', '5. Automated moderation') },
    { id: 'xu-ly', title: v('6. Xử lý vi phạm', '6. Handling violations') },
    { id: 'bao-cao', title: v('7. Báo cáo và kháng nghị', '7. Reports and appeals') },
  ];

  return (
    <LegalLayout
        path="/content-policy"
        origin={siteOrigin()}
      badge={v('Tiêu chuẩn cộng đồng', 'Community standards')}
      title={v('Tiêu chuẩn Nội dung & An toàn AI', 'AI Content Standards & Safety')}
      updated={v('Tháng 11 năm 2026', 'November 2026')}
      toc={TOC}
      intro={
        en ? (
          <p>
            AI-generated video can look very real. These standards set boundaries so the technology is used for creation, not for deceiving,
            insulting or harming others. They apply together with the{' '}
            <Link href="/terms" className="text-[#FF9F1C] hover:underline">Terms of Service</Link>.
          </p>
        ) : (
          <p>
            Video do AI tạo ra có thể trông rất thật. Tiêu chuẩn này đặt ra ranh giới để công nghệ được dùng cho sáng tạo,
            không dùng để lừa dối, xúc phạm hay gây hại cho người khác. Áp dụng cùng{' '}
            <Link href="/terms" className="text-[#FF9F1C] hover:underline">Điều khoản dịch vụ</Link>.
          </p>
        )
      }
    >
      <LegalSection id="nguyen-tac" title={v('1. Nguyên tắc chung', '1. General principles')}>
        <LegalList
          items={
            en
              ? [
                  'Respect real people: do not use anyone else’s image, voice or identity without their permission.',
                  'Be honest with viewers: do not create content that makes viewers believe an event happened when it did not.',
                  'Comply with Vietnamese law, including the rules on advertising, intellectual property and cybersecurity.',
                ]
              : [
                  'Tôn trọng con người thật: không dùng hình ảnh, giọng nói hay danh tính của người khác khi chưa được phép.',
                  'Trung thực với người xem: không tạo nội dung làm người xem tin rằng một sự việc đã xảy ra khi thực tế không phải vậy.',
                  'Tuân thủ pháp luật Việt Nam, bao gồm quy định về quảng cáo, sở hữu trí tuệ và an ninh mạng.',
                ]
          }
        />
      </LegalSection>

      <LegalSection id="cam-tuyet-doi" title={v('2. Nội dung bị cấm tuyệt đối', '2. Absolutely prohibited content')}>
        <p>
          {en
            ? `You must not use ${BRAND.name} to create the following content:`
            : `Bạn không được sử dụng ${BRAND.name} để tạo các nội dung sau:`}
        </p>
        <LegalList
          items={
            en
              ? [
                  'Violent, terrorist or torture imagery, or content inciting hatred on the basis of ethnicity, religion, gender or sexual orientation.',
                  'Pornographic or obscene content, or any content involving the sexual abuse of children, including simulated imagery.',
                  'Deepfake videos of a person’s identity to scam, defame or extort.',
                  'Misinformation aimed at opposing the State or distorting Vietnamese law.',
                  'Instructions for, or promotion of, self-harm, suicide, illegal gambling, or drug or weapon trafficking.',
                  'Content impersonating government agencies, financial institutions or other brands to deceive viewers.',
                ]
              : [
                  'Hình ảnh bạo lực, khủng bố, tra tấn, hoặc kích động thù hằn theo sắc tộc, tôn giáo, giới tính hay khuynh hướng tình dục.',
                  'Nội dung khiêu dâm, đồi trụy, hoặc bất kỳ nội dung nào liên quan đến xâm hại trẻ em, kể cả hình ảnh giả lập.',
                  'Video giả mạo (deepfake) danh tính cá nhân nhằm lừa đảo, xúc phạm danh dự, bôi nhọ hoặc tống tiền.',
                  'Thông tin sai lệch nhằm chống phá Nhà nước hoặc xuyên tạc pháp luật Việt Nam.',
                  'Hướng dẫn, quảng bá hành vi tự gây hại, tự tử, cờ bạc trái phép, buôn bán ma túy hoặc vũ khí.',
                  'Nội dung mạo danh cơ quan nhà nước, tổ chức tài chính hoặc thương hiệu khác để lừa người xem.',
                ]
          }
        />
      </LegalSection>

      <LegalSection id="can-than-trong" title={v('3. Nội dung cần cẩn trọng', '3. Content requiring caution')}>
        <p>
          {v(
            'Những nội dung dưới đây được phép trong một số điều kiện, nhưng bạn phải tự chịu trách nhiệm để đáp ứng các điều kiện đó:',
            'The content below is permitted under certain conditions, but you are responsible for meeting those conditions:'
          )}
        </p>
        <LegalTable
          headers={en ? ['Content type', 'Conditions to meet'] : ['Loại nội dung', 'Điều kiện cần đáp ứng']}
          rows={
            en
              ? [
                  ['Advertising products or services', 'Stated benefits must be grounded in fact and comply with Vietnamese advertising regulations'],
                  ['Medical products, supplements, cosmetics', 'Do not promise medical cures. Advertise only when the product is licensed and compliant with regulations'],
                  ['Finance and investment', 'Do not guarantee profits. Include clear risk warnings and do not impersonate financial institutions'],
                  ['Real people or real events', 'Do not create the impression that the video is news footage or a genuine statement by that person'],
                  ['Educational and historical content', 'State sources clearly and do not distort verified events'],
                ]
              : [
                  ['Quảng cáo sản phẩm, dịch vụ', 'Công dụng nêu ra phải có căn cứ thực tế và tuân thủ quy định quảng cáo của pháp luật Việt Nam'],
                  ['Sản phẩm y tế, thực phẩm chức năng, mỹ phẩm', 'Không hứa hẹn công dụng chữa bệnh. Chỉ quảng cáo khi sản phẩm đã được cấp phép và đúng quy định'],
                  ['Tài chính, đầu tư', 'Không cam kết lợi nhuận. Có cảnh báo rủi ro rõ ràng và không mạo danh tổ chức tài chính'],
                  ['Nhân vật hoặc sự kiện có thật', 'Không gây hiểu nhầm là video thời sự hoặc phát ngôn thật của người đó'],
                  ['Nội dung giáo dục, lịch sử', 'Nêu rõ nguồn và không xuyên tạc sự kiện đã được xác thực'],
                ]
          }
        />
      </LegalSection>

      <LegalSection id="nguoi-that" title={v('4. Hình ảnh người thật và ảnh tham chiếu', '4. Real people and reference images')}>
        <p>
          {v(
            'Khi tải ảnh tham chiếu có người thật lên, bạn phải có quyền sử dụng hình ảnh của người đó, hoặc đã nhận được sự đồng ý rõ ràng cho mục đích tạo video. Ảnh tham chiếu chỉ được dùng cho chính tác vụ bạn gửi và không được chia sẻ công khai khi chưa có quyền.',
            'When you upload a reference image of a real person, you must have the right to use that person’s image, or have their clear consent for the purpose of creating a video. Reference images may only be used for the job you submitted and must not be shared publicly without the right to do so.'
          )}
        </p>
        <p>
          {v(
            'Chúng tôi không tạo video bắt chước giọng nói hoặc gương mặt của người nổi tiếng hay người khác để tạo phát ngôn không có thật.',
            'We do not create videos that imitate the voice or face of celebrities or other people to produce statements they never made.'
          )}
        </p>
        <OwnerNote>
          {v(
            'chính sách cụ thể đối với hình ảnh công chúng và người nổi tiếng.',
            'the specific policy for images of public figures and celebrities.'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="kiem-duyet" title={v('5. Kiểm duyệt tự động', '5. Automated moderation')}>
        <p>
          {v(
            'Mọi câu lệnh (prompt) và hình ảnh tải lên đều đi qua bộ lọc an toàn AI đa tầng trước khi đưa vào hàng đợi GPU. Bộ lọc có thể chặn nhầm. Nếu tác vụ của bạn bị chặn, bạn có thể diễn đạt lại câu lệnh hoặc dùng ảnh khác rồi thử lại.',
            'Every prompt and uploaded image passes through a multi-layer AI safety filter before entering the GPU queue. The filter may block by mistake. If your job is blocked, you can rephrase the prompt or use a different image and try again.'
          )}
        </p>
        <p>
          {en ? (
            <>
              Jobs blocked for violations are not refunded. See also the{' '}
              <Link href="/refund" className="text-[#FF9F1C] hover:underline">Refund policy</Link>.
            </>
          ) : (
            <>
              Tác vụ bị chặn vì vi phạm không được hoàn credit. Xem thêm tại <Link href="/refund" className="text-[#FF9F1C] hover:underline">Chính sách hoàn tiền</Link>.
            </>
          )}
        </p>
      </LegalSection>

      <LegalSection id="xu-ly" title={v('6. Xử lý vi phạm', '6. Handling violations')}>
        <p>{v('Tùy mức độ nghiêm trọng, chúng tôi áp dụng một trong các biện pháp sau:', 'Depending on severity, we apply one of the following measures:')}</p>
        <LegalTable
          headers={en ? ['Level', 'Example', 'Measure'] : ['Mức', 'Ví dụ', 'Biện pháp']}
          rows={
            en
              ? [
                  ['Minor', 'Ambiguous prompt that may lead to inappropriate content', 'Block the job and guide the user to edit it'],
                  ['Moderate', 'Repeated minor violations after a warning', 'Account warning, temporary feature restrictions'],
                  [
                    'Severe',
                    'Scam deepfakes, or prohibited content listed in section 2',
                    'Temporary suspension or permanent ban of the account; remaining credits are not refunded',
                  ],
                ]
              : [
                  ['Nhẹ', 'Câu lệnh mơ hồ có thể dẫn đến nội dung không phù hợp', 'Chặn tác vụ và hướng dẫn chỉnh sửa'],
                  ['Trung bình', 'Lặp lại vi phạm nhẹ sau khi đã được cảnh báo', 'Cảnh báo tài khoản, giới hạn tính năng tạm thời'],
                  ['Nghiêm trọng', 'Deepfake lừa đảo, nội dung bị cấm tại mục 2', 'Tạm khóa hoặc khóa vĩnh viễn tài khoản, không hoàn credit còn lại'],
                ]
          }
        />
        <OwnerNote>
          {v(
            'cấp độ cảnh cáo, thời gian tạm khóa và quy trình thông báo cho người dùng trước khi áp dụng biện pháp. Bảng trên là đề xuất cần xác nhận.',
            'warning levels, the length of temporary suspensions, and the procedure for notifying users before a measure is applied. The table above is a proposal that needs to be confirmed.'
          )}
        </OwnerNote>
        <p>
          {v(
            'Trong trường hợp vi phạm nghiêm trọng có liên quan đến an ninh hoặc gây thiệt hại cho người khác, chúng tôi có thể lưu giữ bằng chứng và phối hợp với cơ quan có thẩm quyền theo quy định của pháp luật.',
            'In serious violations involving security or causing harm to others, we may retain evidence and cooperate with competent authorities as required by law.'
          )}
        </p>
        <OwnerNote>
          {v(
            'quy trình phối hợp báo cáo cơ quan an ninh mạng khi phát hiện hành vi vi phạm nghiêm trọng.',
            'the procedure for reporting to cybersecurity authorities when a serious violation is detected.'
          )}
        </OwnerNote>
      </LegalSection>

      <LegalSection id="bao-cao" title={v('7. Báo cáo và kháng nghị', '7. Reports and appeals')}>
        <p>
          {en ? (
            <>
              If you see content that violates these rules, created by someone else, or your own content is used without permission, email{' '}
              <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a> with the link or job
              code and a description of the violation. We do not disclose the identity of the reporter to the person reported.
            </>
          ) : (
            <>
              Nếu bạn thấy nội dung vi phạm do người khác tạo ra, hoặc nội dung của chính bạn bị sử dụng trái phép, hãy gửi email tới{' '}
              <a href={`mailto:${BRAND.supportEmail}`} className="text-[#FF9F1C] hover:underline">{BRAND.supportEmail}</a> kèm đường dẫn hoặc mã tác vụ,
              và mô tả vi phạm. Chúng tôi không tiết lộ danh tính người báo cáo cho người bị báo cáo.
            </>
          )}
        </p>
        <p>
          {v(
            'Nếu tác vụ của bạn bị chặn nhầm, bạn có thể gửi kháng nghị kèm mã tác vụ và giải thích. Chúng tôi xem xét thủ công và phản hồi bằng email.',
            'If your job is blocked by mistake, you may submit an appeal with the job code and an explanation. We review appeals manually and reply by email.'
          )}
        </p>
        <OwnerNote>
          {v('thời hạn phản hồi báo cáo và kháng nghị.', 'response time for reports and appeals.')}
        </OwnerNote>
      </LegalSection>
    </LegalLayout>
  );
}
