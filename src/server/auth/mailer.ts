import nodemailer from 'nodemailer';

export interface DeliveryResult {
  delivered: boolean;
  channel: 'email' | 'sms';
  mode: 'smtp' | 'twilio';
  error?: string;
}

export function hasSmtpConfig(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

export function hasTwilioConfig(): boolean {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_PHONE_NUMBER
  );
}

export async function sendEmailMessage(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<DeliveryResult> {
  if (!hasSmtpConfig()) {
    return {
      delivered: false,
      channel: 'email',
      mode: 'smtp',
      error:
        'Email delivery provider is not configured on this server. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and SMTP_FROM in .env.local.',
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT || 587) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: params.to,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });

    return { delivered: true, channel: 'email', mode: 'smtp' };
  } catch (err) {
    console.error('[mailer] SMTP send error:', err instanceof Error ? err.message : err);
    return {
      delivered: false,
      channel: 'email',
      mode: 'smtp',
      error: 'Unable to deliver email through SMTP provider. Verify SMTP credentials and try again.',
    };
  }
}

export async function sendSmsOtp(params: {
  to: string;
  otp: string;
}): Promise<DeliveryResult> {
  if (!hasTwilioConfig()) {
    return {
      delivered: false,
      channel: 'sms',
      mode: 'twilio',
      error:
        'Mobile SMS OTP provider is not configured on this server. Configure TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER in .env.local.',
    };
  }

  try {
    const sid = process.env.TWILIO_ACCOUNT_SID!;
    const token = process.env.TWILIO_AUTH_TOKEN!;
    const from = process.env.TWILIO_PHONE_NUMBER!;
    const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`;

    const form = new URLSearchParams({
      To: params.to,
      From: from,
      Body: `Your Growly verification OTP is ${params.otp}. Valid for 10 minutes.`,
    });

    const auth = Buffer.from(`${sid}:${token}`).toString('base64');
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => 'SMS provider error');
      console.error('[mailer] Twilio error:', res.status, errText.slice(0, 200));
      return {
        delivered: false,
        channel: 'sms',
        mode: 'twilio',
        error: `SMS delivery failed (${res.status}). Check Twilio configuration or number format.`,
      };
    }

    return { delivered: true, channel: 'sms', mode: 'twilio' };
  } catch (err) {
    console.error('[mailer] Twilio request failed:', err instanceof Error ? err.message : err);
    return {
      delivered: false,
      channel: 'sms',
      mode: 'twilio',
      error: 'Network error communicating with SMS provider.',
    };
  }
}
