import { runProgenTests } from '../tests/progen-bridge.test.ts';
import { runArtesChatTests } from '../tests/artes-chat.test.ts';
import { runArtesChatV2Tests } from '../tests/artes-chat-v2.test.ts';
import { runArtesChatV3Tests } from '../tests/artes-chat-v3.test.ts';
import { runValidationTests } from '../tests/validations.test.ts';
import { runCreditDebitTests } from '../tests/credit-debit.test.ts';
import { runSepayWebhookTests } from '../tests/sepay-webhook.test.ts';
import { runPricingTests } from '../tests/pricing.test.ts';
import { runProfileTests } from '../tests/profile.test.ts';
import { runSupabaseSessionTests } from '../tests/supabase-session.test.ts';
import { runFreeVideoTests } from '../tests/free-video.test.ts';
import { runFreeImageTests } from '../tests/free-image.test.ts';
import { runLookbookGraphTests } from '../tests/lookbook-graph.test.ts';
import { runLookbookProgressTests } from '../tests/lookbook-progress.test.ts';
import { runN8nSignatureTests } from '../tests/n8n-signature.test.ts';
import { runFilmUploadTicketTests } from '../tests/film-upload-ticket.test.ts';
import { runVideoDurationTests } from '../tests/video-duration.test.ts';
import { runVieneuTests } from '../tests/vieneu.test.ts';
import { runVieneuWorkerTests } from '../tests/vieneu-worker.test.ts';
import { runTokenMeterTests } from '../tests/token-meter.test.ts';
import { runRegenNoticeTests } from '../tests/regen-notice.test.ts';
import { runApiKeyTests } from '../tests/api-v1-keys.test.ts';
import { runApiCorsTests } from '../tests/api-v1-cors.test.ts';
import { runApiJobsTests } from '../tests/api-v1-jobs.test.ts';
import { runApiReferenceTests } from '../tests/api-v1-reference.test.ts';
import { runStorageTests } from '../tests/storage.test.ts';
import { runMinimalAdsTests } from '../tests/minimal-ads.test.ts';
import { runMinimalAdsQueueTests } from '../tests/minimal-ads-queue.test.ts';
import { runPublicVideosTests } from '../tests/public-videos.test.ts';
import { runPublicVideoRankingTests } from '../tests/public-video-ranking.test.ts';
import { runPublicVideoDedupeTests } from '../tests/public-video-dedupe.test.ts';
import { runPublicVideoSeoTests } from '../tests/public-video-seo.test.ts';
import { runSeoI18nTests } from '../tests/seo-i18n.test.ts';
import { runFreeAnonTests } from '../tests/free-anon.test.ts';
import { runTranslationPricingTests } from '../tests/translation-pricing.test.ts';
import { runLocalsubQwenTests } from '../tests/localsub-qwen.test.ts';
import { runVideoTranslateJobTests } from '../tests/video-translate-job.test.ts';
import { runLocalsubTitleTests } from '../tests/localsub-title.test.ts';
import { runKeyHealthTests } from '../tests/key-health.test.ts';
import { runTranslateQueueTests } from '../tests/translate-queue.test.ts';
import { runCharacterPromptTests } from '../tests/character-neutral-prompt.test.ts';
import { runCharacterEnhanceTests } from '../tests/character-enhance.test.ts';
import { runPixelTests } from '../tests/pixel.test.ts';
import { runPixelMotionTests } from '../tests/pixel-motion.test.ts';
import { runSubtitleStyleTests } from '../tests/subtitle-style.test.ts';
import { runPixelGifTests } from '../tests/pixel-gif.test.ts';
import { runCharacterFourViewsTests } from '../tests/character-four-views.test.ts';
import { runHongguoSearchTests } from '../tests/hongguo-search.test.ts';
import { runArtesGeminiChainTests } from '../tests/artes-gemini-chain.test.ts';
import { runArtesFilesTests } from '../tests/artes-files.test.ts';

async function main() {
  console.log('========================================');
  console.log('🚀 Running SONNESTRA Test Suite');
  console.log('========================================');

  try {
    runValidationTests();
    runPixelTests();
    runPixelMotionTests();
    runPixelGifTests();
    runCharacterFourViewsTests();
    await runLocalsubQwenTests();
    await runLocalsubTitleTests();
    runKeyHealthTests();
    runTranslateQueueTests();
    runVideoTranslateJobTests();
    if (process.env.RUN_DB_TESTS === '1') {
      await runCreditDebitTests();
      await runSepayWebhookTests();
    } else {
      console.log('\n⏭  Bỏ qua test DB (credit, webhook): cần Supabase thật. Chạy với RUN_DB_TESTS=1 để bật.');
    }
    runPricingTests();
    runMinimalAdsQueueTests();
    runProfileTests();
    runFreeVideoTests();
    runFreeImageTests();
    runHongguoSearchTests();
    await runArtesGeminiChainTests();
    await runArtesFilesTests();
    runLookbookGraphTests();
    runLookbookProgressTests();
    runN8nSignatureTests();
    runFilmUploadTicketTests();
    runVideoDurationTests();
    await runVieneuTests();
    await runVieneuWorkerTests();
    runTokenMeterTests();
    runRegenNoticeTests();
    runApiKeyTests();
    await runApiCorsTests();
    runApiJobsTests();
    runApiReferenceTests();
    runStorageTests();
    runMinimalAdsTests();
    runPublicVideosTests();
    runPublicVideoRankingTests();
    runPublicVideoDedupeTests();
    runPublicVideoSeoTests();
    runSeoI18nTests();
    runFreeAnonTests();
    runTranslationPricingTests();
    runCharacterPromptTests();
    await runCharacterEnhanceTests();
    runProgenTests();
    runArtesChatTests();
    await runArtesChatV2Tests();
    runArtesChatV3Tests();
    runSubtitleStyleTests();
    runSupabaseSessionTests();

    console.log('========================================');
    console.log('✅ ALL TEST SUITES PASSED SUCCESSFULLY');
    console.log('========================================');
  } catch (error) {
    console.error('❌ Test suite failed:', error);
    process.exit(1);
  }
}

main();
