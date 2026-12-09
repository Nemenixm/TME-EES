import nodemailer from "nodemailer";
import { config } from "../config.js";

function smtpIsConfigured() {
  return Boolean(
    config.smtp.host &&
      config.smtp.user &&
      config.smtp.pass &&
      config.coordinatorEmail,
  );
}

export async function sendDailyPasswordEmail({ code, validDate }) {
  if (!smtpIsConfigured()) {
    console.log(`\n[DESARROLLO] Contraseña del ${validDate}: ${code}\n`);
    return false;
  }

  const transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: {
      user: config.smtp.user,
      pass: config.smtp.pass,
    },
  });

  await transporter.sendMail({
    from: config.smtp.from,
    to: config.coordinatorEmail,
    subject: `Contraseña diaria - ${validDate}`,
    text: `La contraseña de acceso para el ${validDate} es: ${code}`,
    html: `
      <h2>Contraseña diaria</h2>
      <p>Fecha: <strong>${validDate}</strong></p>
      <p>Contraseña: <strong style="font-size: 22px; letter-spacing: 3px;">${code}</strong></p>
    `,
  });

  return true;
}
