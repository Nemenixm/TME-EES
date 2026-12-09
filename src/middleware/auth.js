import jwt from "jsonwebtoken";
import { config, COOKIE_NAME } from "../config.js";
import { getMadridDate } from "../utils.js";

export function createSessionToken(payload) {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: "24h" });
}

export function setSessionCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: config.nodeEnv === "production",
    maxAge: 24 * 60 * 60 * 1000,
    path: "/",
  });
}

export function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, { path: "/" });
}

export function readSession(req) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return null;

  try {
    return jwt.verify(token, config.jwtSecret);
  } catch {
    return null;
  }
}

export function requireRole(role) {
  return (req, res, next) => {
    const session = readSession(req);

    if (!session || session.role !== role) {
      return res.status(401).json({ error: "No autorizado" });
    }

    if (role === "worker" && session.validDate !== getMadridDate()) {
      clearSessionCookie(res);
      return res.status(401).json({ error: "La contraseña diaria ha caducado" });
    }

    req.session = session;
    return next();
  };
}

export function requireAnyRole(...roles) {
  return (req, res, next) => {
    const session = readSession(req);

    if (!session || !roles.includes(session.role)) {
      return res.status(401).json({ error: "No autorizado" });
    }

    if (session.role === "worker" && session.validDate !== getMadridDate()) {
      clearSessionCookie(res);
      return res.status(401).json({ error: "La contraseña diaria ha caducado" });
    }

    req.session = session;
    return next();
  };
}
