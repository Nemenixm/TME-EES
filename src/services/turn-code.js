import { randomInt } from "node:crypto";
export const isDailyCode = value => typeof value === "string" && /^\d{6}$/.test(value);
export function generateDailyCode() {
  return String(randomInt(0, 1000000)).padStart(6, "0");
}
