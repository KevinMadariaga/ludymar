import "server-only";
import nodemailer from "nodemailer";

// Dirección pública de la tienda para los enlaces de los correos. Nunca se toma del encabezado Host
// de la petición (se podría falsificar y mandar el enlace a otro sitio).
export function appUrl() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Envía un correo con un botón. Usa el Gmail de la tienda (contraseña de aplicación en GMAIL_APP_PASSWORD).
export async function sendButtonMail({
  to,
  subject,
  name,
  intro,
  button,
  url,
  note,
}: {
  to: string;
  subject: string;
  name: string;
  intro: string;
  button: string;
  url: string;
  note: string;
}) {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) throw new Error("Faltan GMAIL_USER y GMAIL_APP_PASSWORD (ver .env.example)");
  const transport = nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
  const html = `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#1c1917">
  <p style="font-size:20px;font-weight:900;letter-spacing:4px;margin:0 0 24px">LUDYMAR</p>
  <p>Hola, ${escapeHtml(name)}:</p>
  <p>${escapeHtml(intro)}</p>
  <p style="margin:28px 0"><a href="${url}" style="background:#1c1917;color:#fff;padding:14px 22px;border-radius:8px;text-decoration:none;font-weight:bold">${escapeHtml(button)}</a></p>
  <p style="font-size:13px;color:#78716c">${escapeHtml(note)}</p>
  <p style="font-size:12px;color:#a8a29e;word-break:break-all">Si el botón no funciona, copia este enlace: ${url}</p>
</div>`;
  await transport.sendMail({
    from: `"LudyMar" <${user}>`,
    to,
    subject,
    html,
    text: `Hola, ${name}:\n\n${intro}\n\n${button}: ${url}\n\n${note}`,
  });
}
