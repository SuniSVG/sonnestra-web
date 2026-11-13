import { check } from './assert.ts';
import {
  getUserCreditBalance,
  debitAndCreateJob,
  refundFailedJob,
  adjustUserCredits,
} from '../lib/db/index.ts';

export async function runCreditDebitTests() {
  console.log('\n--- 2. Testing Credit Debit & Refund Logic ---');

  const testUserId = `usr_test_${Date.now()}`;

  // 1. Initial balance check
  const initialBalance = await getUserCreditBalance(testUserId);
  check(initialBalance >= 100, 'Initial balance should be seeded');
  console.log(`✓ Initial balance for ${testUserId}: ${initialBalance} credits`);

  // 2. Successful debit
  const cost = 20;
  const { job, newBalance } = await debitAndCreateJob(
    testUserId,
    'Video quang cao ao dai mua thu Ha Noi',
    { duration: '5s', aspectRatio: '9:16', resolution: '720p', style: 'cinematic' },
    cost
  );

  check(newBalance === initialBalance - cost, 'Balance should decrease by cost');
  check(job.status === 'queued', 'Job should initially be queued');
  console.log(`✓ Successful debit: deducted ${cost}, new balance: ${newBalance}`);

  // 3. Preventing negative balance
  let threwInsufficient = false;
  try {
    await debitAndCreateJob(
      testUserId,
      'Video thu nghiem so du am',
      { duration: '10s', aspectRatio: '16:9', resolution: '1080p', style: 'cinematic' },
      999999 // Extravagant amount
    );
  } catch (err: unknown) {
    threwInsufficient = true;
    const msg = err instanceof Error ? err.message : '';
    check(msg.includes('INSUFFICIENT_CREDITS'), 'Must throw INSUFFICIENT_CREDITS');
  }
  check(threwInsufficient, 'Should throw error when balance is insufficient');
  console.log('✓ Successfully prevented negative balance on insufficient funds');

  // 4. Idempotent refund on job failure
  const refund1 = await refundFailedJob(job.id, 'job_failed');
  check(refund1.success, 'First refund should succeed');
  check(refund1.newBalance === newBalance + cost, 'Balance should restore cost');

  const refund2 = await refundFailedJob(job.id, 'job_failed');
  check(refund2.success, 'Second refund call should not fail');
  check(refund2.newBalance === refund1.newBalance, 'Second refund should be idempotent without adding duplicate credits');
  console.log('✓ Idempotent refund logic verified');

  console.log('All Credit Debit tests passed!\n');
}
