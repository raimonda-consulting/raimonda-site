/**
 * Sends one test email over SMTP with the same library the booking function uses (nodemailer, from
 * firebase/functions/node_modules). Used by "npm run setup -- -Step notify" to prove the Gmail login.
 *
 * Settings come from environment variables (never the command line): SMTP_USER, SMTP_PASS, EMAIL_TO,
 * optional EMAIL_FROM, SMTP_HOST (default smtp.gmail.com), SMTP_PORT (default 465).
 */
import { createRequire } from 'node:module';

const require = createRequire(new URL('../firebase/functions/package.json', import.meta.url));
const { createTransport } = require('nodemailer');

const { SMTP_USER, SMTP_PASS, EMAIL_TO, EMAIL_FROM } = process.env;
const host = process.env.SMTP_HOST || 'smtp.gmail.com';
const port = Number(process.env.SMTP_PORT || 465);
if (!SMTP_USER || !SMTP_PASS || !EMAIL_TO) {
  console.error('SMTP_USER, SMTP_PASS and EMAIL_TO must be set');
  process.exit(2);
}

try {
  const transport = createTransport({ host, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
  await transport.sendMail({
    from: EMAIL_FROM || `Сайт Raimonda <${SMTP_USER}>`,
    to: EMAIL_TO.split(',').map((s) => s.trim()).filter(Boolean),
    subject: 'Тест: уведомления о заявках',
    text: 'Сайт подключён: сюда будут приходить заявки на консультацию.',
  });
  console.log('sent');
} catch (e) {
  console.error(e instanceof Error ? e.message : String(e));
  process.exit(1);
}
