import { env } from './env';
import { BRAND } from '@/config/brand';

export interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
}

/**
 * Sends transactional email via Resend API
 */
export async function sendEmail({ to, subject, html }: SendEmailParams): Promise<{ success: boolean; id?: string; error?: string }> {
  if (!env.RESEND_API_KEY) {
    console.log(`[Resend Mock Email Dispatch] To: ${to} | Subject: ${subject}`);
    return { success: true, id: `mock_${Date.now()}` };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: `${BRAND.name} <${env.RESEND_FROM_EMAIL}>`,
        to: [to],
        subject,
        html,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error('[Resend Error]', err);
      return { success: false, error: err };
    }

    const data = await res.json();
    return { success: true, id: data.id };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown email dispatch error';
    console.error('[Resend Exception]', message);
    return { success: false, error: message };
  }
}

