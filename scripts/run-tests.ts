import { runValidationTests } from '../tests/validations.test.ts';
import { runCreditDebitTests } from '../tests/credit-debit.test.ts';
import { runSepayWebhookTests } from '../tests/sepay-webhook.test.ts';
import { runPricingTests } from '../tests/pricing.test.ts';
import { runProfileTests } from '../tests/profile.test.ts';
import { runFreeVideoTests } from '../tests/free-video.test.ts';

async function main() {
  console.log('========================================');
  console.log('🚀 Running SONNESTRA Test Suite');
  console.log('========================================');

  try {
    runValidationTests();
    await runCreditDebitTests();
    await runSepayWebhookTests();
    runPricingTests();
    runProfileTests();
    runFreeVideoTests();

    console.log('========================================');
    console.log('✅ ALL TEST SUITES PASSED SUCCESSFULLY');
    console.log('========================================');
  } catch (error) {
    console.error('❌ Test suite failed:', error);
    process.exit(1);
  }
}

main();
