// Fechas de la tienda. "AAAA-MM-DD" siempre se interpreta en la zona de la tienda:
// nunca usar new Date("AAAA-MM-DD") ni toISOString() para días (son UTC y corren el día).
// Sin dependencias de servidor: se puede importar desde componentes cliente.
export const STORE_TIME_ZONE = "America/Bogota";

const ymdFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: STORE_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// Día ("AAAA-MM-DD") de la tienda en el que cae un instante
export function storeDay(date: Date = new Date()): string {
  return ymdFormat.format(date);
}

// Suma días a un "AAAA-MM-DD" (aritmética de calendario pura, sin zona horaria)
export function addDays(ymd: string, days: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

// Último día (domingo) de la semana que contiene ese día
export function endOfWeek(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = domingo
  return addDays(ymd, (7 - weekday) % 7);
}

// Diferencia (ms) entre la hora de pared de la tienda y UTC en ese instante
function offsetAt(instant: number): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: STORE_TIME_ZONE,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const wall = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return wall - Math.floor(instant / 1000) * 1000;
}

// Instante en que empieza (00:00) ese día en la tienda
export function startOfStoreDay(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d);
  // Doble pasada para acertar también en zonas con cambio de horario
  return new Date(guess - offsetAt(guess - offsetAt(guess)));
}

// "domingo 7 de diciembre" en la zona de la tienda
export function formatStoreDate(date: Date): string {
  return new Intl.DateTimeFormat("es", {
    timeZone: STORE_TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
}

export const isYmd = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);

// Suma días hábiles (lunes a viernes) a un "AAAA-MM-DD".
// ponytail: no conoce festivos de Colombia; la admin ajusta la fecha en cada pedido si hace falta.
export function addBusinessDays(ymd: string, days: number): string {
  let day = ymd;
  for (let left = days; left > 0; ) {
    day = addDays(day, 1);
    const [y, m, d] = day.split("-").map(Number);
    const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    if (weekday !== 0 && weekday !== 6) left--;
  }
  return day;
}

// Días de calendario de a hasta b ("AAAA-MM-DD"); negativo si b es antes que a
export function daysBetween(a: string, b: string): number {
  const t = (ymd: string) => {
    const [y, m, d] = ymd.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((t(b) - t(a)) / 86_400_000);
}
