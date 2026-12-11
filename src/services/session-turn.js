import { getMadridDate } from "../utils.js";

// Search whole seconds for the first instant of the next operational day.
// A shift can last 23, 24 or 25 hours when clocks change.
export function nextTurnExpiry(now = new Date()) {
  const day = getMadridDate(now);
  let lo = Math.floor(now.getTime() / 1000), hi = lo + 26 * 3600;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (getMadridDate(new Date(mid * 1000)) === day) lo = mid;
    else hi = mid;
  }
  return hi;
}

export function sessionInCurrentTurn(session, now = new Date()) {
  if (!session || !["worker", "coordinator"].includes(session.role)) return false;
  // Compatibility with coordinator tokens from v2.6.2: use their signed iat.
  const date = session.validDate ?? (session.role === "coordinator" && Number.isFinite(session.iat)
    ? getMadridDate(new Date(session.iat * 1000)) : null);
  return date === getMadridDate(now);
}
