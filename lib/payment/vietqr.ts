/**
 * Tạo chuỗi VietQR (chuẩn EMV QR của NAPAS 247) ngay trên server/client, không phụ thuộc dịch vụ bên ngoài.
 * Chuỗi có sẵn số tiền và nội dung chuyển khoản. Ứng dụng ngân hàng quét sẽ điền sẵn cả hai.
 */

/** CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF). Trả về 4 ký tự hex in hoa. */
export function crc16(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/** Một trường EMV: ID (2 ký tự) + độ dài (2 chữ số) + giá trị. */
function field(id: string, value: string): string {
  return `${id}${String(value.length).padStart(2, '0')}${value}`;
}

export interface VietQrInput {
  /** Mã BIN ngân hàng, ví dụ MBBank = 970422 */
  bin: string;
  /** Số tài khoản nhận */
  accountNumber: string;
  /** Số tiền VND, số nguyên dương */
  amountVnd: number;
  /** Nội dung chuyển khoản, chỉ ký tự ASCII, tối đa 25 ký tự */
  memo: string;
}

export function buildVietQrPayload({ bin, accountNumber, amountVnd, memo }: VietQrInput): string {
  if (!/^\d{6}$/.test(bin)) throw new Error('BIN ngân hàng không hợp lệ');
  if (!Number.isInteger(amountVnd) || amountVnd <= 0) throw new Error('Số tiền không hợp lệ');
  const cleanMemo = memo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 ]/g, '').slice(0, 25);

  const merchantAccount = field(
    '38',
    field('00', 'A000000727') + field('01', field('00', bin) + field('01', accountNumber)) + field('02', 'QRIBFTTA')
  );
  const additional = field('62', field('08', cleanMemo));

  const body =
    field('00', '01') +
    field('01', '12') + // QR động: số tiền cố định theo đơn
    merchantAccount +
    field('53', '704') + // VND
    field('54', String(amountVnd)) +
    field('58', 'VN') +
    additional +
    '6304';

  return body + crc16(body);
}
