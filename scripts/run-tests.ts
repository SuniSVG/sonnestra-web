import { runValidationTests } from '../tests/validations.test.ts';
import { runCreditDebitTests } from '../tests/credit-debit.test.ts';
import { runSepayWebhookTests } from '../tests/sepay-webhook.test.ts';
import { runPricingTests } from '../tests/pricing.test.ts';
import { runProfileTests } from '../tests/profile.test.ts';
import { runFreeVideoTests } from '../tests/free-video.test.ts';
import { runFreeImageTests } from '../tests/free-image.test.ts';
import { runLookbookGraphTests } from '../tests/lookbook-graph.test.ts';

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

    console.log('========================================');
    console.log('✅ ALL TEST SUITES PASSED SUCCESSFULLY');
    console.log('========================================');
  } catch (error) {
    console.error('❌ Test suite failed:', error);
    process.exit(1);
  }
}

main();
