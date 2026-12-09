import bcrypt from "bcryptjs";
import { pool } from "../db.js";
import { getMadridDate } from "../utils.js";
import { decryptText, encryptText, generateDailyCode } from "./crypto.js";
import { sendDailyPasswordEmail } from "./email.js";

async function sendIfNeeded(row) {
  if (row.emailed_at) return;

  const code = decryptText(row.password_encrypted);
  const sent = await sendDailyPasswordEmail({
    code,
    validDate: getMadridDate(),
  });

  if (sent) {
    await pool.query(
      "UPDATE daily_passwords SET emailed_at = NOW() WHERE id = $1",
      [row.id],
    );
  }
}

export async function ensureDailyPassword({ sendEmail = true } = {}) {
  const validDate = getMadridDate();

  let result = await pool.query(
    `SELECT id, valid_date, password_hash, password_encrypted, emailed_at
     FROM daily_passwords
     WHERE valid_date = $1::date`,
    [validDate],
  );

  let row = result.rows[0];

  if (!row) {
    const code = generateDailyCode();
    const passwordHash = await bcrypt.hash(code, 12);
    const passwordEncrypted = encryptText(code);

    result = await pool.query(
      `INSERT INTO daily_passwords
        (valid_date, password_hash, password_encrypted)
       VALUES ($1::date, $2, $3)
       ON CONFLICT (valid_date) DO NOTHING
       RETURNING id, valid_date, password_hash, password_encrypted, emailed_at`,
      [validDate, passwordHash, passwordEncrypted],
    );

    row = result.rows[0];

    if (!row) {
      const existing = await pool.query(
        `SELECT id, valid_date, password_hash, password_encrypted, emailed_at
         FROM daily_passwords
         WHERE valid_date = $1::date`,
        [validDate],
      );
      row = existing.rows[0];
    }
  }

  if (sendEmail) {
    try {
      await sendIfNeeded(row);
    } catch (error) {
      console.error("No se pudo enviar la contraseña diaria:", error.message);
    }
  }

  return {
    ...row,
    code: decryptText(row.password_encrypted),
  };
}

export async function verifyDailyPassword(candidate) {
  const validDate = getMadridDate();
  const result = await pool.query(
    `SELECT password_hash
     FROM daily_passwords
     WHERE valid_date = $1::date`,
    [validDate],
  );

  if (!result.rows[0]) return false;
  return bcrypt.compare(String(candidate || "").toUpperCase(), result.rows[0].password_hash);
}
