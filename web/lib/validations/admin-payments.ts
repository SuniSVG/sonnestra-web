import { z } from 'zod';

export const matchPaymentSchema = z.object({
  paymentId: z.string().uuid('Giao dịch không hợp lệ'),
  orderId: z.string().uuid('Đơn hàng không hợp lệ'),
  reason: z
    .string()
    .trim()
    .min(5, 'Vui lòng ghi lý do ghép (ít nhất 5 ký tự).')
    .max(300, 'Lý do tối đa 300 ký tự.'),
});
