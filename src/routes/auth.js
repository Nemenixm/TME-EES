import { Router } from "express";
import { timingSafeEqual } from "node:crypto";
import { config } from "../config.js";
import {
  clearSessionCookie,
  createSessionToken,
  readSession,
  setSessionCookie,
} from "../middleware/auth.js";
import { ensureDailyPassword, verifyDailyPassword } from "../services/daily-password.js";
import { cleanWorkerName, getMadridDate } from "../utils.js";

const router = Router();

function safeEqual(left, right) {
  const first = Buffer.from(String(left || ""));
  const second = Buffer.from(String(right || ""));
  return first.length === second.length && timingSafeEqual(first, second);
}

router.post("/worker/login", async (req, res, next) => {
  try {
    const workerName = cleanWorkerName(req.body.workerName);
    const password = String(req.body.password || "").trim().toUpperCase();

    if (workerName.length < 2) {
      return res.status(400).json({ error: "Escribe el nombre del trabajador" });
    }

    if (!/^[A-Z2-9]{6}$/.test(password)) {
      return res.status(400).json({ error: "La contraseña debe tener 6 caracteres" });
    }

    await ensureDailyPassword({ sendEmail: false });
    const valid = await verifyDailyPassword(password);

    if (!valid) {
      return res.status(401).json({ error: "Contraseña incorrecta" });
    }

    const validDate = getMadridDate();
    const token = createSessionToken({ role: "worker", workerName, validDate });
    setSessionCookie(res, token);

    return res.json({ ok: true, workerName, validDate });
  } catch (error) {
    return next(error);
  }
});

router.post("/coordinator/login", (req, res) => {
  const password = String(req.body.password || "");
  if (!safeEqual(password, config.coordinatorPassword)) {
    return res.status(401).json({ error: "Contraseña incorrecta" });
  }

  const token = createSessionToken({ role: "coordinator" });
  setSessionCookie(res, token);
  return res.json({ ok: true });
});

router.post("/logout", (req, res) => {
  clearSessionCookie(res);
  return res.json({ ok: true });
});

router.get("/me", (req, res) => {
  const session = readSession(req);

  if (!session) {
    return res.status(401).json({ error: "Sin sesión" });
  }

  if (session.role === "worker" && session.validDate !== getMadridDate()) {
    clearSessionCookie(res);
    return res.status(401).json({ error: "Sesión caducada" });
  }

  return res.json({ session });
});

export default router;
