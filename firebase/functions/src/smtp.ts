/**
 * SMTP sender for booking emails (Gmail by default), plugged into server/notify.ts.
 *
 * Gmail: the account needs 2-step verification and an app password (myaccount.google.com/apppasswords).
 * Put SMTP_USER / SMTP_PASS / EMAIL_TO in the BOOKING_NOTIFY_CONFIG secret ("npm run setup -- -Step notify").
 */
import { createTransport, type Transporter } from 'nodemailer';
import type { MailMessage, NotifyConfig } from '../../../server/notify';

let cached: { key: string; transport: Transporter } | undefined;

function transportFor(env: NotifyConfig): Transporter {
  const host = env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(env.SMTP_PORT || 465);
  const key = `${host}:${port}:${env.SMTP_USER}:${env.SMTP_PASS}`;
  if (cached?.key !== key) {
    cached = {
      key,
      transport: createTransport({
        host,
        port,
        secure: port === 465, // 465 = TLS from the start; 587 = STARTTLS
        auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
        connectionTimeout: 10_000,
        socketTimeout: 15_000,
      }),
    };
  }
  return cached.transport;
}

export async function sendSmtp(env: NotifyConfig, msg: MailMessage): Promise<void> {
  await transportFor(env).sendMail({
    from: msg.from,
    to: msg.to,
    replyTo: msg.replyTo,
    subject: msg.subject,
    html: msg.html,
    text: msg.text,
  });
}
