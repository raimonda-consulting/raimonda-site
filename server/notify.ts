/**
 * Booking notifications. Each channel is enabled only when its keys are present in
 * the BOOKING_NOTIFY_CONFIG secret (JSON), so Telegram / Email / SMS can be switched
 * on or off without code changes.
 */
import type { BookingRequest } from '../shared/booking';

export interface NotifyConfig {
  // Telegram
  TELEGRAM_BOT_TOKEN?: string;
  /** One or more chat ids, comma-separated. */
  TELEGRAM_CHAT_ID?: string;

  // Email: through SMTP (e.g. Gmail with an app password) or Resend (https://resend.com). SMTP wins if both are set.
  /** Comma-separated recipients. */
  EMAIL_TO?: string;
  /** SMTP login, e.g. you@gmail.com. Gmail needs 2-step verification + an app password. */
  SMTP_USER?: string;
  SMTP_PASS?: string;
  /** Defaults: smtp.gmail.com, 465 (TLS). */
  SMTP_HOST?: string;
  SMTP_PORT?: string;
  RESEND_API_KEY?: string;
  /**
   * Sender. Resend: required, e.g. "Сайт <booking@raimondaconsulting.com>" (domain verified in Resend).
   * SMTP: optional display name + address; defaults to "Сайт Raimonda <SMTP_USER>" (Gmail sends as SMTP_USER anyway).
   */
  EMAIL_FROM?: string;

  // SMS via Twilio
  TWILIO_ACCOUNT_SID?: string;
  TWILIO_AUTH_TOKEN?: string;
  /** Twilio phone number or alphanumeric sender id. */
  TWILIO_FROM?: string;
  /** Comma-separated E.164 numbers, e.g. +37369123456 */
  SMS_TO?: string;

  // Spam protection
  TURNSTILE_SECRET_KEY?: string;
  IP_SALT?: string;
}

export type Channel = 'telegram' | 'email' | 'sms';
export interface NotifyResult {
  channel: Channel;
  ok: boolean;
  error?: string;
}

const list = (s?: string) => (s ?? '').split(',').map((x) => x.trim()).filter(Boolean);

export function formatWhen(iso: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Chisinau',
    day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(iso));
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** An email ready to send. */
export interface MailMessage {
  from: string;
  to: string[];
  replyTo: string;
  subject: string;
  html: string;
  text: string;
}
/**
 * Sends one email over SMTP. Supplied by the caller (the Cloud Function uses nodemailer), so this
 * shared file has no mail-library dependency.
 */
export type SmtpSender = (env: NotifyConfig, msg: MailMessage) => Promise<void>;

export async function sendNotifications(env: NotifyConfig, b: BookingRequest, smtp?: SmtpSender): Promise<NotifyResult[]> {
  const jobs: Promise<NotifyResult>[] = [];
  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) jobs.push(run('telegram', () => telegram(env, b)));
  const useSmtp = !!(smtp && env.SMTP_USER && env.SMTP_PASS);
  if (env.EMAIL_TO && (useSmtp || (env.RESEND_API_KEY && env.EMAIL_FROM))) {
    jobs.push(run('email', () => email(env, b, useSmtp ? smtp : undefined)));
  }
  if (env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM && env.SMS_TO) jobs.push(run('sms', () => sms(env, b)));
  return Promise.all(jobs);
}

async function run(channel: Channel, fn: () => Promise<void>): Promise<NotifyResult> {
  try {
    await fn();
    return { channel, ok: true };
  } catch (e) {
    return { channel, ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

async function ensureOk(res: Response, what: string): Promise<void> {
  if (!res.ok) throw new Error(`${what} ${res.status}: ${(await res.text()).slice(0, 300)}`);
}

// ---------- Telegram ----------
async function telegram(env: NotifyConfig, b: BookingRequest): Promise<void> {
  const text =
    `🗓 <b>Новая заявка на консультацию</b>\n\n` +
    `<b>Имя:</b> ${esc(b.name)}\n` +
    `<b>Телефон:</b> ${esc(b.phone)}\n` +
    `<b>Email:</b> ${esc(b.email)}\n` +
    `<b>Желаемое время:</b> ${esc(formatWhen(b.preferred_at))} (Кишинёв)\n` +
    `<b>Стоимость:</b> ${b.price_eur} € (согласие получено)`;

  for (const chatId of list(env.TELEGRAM_CHAT_ID)) {
    const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }),
    });
    await ensureOk(res, 'Telegram');
  }
}

// ---------- Email (SMTP or Resend) ----------
async function email(env: NotifyConfig, b: BookingRequest, smtp?: SmtpSender): Promise<void> {
  const when = formatWhen(b.preferred_at);
  const rows: [string, string][] = [
    ['Имя', b.name],
    ['Телефон', b.phone],
    ['Email', b.email],
    ['Желаемое время', `${when} (Кишинёв)`],
    ['Стоимость', `${b.price_eur} € — согласие получено`],
  ];
  const html =
    `<h2 style="font-family:Georgia,serif">Новая заявка на консультацию</h2>` +
    `<table cellpadding="6" style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">` +
    rows.map(([k, v]) => `<tr><td style="color:#666">${k}</td><td><b>${esc(v)}</b></td></tr>`).join('') +
    `</table><p style="font-family:Arial,sans-serif;font-size:12px;color:#999">Ответьте на это письмо, чтобы написать клиенту.</p>`;
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n');
  const subject = `Заявка: ${b.name} — ${when}`;

  if (smtp) {
    const from = env.EMAIL_FROM || `Сайт Raimonda <${env.SMTP_USER}>`;
    await smtp(env, { from, to: list(env.EMAIL_TO), replyTo: b.email, subject, html, text });
    return;
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.EMAIL_FROM, to: list(env.EMAIL_TO), reply_to: b.email, subject, html, text }),
  });
  await ensureOk(res, 'Resend');
}

// ---------- SMS (Twilio) ----------
async function sms(env: NotifyConfig, b: BookingRequest): Promise<void> {
  // Keep it short: one SMS segment where possible (Cyrillic = 70 chars/segment).
  const body = `Заявка: ${b.name}, ${b.phone}, ${formatWhen(b.preferred_at)}`;
  const auth = btoa(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`);
  for (const to of list(env.SMS_TO)) {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`, {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ To: to, From: env.TWILIO_FROM!, Body: body }),
    });
    await ensureOk(res, 'Twilio');
  }
}
