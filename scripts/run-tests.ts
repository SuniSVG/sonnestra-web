import { runValidationTests } from '../tests/validations.test.ts';
import { runCreditDebitTests } from '../tests/credit-debit.test.ts';
import { runSepayWebhookTests } from '../tests/sepay-webhook.test.ts';
import { runPricingTests } from '../tests/pricing.test.ts';
import { runProfileTests } from '../tests/profile.test.ts';
import { runFreeVideoTests } from '../tests/free-video.test.ts';
import { runFreeImageTests } from '../tests/free-image.test.ts';
import { runLookbookGraphTests } from '../tests/lookbook-graph.test.ts';
import { runLookbookProgressTests } from '../tests/lookbook-progress.test.ts';
import { runN8nSignatureTests } from '../tests/n8n-signature.test.ts';
import { runVideoDurationTests } from '../tests/video-duration.test.ts';
import { runVieneuTests } from '../tests/vieneu.test.ts';
import { runVieneuWorkerTests } from '../tests/vieneu-worker.test.ts';
import { runTokenMeterTests } from '../tests/token-meter.test.ts';
import { runRegenNoticeTests } from '../tests/regen-notice.test.ts';
import { runApiKeyTests } from '../tests/api-v1-keys.test.ts';
import { runApiCorsTests } from '../tests/api-v1-cors.test.ts';
import { runApiJobsTests } from '../tests/api-v1-jobs.test.ts';
import { runApiReferenceTests } from '../tests/api-v1-reference.test.ts';
import { runApiDownloadTests } from '../tests/api-v1-download.test.ts';
import { runAuthCookieTests } from '../tests/auth-cookie.test.ts';
import { runSeoKeywordTests } from '../tests/seo-keywords.test.ts';
import { runStorageTests } from '../tests/storage.test.ts';
import { runRedeemTests } from '../tests/redeem.test.ts';
import { runSecurityHeaderTests } from '../tests/security-headers.test.ts';
import { runJobModeTests } from '../tests/job-modes.test.ts';

async function main() {
  console.log('========================================');
  console.log('🚀 Running SONNESTRA Test Suite');
  console.log('========================================');

  try {
    runValidationTests();
    if (process.env.RUN_DB_TESTS === '1') {
      await runCreditDebitTests();
      await runSepayWebhookTests();
    } else {
      console.log('\n⏭  Bỏ qua test DB (credit, webhook): cần Supabase thật. Chạy với RUN_DB_TESTS=1 để bật.');
    }
    runPricingTests();
    runProfileTests();
    runFreeVideoTests();
    runFreeImageTests();
    runLookbookGraphTests();
    runLookbookProgressTests();
    runN8nSignatureTests();
    runVideoDurationTests();
    await runVieneuTests();
    await runVieneuWorkerTests();
    runTokenMeterTests();
    runRegenNoticeTests();
    runApiKeyTests();
    await runApiCorsTests();
    runApiJobsTests();
    runApiReferenceTests();
    runApiDownloadTests();
    runAuthCookieTests();
    runSeoKeywordTests();
    runStorageTests();
    runRedeemTests();
    await runSecurityHeaderTests();
    await runJobModeTests();

    console.log('========================================');
    console.log('✅ ALL TEST SUITES PASSED SUCCESSFULLY');
    console.log('========================================');
    // Một số module (Supabase client) giữ kết nối mở, nên thoát tiến trình rõ ràng sau khi test xong
    process.exit(0);
  } catch (error) {
    console.error('❌ Test suite failed:', error);
    process.exit(1);
  }
}

main();
