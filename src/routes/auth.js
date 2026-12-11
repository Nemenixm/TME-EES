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

import { isDailyCode } from "../services/turn-code.js";
import { makeLoginLimiter } from "../services/login-limit.js";
const router = Router();
const reserve = makeLoginLimiter();
function throttle(req,res,role){
  const ticket=reserve(role+":"+req.ip);
  if(ticket.retryAfter){res.setHeader("Retry-After", String(ticket.retryAfter));res.status(429).json({error:"Demasiados intentos. Espera unos minutos antes de volver a acceder."});return null;}
  return ticket;
}

function safeEqual(left, right) {
  const first = Buffer.from(String(left || ""));
  const second = Buffer.from(String(right || ""));
  return first.length === second.length && timingSafeEqual(first, second);
}

router.post("/worker/login", async (req, res, next) => {
  try {
    const workerName = cleanWorkerName(req.body.workerName);
    const password = String(req.body.password ?? "").trim();

    if (workerName.length < 2) {
      return res.status(400).json({ error: "Escribe el nombre del trabajador" });
    }

    if (!isDailyCode(password)) {
      return res.status(400).json({ error: "La contraseña debe tener 6 cifras" });
    }

    const ticket=throttle(req,res,"worker");
    if(!ticket)return;
    const validDate = getMadridDate();
    await ensureDailyPassword({ sendEmail: false });
    const valid = await verifyDailyPassword(password, validDate);

    if (!valid || validDate !== getMadridDate()) {
      return res.status(401).json({ error: "Contraseña incorrecta" });
    }

    ticket.success();
    const token = createSessionToken({ role: "worker", workerName, validDate });
    setSessionCookie(res, token);

    return res.json({ ok: true, workerName, validDate });
  } catch (error) {
    return next(error);
  }
});

router.post("/coordinator/login", (req, res) => {
  const ticket=throttle(req,res,"coordinator");
  if(!ticket)return;
  const password = String(req.body.password || "");
  if (!safeEqual(password, config.coordinatorPassword)) {
    return res.status(401).json({ error: "Contraseña incorrecta" });
  }

  ticket.success();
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

  return res.json({ session });
});

export default router;
