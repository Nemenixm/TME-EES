import jwt from "jsonwebtoken";
import { config, COOKIE_NAME } from "../config.js";
import { getMadridDate } from "../utils.js";
import { nextTurnExpiry, sessionInCurrentTurn } from "../services/session-turn.js";

const cookieOptions = () => ({httpOnly:true, sameSite:"lax", secure:config.nodeEnv === "production", path:"/"});
export function createSessionToken(payload) {
  const now = new Date();
  return jwt.sign({ ...payload, validDate: payload.validDate ?? getMadridDate(now), exp: nextTurnExpiry(now) }, config.jwtSecret);
}
export function setSessionCookie(res, token) {
  const { exp } = jwt.decode(token);
  res.cookie(COOKIE_NAME, token, { ...cookieOptions(), expires: new Date(exp * 1000) });
}
export function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions());
}
export function readSession(req) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return null;
  try {
    const session = jwt.verify(token, config.jwtSecret, { algorithms:["HS256"] });
    return sessionInCurrentTurn(session) ? session : null;
  } catch { return null; }
}
export function requireAnyRole(...roles) {
  return (req,res,next) => {
    const session = readSession(req);
    if (!session || !roles.includes(session.role)) return res.status(401).json({error:"Sesión no válida o caducada. Accede de nuevo."});
    req.session=session;
    return next();
  };
}
export function requireRole(role) { return requireAnyRole(role); }
