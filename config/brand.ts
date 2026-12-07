export const BRAND = {
  name: 'SONNESTRA',
  tagline: 'Nền tảng tạo video AI chuẩn điện ảnh cho người sáng tạo Việt',
  domain: 'sonnestra.io.vn',
  supportEmail: 'hotro@sonnestra.io.vn',
  hotline: '1900 6868',
  companyName: 'CÔNG TY TNHH CÔNG NGHỆ SONNESTRA',
  address: 'Tầng 12, Tòa nhà Innovation, Quận Cầu Giấy, Hà Nội, Việt Nam',
  bankTransfer: {
    bankName: 'MBBank (Ngân hàng Quân Đội)',
    bankCode: 'MBBank',
    /** Mã BIN của MBBank dùng cho chuỗi VietQR (NAPAS) */
    bin: '970422',
    accountNumber: 'VQRQAFCMX0448',
    accountHolder: 'DINH BAO DUC',
    transferPrefix: 'SON',
    expiryMinutes: 30,
    vietqrBaseUrl: 'https://vietqr.app/img?bank=MBBank&acc=VQRQAFCMX0448&template=qronly&showinfo=true&holder=DINH%20BAO%20DUC',
  },
} as const;
