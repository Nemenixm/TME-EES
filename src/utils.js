const madridDateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Madrid",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const madridDateTimeFormatter = new Intl.DateTimeFormat("es-ES", {
  timeZone: "Europe/Madrid",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

export function getMadridDate(date = new Date()) {
  const clock = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {timeZone:"Europe/Madrid",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(date).map(p=>[p.type,p.value]));
  const parts = madridDateFormatter.formatToParts(Number(clock.hour)*60+Number(clock.minute)<330 ? new Date(date.getTime()-12*3600000) : date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function formatMadridDateTime(date) {
  return madridDateTimeFormatter.format(new Date(date));
}

export function splitMadridDateTime(date) {
  const formatted = formatMadridDateTime(date);
  const [datePart, timePart = ""] = formatted.split(", ");
  return { date: datePart, time: timePart };
}

export function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    String(value || ""),
  );
}

export function cleanWorkerName(value) {
  return String(value || "")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}
