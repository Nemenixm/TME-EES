import "dotenv/config";

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Falta la variable de entorno ${name}`);
  }
  return value;
}

export const config = {
  port: Number(process.env.PORT || 3000),
  nodeEnv: process.env.NODE_ENV || "development",
  databaseUrl: required("DATABASE_URL"),
  databaseSsl: process.env.DATABASE_SSL === "true",
  jwtSecret: required("JWT_SECRET"),
  encryptionKey: required("PASSWORD_ENCRYPTION_KEY"),
  coordinatorPassword: required("COORDINATOR_PASSWORD"),
  coordinatorEmail: process.env.COORDINATOR_EMAIL?.trim() || "",
  smtp: {
    host: process.env.SMTP_HOST?.trim() || "",
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    user: process.env.SMTP_USER?.trim() || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.MAIL_FROM?.trim() || "Registro de coches <no-reply@example.com>",
  },
};

export const COOKIE_NAME = "barcos_session";
export const SHIPS = ["Ciudad de Málaga", "Morocco Star", "Volcán de Tamasite", "Stena Europe", "Tanger Express", "Poeta", "Wasa Express", "Nápoles", "Kattegat"];
