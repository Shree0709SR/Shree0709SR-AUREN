import nodemailer from 'nodemailer';

export interface DeliveryResult {
  delivered: boolean;
  channel: 'email' | 'sms';
  mode: 'smtp' | 'twilio' | 'demo_local';
  demoCode?: string;
  demoLink?: string;
  error?: string;
}

function isDemoMode(): boolean {
  return process.env.DEMO_MODE === 'true';
}

function hasSmtpConfig(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function hasTwilioConfig(): boolean {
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
  demoCode?: string;
  demoLink?: string;
}): Promise<DeliveryResult> {
  if (isDemoMode() && !hasSmtpConfig()) {
    return {
      delivered: true,
      channel: 'email',
      mode: 'demo_local',
      demoCode: params.demoCode,
      demoLink: params.demoLink,
    };
  }

  if (!hasSmtpConfig()) {
    return {
      delivered: false,
      channel: 'email',
      mode: 'smtp',
      error:
        'Email delivery is not configured on this server. Set SMTP_HOST, SMTP_USER, SMTP_PASS, and SMTP_FROM in .env.local.',
    };
  }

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
}

export async function sendSmsOtp(params: {
  to: string;
  otp: string;
}): Promise<DeliveryResult> {
  if (isDemoMode() && !hasTwilioConfig()) {
    return {
      delivered: true,
      channel: 'sms',
      mode: 'demo_local',
      demoCode: params.otp,
    };
  }

  if (!hasTwilioConfig()) {
    return {
      delivered: false,
      channel: 'sms',
      mode: 'twilio',
      error:
        'Mobile SMS delivery is not configured on this server. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER in .env.local, or use your registered email for OTP.',
    };
  }

  const sid = process.env.TWILIO_ACCOUNT_SID!;
  const token = process.env.TWILIO_AUTH_TOKEN!;
  const from = process.env.TWILIO_PHONE_NUMBER!;
  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`;

  const form = new URLSearchParams({
    To: params.to,
    From: from,
    Body: `Your AUREN login OTP is ${params.otp}. It expires in 10 minutes.`,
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
    return {
      delivered: false,
      channel: 'sms',
      mode: 'twilio',
      error: `Failed to send SMS OTP (${res.status}): ${errText.slice(0, 140)}`,
    };
  }

  return { delivered: true, channel: 'sms', mode: 'twilio' };
}
