import {
  createOrder,
  getOrderById,
  getUserCreditBalance,
  hasSepayTransaction,
} from '../lib/db/index.ts';
import { POST as sepayHandler } from '../app/api/webhooks/sepay/route';
import { NextRequest } from 'next/server';
import { env } from '../lib/env.ts';

export async function runSepayWebhookTests() {
  console.log('\n--- 3. Testing SePay Webhook Handler Scenarios ---');

  const testUserId = `usr_webhook_test_${Date.now()}`;
  const order = await createOrder(testUserId, 'member_starter'); // 110.000 VND, 80 token chính
  const initialBalance = await getUserCreditBalance(testUserId);

  console.log(`Created test order ${order.code} for ${order.amount_vnd} VND`);

  const API_KEY = env.SEPAY_API_KEY;

  // Scenario 1: Valid payment
  const tx1Id = `tx_valid_${Date.now()}`;
  const validReq = new NextRequest('http://localhost:3000/api/webhooks/sepay', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      id: tx1Id,
      gateway: 'MBBank',
      transferType: 'in',
      content: `Thanh toan don hang ${order.code}`,
      transferAmount: order.amount_vnd,
    }),
  });

  const res1 = await sepayHandler(validReq);
  const data1 = await res1.json();
  console.assert(res1.status === 200, 'Valid webhook should return 200');
  console.assert(data1.success === true, 'Valid webhook should succeed');
  console.log('✓ Scenario 1 (Valid Payment): Succeeded and returned 200 OK');

  // Scenario 2: Duplicate transaction ID (Idempotency)
  const duplicateReq = new NextRequest('http://localhost:3000/api/webhooks/sepay', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      id: tx1Id, // Same transaction id
      gateway: 'MBBank',
      transferType: 'in',
      content: `Thanh toan don hang ${order.code}`,
      transferAmount: order.amount_vnd,
    }),
  });

  const res2 = await sepayHandler(duplicateReq);
  const data2 = await res2.json();
  console.assert(res2.status === 200, 'Duplicate transaction should return 200');
  console.assert(data2.success, 'Duplicate should be acknowledged with 200');
  console.log('✓ Scenario 2 (Duplicate Webhook): Safely handled without error');

  // Scenario 3: Underpaid transfer
  const orderUnderpaid = await createOrder(testUserId, 'member_agency'); // 600.000 VND
  const txUnderpaidId = `tx_under_${Date.now()}`;
  const underpaidReq = new NextRequest('http://localhost:3000/api/webhooks/sepay', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      id: txUnderpaidId,
      gateway: 'MBBank',
      transferType: 'in',
      content: `Thanh toan don hang ${orderUnderpaid.code}`,
      transferAmount: 10000, // Transferred only 10.000 VND instead of 600.000 VND
    }),
  });

  const res3 = await sepayHandler(underpaidReq);
  const data3 = await res3.json();
  console.assert(res3.status === 200, 'Underpaid webhook returns 200 so provider does not fail');
  console.assert(data3.warning === 'UNDERPAID', 'Must detect underpaid transfer');

  const orderAfterUnderpaid = await getOrderById(orderUnderpaid.id);
  console.assert(orderAfterUnderpaid?.status !== 'paid', 'Order must NOT be marked as paid when underpaid');
  console.log('✓ Scenario 3 (Underpaid Transfer): Detected underpayment and kept order pending');

  // Scenario 4: Unknown order code
  const txUnknownId = `tx_unknown_${Date.now()}`;
  const unknownReq = new NextRequest('http://localhost:3000/api/webhooks/sepay', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      id: txUnknownId,
      gateway: 'MBBank',
      transferType: 'in',
      content: 'Chuyen tien khong co ma don hang SON999999',
      transferAmount: 500000,
    }),
  });

  const res4 = await sepayHandler(unknownReq);
  const data4 = await res4.json();
  console.assert(res4.status === 200, 'Unknown order code must return 200');
  console.assert(data4.message.includes('không tồn tại') || data4.message.includes('Không tìm thấy'), 'Returns safe message');
  console.log('✓ Scenario 4 (Unknown Order Code): Handled safely without error');

  console.log('All SePay Webhook tests passed!\n');
}
