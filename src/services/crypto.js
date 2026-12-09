import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  randomInt,
} from "node:crypto";
import { config } from "../config.js";

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function getEncryptionKey() {
  const key = Buffer.from(config.encryptionKey, "base64");
  if (key.length !== 32) {
    throw new Error("PASSWORD_ENCRYPTION_KEY debe ser Base64 de exactamente 32 bytes");
  }
  return key;
}

export function generateDailyCode(length = 6) {
  let code = "";
  for (let index = 0; index < length; index += 1) {
    code += alphabet[randomInt(0, alphabet.length)];
  }
  return code;
}

export function encryptText(plainText) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(String(plainText), "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return [iv, tag, encrypted].map((part) => part.toString("base64")).join(".");
}

export function decryptText(payload) {
  const [ivText, tagText, encryptedText] = String(payload).split(".");
  if (!ivText || !tagText || !encryptedText) {
    throw new Error("Texto cifrado inválido");
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    Buffer.from(ivText, "base64"),
  );
  decipher.setAuthTag(Buffer.from(tagText, "base64"));

  return Buffer.concat([
    decipher.update(Buffer.from(encryptedText, "base64")),
    decipher.final(),
  ]).toString("utf8");
}
