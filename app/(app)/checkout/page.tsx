'use client';

import React, { useState, useEffect, Suspense, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from '@/components/i18n/LocalizedLink';
import Image from 'next/image';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { CREDIT_PACKS, CreditPack, formatVnd } from '@/config/pricing';
import { BRAND } from '@/config/brand';
import { packName } from '@/config/pack-i18n';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { buildVietQrPayload } from '@/lib/payment/vietqr';
import QRCode from 'qrcode';
import {
  Copy,
  Check,
  Clock,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Coins,
  QrCode,
  ArrowRight,
  RefreshCw,
  Building2,
  Sparkles,
} from 'lucide-react';
import { pick } from '@/lib/i18n/pick';

interface OrderData {
  id: string;
  code: string;
  amountVnd: number;
  credits: number;
  status: 'pending' | 'paid' | 'expired';
  expiresAt: string;
}

function CheckoutContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const locale = useLocale();
  const en = locale !== 'vi';
  const v = (vi: string, e: string) => (pick(locale, { en: e, vi: vi }));

  const initialPackId = searchParams.get('pack') || 'pack_creator';
  const [selectedPack, setSelectedPack] = useState<CreditPack>(
    CREDIT_PACKS.find((p) => p.id === initialPackId) || CREDIT_PACKS[1]
  );

  const [order, setOrder] = useState<OrderData | null>(null);
  const [loadingOrder, setLoadingOrder] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Copy feedback
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Expiry timer
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number>(30 * 60);

  // Polling ref to clear
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // QR của đơn hiện tại, lưu kèm mã đơn để không hiển thị nhầm QR của đơn khác
  const [qrState, setQrState] = useState<{ code: string; url: string } | null>(null);
  const [qrError, setQrError] = useState(false);

  const qrCode = order?.code;
  const qrAmount = order?.amountVnd;

  useEffect(() => {
    if (!qrCode || !qrAmount) return;
    let cancelled = false;
    try {
      const payload = buildVietQrPayload({
        bin: BRAND.bankTransfer.bin,
        accountNumber: BRAND.bankTransfer.accountNumber,
        amountVnd: qrAmount,
        memo: qrCode,
      });
      QRCode.toDataURL(payload, { width: 480, margin: 1, errorCorrectionLevel: 'M' })
        .then((url) => {
          if (!cancelled) {
            setQrState({ code: qrCode, url });
            setQrError(false);
          }
        })
        .catch(() => {
          if (!cancelled) setQrError(true);
        });
    } catch {
      setQrError(true);
    }
    return () => {
      cancelled = true;
    };
  }, [qrCode, qrAmount]);

  // Simulation state

  // 1. Create order on load or pack change
  const handleCreateOrder = async (packId: string) => {
    const pack = CREDIT_PACKS.find((p) => p.id === packId);
    if (!pack) return;
    setSelectedPack(pack);
    setLoadingOrder(true);
    setErrorMsg(null);

    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
    }

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packId }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error?.message || v('Không thể tạo đơn hàng', 'Could not create the order'));
      } else {
        const ord = data.order;
        setOrder({
          id: ord.id,
          code: ord.code,
          amountVnd: ord.amount_vnd,
          credits: ord.credits,
          status: ord.status,
          expiresAt: ord.expires_at,
        });

        // Calculate initial remaining seconds
        const seconds = Math.max(
          0,
          Math.floor((new Date(ord.expires_at).getTime() - Date.now()) / 1000)
        );
        setTimeLeftSeconds(seconds);
      }
    } catch {
      setErrorMsg(v('Lỗi kết nối máy chủ khi tạo đơn hàng', 'Connection error while creating the order'));
    } finally {
      setLoadingOrder(false);
    }
  };

  useEffect(() => {
    handleCreateOrder(initialPackId);
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [initialPackId]);

  // 2. Poll order status every 5 seconds
  useEffect(() => {
    if (!order || order.status !== 'pending') return;

    pollIntervalRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/orders/${order.id}/status`);
        if (res.ok) {
          const data = await res.json();
          if (data.order) {
            setOrder((prev) => (prev ? { ...prev, status: data.order.status } : null));

            // Stop polling if paid or expired
            if (data.order.status === 'paid' || data.order.status === 'expired') {
              if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
            }
          }
        }
      } catch (err) {
        console.warn('Poll error:', err);
      }
    }, 5000);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order?.id, order?.status]);

  // 3. Expiry countdown timer tick
  useEffect(() => {
    if (!order || order.status !== 'pending') return;

    const interval = setInterval(() => {
      setTimeLeftSeconds((prev) => {
        if (prev <= 1) {
          setOrder((ord) => (ord ? { ...ord, status: 'expired' } : null));
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order?.id, order?.status]);

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2500);
  };

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // QR VietQR tự tạo: có sẵn số tiền và nội dung, không phụ thuộc dịch vụ bên ngoài
  const qrForOrder = qrState && order && qrState.code === order.code ? qrState.url : null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
      {/* Header */}
      <div className="mb-10 text-center sm:text-left">
        <span className="text-xs uppercase tracking-widest text-[#FF9F1C] font-bold bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
          {v('Cổng thanh toán tự động SePay', 'Automatic SePay payment gateway')}
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-[#F8FAFC] mt-3">
          {v('Thanh toán nạp Credit', 'Pay to top up credits')}
        </h1>
        <p className="text-sm text-[#94A3B8] mt-1">
          {v(
            'Chuyển khoản chính xác số tiền và nội dung để hệ thống tự động cộng credit sau 15-30 giây.',
            'Transfer the exact amount with the exact note and the system will add your credits automatically within 15–30 seconds.'
          )}
        </p>
      </div>

      {errorMsg && (
        <div className="bg-[#F87171]/10 border border-[#F87171]/30 rounded-xl p-4 text-xs text-[#F87171] mb-6 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Pack Selection Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        {CREDIT_PACKS.map((pack) => {
          const isSelected = selectedPack.id === pack.id;
          return (
            <button
              key={pack.id}
              onClick={() => handleCreateOrder(pack.id)}
              disabled={loadingOrder}
              className={`p-3.5 rounded-xl border text-left transition-all relative ${
                isSelected
                  ? 'bg-[#1A2540] border-[#FF9F1C] shadow-lg'
                  : 'bg-[#121B2E] border-[#26324D] hover:border-[#3a4b73]'
              }`}
            >
              {pack.popular && (
                <span className="absolute top-2 right-2 bg-[#FF9F1C] text-[#0B1220] text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                  {v('Phổ biến', 'Popular')}
                </span>
              )}
              {pack.kind === 'plan' && (
                <span className="absolute top-2 right-2 bg-[#34D399] text-[#0B1220] text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                  {v('30 ngày', '30 days')}
                </span>
              )}
              <div className="font-bold text-xs sm:text-sm text-[#F8FAFC]">{packName(pack, locale)}</div>
              <div className="text-sm sm:text-base font-extrabold text-[#FF9F1C] mt-1">
                {formatVnd(pack.priceVnd)}
              </div>
              <div className="text-[11px] text-[#94A3B8] mt-0.5">
                +{pack.credits} credits
              </div>
            </button>
          );
        })}
      </div>

      {/* Order Status = PAID Screen */}
      {order?.status === 'paid' && (
        <div className="bg-[#121B2E] border border-[#34D399] rounded-2xl p-8 text-center space-y-6 shadow-2xl animate-fade-in">
          <div className="w-16 h-16 rounded-full bg-[#34D399]/15 text-[#34D399] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <div>
            <span className="text-xs font-bold text-[#34D399] uppercase tracking-wider">
              {v('Giao dịch hoàn tất', 'Transaction complete')}
            </span>
            <h2 className="text-2xl font-bold text-[#F8FAFC] mt-1">
              {v('Thanh toán thành công!', 'Payment successful!')}
            </h2>
            <p className="text-sm text-[#94A3B8] mt-2 max-w-md mx-auto">
              {pick(locale, { en: 'Order ', vi: 'Đơn hàng ' })}<strong className="text-[#F8FAFC] font-mono">{order.code}</strong>{pick(locale, { en: ' is confirmed. We have added ', vi: ' đã được xác nhận. Chúng tôi đã cộng ' })}<strong className="text-[#FF9F1C]">{order.credits} credits</strong>{pick(locale, { en: ' to your account.', vi: ' vào tài khoản của bạn.' })}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              href="/create"
              className="w-full sm:w-auto bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] px-8 py-3 rounded-full font-bold text-sm transition-all shadow-lg flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>{v('Tạo video ngay', 'Create video now')}</span>
            </Link>
            <Link
              href="/dashboard"
              className="w-full sm:w-auto bg-[#1A2540] hover:bg-[#26324D] text-[#F8FAFC] px-6 py-3 rounded-full font-semibold text-sm transition-colors border border-[#26324D]"
            >
              {v('Xem lịch sử đơn hàng', 'View order history')}
            </Link>
          </div>
        </div>
      )}

      {/* Order Status = EXPIRED Screen */}
      {order?.status === 'expired' && (
        <div className="bg-[#121B2E] border border-[#F87171] rounded-2xl p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-[#F87171]/15 text-[#F87171] flex items-center justify-center mx-auto">
            <AlertCircle className="w-10 h-10" />
          </div>
          <h2 className="text-xl font-bold text-[#F87171]">
            {v('Đơn hàng đã hết thời gian hiệu lực', 'This order has expired')}
          </h2>
          <p className="text-xs text-[#94A3B8] max-w-md mx-auto">
            {v(
              'Mỗi mã đơn hàng có thời hạn thanh toán 30 phút. Bạn có thể nhấn bên dưới để tạo lại mã chuyển khoản mới.',
              'Each order code is valid for payment for 30 minutes. Click below to create a new transfer code.'
            )}
          </p>
          <button
            onClick={() => handleCreateOrder(selectedPack.id)}
            className="bg-[#FF9F1C] text-[#0B1220] px-6 py-2.5 rounded-full font-bold text-xs"
          >
            {v('Tạo lại đơn thanh toán mới', 'Create a new payment order')}
          </button>
        </div>
      )}

      {/* Order Status = PENDING (Payment Details & QR Code) */}
      {order?.status === 'pending' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Bank Transfer Details */}
          <div className="lg:col-span-7 bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
            {/* Expiry Header */}
            <div className="flex items-center justify-between border-b border-[#1A2540] pb-4">
              <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                <Clock className="w-4 h-4 text-[#FF9F1C]" />
                <span>{v('Thời gian thanh toán còn lại:', 'Time left to pay:')}</span>
              </div>
              <span className="font-mono text-base font-bold text-[#FF9F1C] bg-[#FF9F1C]/10 px-3 py-1 rounded-full border border-[#FF9F1C]/20">
                {formatTimer(timeLeftSeconds)}
              </span>
            </div>

            {/* Transfer Fields */}
            <div className="space-y-4">
              {/* Field 1: Ngân hàng */}
              <div className="bg-[#0B1220] p-4 rounded-xl border border-[#26324D] flex items-center justify-between">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-[#94A3B8] block">
                    {v('Ngân hàng thụ hưởng', 'Beneficiary bank')}
                  </span>
                  <span className="text-sm font-bold text-[#F8FAFC]">
                    {BRAND.bankTransfer.bankName}
                  </span>
                </div>
                <Building2 className="w-5 h-5 text-[#94A3B8]" />
              </div>

              {/* Field 2: Số tài khoản */}
              <div className="bg-[#0B1220] p-4 rounded-xl border border-[#26324D] flex items-center justify-between">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-[#94A3B8] block">
                    {v('Số tài khoản', 'Account number')}
                  </span>
                  <span className="text-lg font-mono font-bold text-[#F8FAFC]">
                    {BRAND.bankTransfer.accountNumber}
                  </span>
                </div>
                <button
                  onClick={() => copyToClipboard(BRAND.bankTransfer.accountNumber, 'acc')}
                  className="p-2 rounded-lg bg-[#1A2540] hover:bg-[#26324D] text-[#94A3B8] hover:text-[#FF9F1C] transition-colors flex items-center gap-1.5 text-xs font-semibold"
                  title={v('Sao chép số tài khoản', 'Copy account number')}
                >
                  {copiedField === 'acc' ? (
                    <>
                      <Check className="w-4 h-4 text-[#34D399]" />
                      <span className="text-[#34D399]">{v('Đã chép', 'Copied')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>{v('Sao chép', 'Copy')}</span>
                    </>
                  )}
                </button>
              </div>

              {/* Field 3: Tên chủ tài khoản */}
              <div className="bg-[#0B1220] p-4 rounded-xl border border-[#26324D]">
                <span className="text-[11px] uppercase tracking-wider text-[#94A3B8] block">
                  {v('Tên chủ tài khoản', 'Account holder')}
                </span>
                <span className="text-sm font-bold text-[#F8FAFC]">
                  {BRAND.bankTransfer.accountHolder}
                </span>
              </div>

              {/* Field 4: Số tiền chính xác (Critical) */}
              <div className="bg-[#0B1220] p-4 rounded-xl border-2 border-[#FF9F1C]/40 flex items-center justify-between">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-[#FF9F1C] font-bold block">
                    {v('Số tiền chính xác', 'Exact amount')}
                  </span>
                  <span className="text-2xl font-mono font-extrabold text-[#F8FAFC]">
                    {formatVnd(order.amountVnd)}
                  </span>
                </div>
                <button
                  onClick={() => copyToClipboard(order.amountVnd.toString(), 'amount')}
                  className="p-2 rounded-lg bg-[#1A2540] hover:bg-[#26324D] text-[#94A3B8] hover:text-[#FF9F1C] transition-colors flex items-center gap-1.5 text-xs font-semibold"
                  title={v('Sao chép số tiền', 'Copy amount')}
                >
                  {copiedField === 'amount' ? (
                    <>
                      <Check className="w-4 h-4 text-[#34D399]" />
                      <span className="text-[#34D399]">{v('Đã chép', 'Copied')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>{v('Sao chép', 'Copy')}</span>
                    </>
                  )}
                </button>
              </div>

              {/* Field 5: Nội dung chuyển khoản (CRITICAL) */}
              <div className="bg-[#0B1220] p-4 rounded-xl border-2 border-[#FF9F1C] flex items-center justify-between relative overflow-hidden">
                <div className="pr-4">
                  <span className="text-[11px] uppercase tracking-wider text-[#FF9F1C] font-bold block">
                    {v('Nội dung chuyển khoản (Bắt buộc chính xác)', 'Transfer note (must be exact)')}
                  </span>
                  <span className="text-2xl font-mono font-extrabold text-[#FF9F1C] tracking-wider">
                    {order.code}
                  </span>
                  <p className="text-[11px] text-[#94A3B8] mt-1">
                    {v('Hệ thống căn cứ vào mã này để cộng credit tự động cho bạn.', 'The system uses this code to add your credits automatically.')}
                  </p>
                  <p className="text-[11px] text-[#FBBF24] mt-2 leading-relaxed">
                    {v(
                      'Nếu ứng dụng ngân hàng không tự điền nội dung, hãy nhập tay đúng mã trên. Giao dịch thiếu mã sẽ không tự cộng credit. Khi đó hãy gửi ảnh chụp giao dịch tới',
                      'If your banking app does not fill in the note automatically, type the code above exactly. A transfer without the code will not add credits automatically. In that case, send a screenshot of the transfer to'
                    )}{' '}{BRAND.supportEmail}{' '}{v('kèm mã đơn để được đối soát.', 'with your order code for reconciliation.')}
                  </p>
                </div>
                <button
                  onClick={() => copyToClipboard(order.code, 'code')}
                  className="px-3 py-2 rounded-xl bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] font-bold text-xs transition-colors flex items-center gap-1.5 shrink-0 shadow-md"
                  title={v('Sao chép nội dung chuyển khoản', 'Copy transfer note')}
                >
                  {copiedField === 'code' ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>{v('Đã chép', 'Copied')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>{v('Sao chép mã', 'Copy code')}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Status auto-poll indicator */}
            <div className="bg-[#1A2540]/60 p-4 rounded-xl border border-[#26324D] flex items-center justify-between text-xs text-[#94A3B8]">
              <div className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-[#FF9F1C] animate-spin" />
                <span aria-live="polite">
                  {v(
                    'Đang chờ tín hiệu thanh toán từ ngân hàng (tự động cập nhật mỗi 5 giây)...',
                    'Waiting for the payment signal from the bank (updates automatically every 5 seconds)...'
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: QR Code & Verification Sandbox */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-[#121B2E] border border-[#26324D] rounded-2xl p-6 sm:p-8 text-center space-y-4 shadow-xl">
              <h2 className="text-base font-bold text-[#F8FAFC] flex items-center justify-center gap-2">
                <QrCode className="w-5 h-5 text-[#FF9F1C]" />
                <span>{v('Quét mã VietQR bằng App Ngân hàng', 'Scan the VietQR code with your banking app')}</span>
              </h2>
              <p className="text-xs text-[#94A3B8]">
                {v(
                  'Mở ứng dụng ngân hàng bất kỳ (Vietcombank, MB, Techcombank, TPBank...) và quét mã để tự động điền đúng số tiền và nội dung.',
                  'Open any banking app (Vietcombank, MB, Techcombank, TPBank…) and scan the code to fill in the exact amount and note automatically.'
                )}
              </p>

              {/* VietQR Generated Image */}
              <div className="bg-white p-3 rounded-xl inline-block mx-auto shadow-md max-w-[240px]">
                {qrForOrder ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={qrForOrder}
                    alt={v(`Mã QR Chuyển khoản đơn hàng ${order.code}`, `Transfer QR code for order ${order.code}`)}
                    className="w-full h-auto aspect-square object-contain"
                  />
                ) : (
                  <div className="w-[240px] h-[240px] flex items-center justify-center text-xs text-[#64748B] text-center px-4">
                    {qrError
                      ? v('Không tạo được mã QR. Hãy chuyển khoản theo số tài khoản và nội dung bên dưới.', 'Could not create the QR code. Please transfer using the account number and note below.')
                      : v('Đang tạo mã QR...', 'Creating QR code...')}
                  </div>
                )}
              </div>

              <div className="text-[11px] text-[#94A3B8] border-t border-[#1A2540] pt-3 flex items-center justify-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#34D399]" />
                <span>{v('Bảo mật giao dịch theo chuẩn NAPAS 24/7', 'Transactions secured to NAPAS standards, 24/7')}</span>
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}

export default function CheckoutPage() {
  const locale = useLocale();
  const en = locale !== 'vi';
  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<div className="p-12 text-center text-[#94A3B8]">{pick(locale, { en: 'Loading payment details...', vi: 'Đang tải dữ liệu thanh toán...' })}</div>}>
          <CheckoutContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
