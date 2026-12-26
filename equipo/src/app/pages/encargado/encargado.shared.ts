import { isOpen } from "../../services/job-flow.service";

// Utilidades comunes del panel del encargado.

export const MONTH_NAMES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

const MONTH_SHORT = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export const JOB_TYPE_LABEL: Record<string, string> = {
  mudanza: "Mudanza",
  montaje: "Montaje",
  reforma: "Reforma",
  visita: "Visita",
};

export const MODE_LABEL: Record<string, string> = {
  fijo: "Sueldo fijo",
  hora: "Pago por hora",
  dia: "Pago por día",
};

export const MODE_EXPLAIN: Record<string, string> = {
  fijo: "Cobras el mismo sueldo cada mes. Los trabajos no suman dinero aparte.",
  hora: "Cobras por cada hora validada en trabajos aprobados por la secretaría.",
  dia: "Cobras por cada jornada validada en trabajos aprobados por la secretaría.",
};

/** Grupo de estado que ve el encargado. */
// Confirmados = abiertos. Terminados = en revisión, finalizados y cancelados.
export type JobGroup = "confirmados" | "terminados";

export function groupOf(status: string): JobGroup {
  return isOpen(status) ? "confirmados" : "terminados";
}

export const GROUP_LABEL: Record<JobGroup, string> = {
  confirmados: "Confirmados",
  terminados: "Terminados",
};

/** Mes seleccionado (año + mes 1..12). */
export class MonthCursor {
  year: number;
  month: number;

  constructor(year?: number, month?: number) {
    const now = new Date();
    this.year = year ?? now.getFullYear();
    this.month = month ?? now.getMonth() + 1;
  }

  get name() {
    return MONTH_NAMES[this.month - 1];
  }

  get isCurrent() {
    const now = new Date();
    return this.year === now.getFullYear() && this.month === now.getMonth() + 1;
  }

  shift(delta: number) {
    const d = new Date(this.year, this.month - 1 + delta, 1);
    this.year = d.getFullYear();
    this.month = d.getMonth() + 1;
  }
}

export function typeLabel(t: string) {
  return JOB_TYPE_LABEL[t] ?? "Trabajo";
}

export function day(d: string | null | undefined) {
  return String(d || "").slice(8, 10);
}

export function monthShort(d: string | null | undefined) {
  return MONTH_SHORT[Number(String(d || "").slice(5, 7)) - 1] ?? "";
}

export function fmtDate(d: string | null | undefined) {
  const [y, m, dd] = String(d || "").slice(0, 10).split("-");
  return y && m && dd ? `${dd}/${m}/${y}` : "";
}

export function fmtTime(t: string | null | undefined) {
  return t ? String(t).slice(0, 5) : "";
}

export function monthLabelFromKey(key: string | null | undefined) {
  const [y, m] = String(key || "").split("-");
  const name = MONTH_NAMES[Number(m) - 1];
  return name && y ? `${name} ${y}` : "";
}

/** Número sin ceros sobrantes: 8 -> "8", 7.5 -> "7,5". */
export function num(n: number | null | undefined) {
  const v = Number(n) || 0;
  return (Math.round(v * 100) / 100).toLocaleString("es-ES", { maximumFractionDigits: 2 });
}

export function eur(n: number | null | undefined) {
  return (Number(n) || 0).toLocaleString("es-ES", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// =====================================================================
// Rediseño Jostin (encargado): iconos, precios, direcciones y fechas
// =====================================================================

/** Icono minimalista según el tipo de trabajo. */
export function typeIcon(t: string): string {
  switch (t) {
    case "mudanza":
      return "🚚";
    case "reforma":
      return "🔨";
    case "montaje":
      return "🛋️";
    case "visita":
      return "👁️";
    default:
      return "📦";
  }
}

/** Una visita para ver un trabajo y cotizar, no un trabajo cerrado. */
export function isVisit(j: { job_type: string }): boolean {
  return j.job_type === "visita";
}

/** Precio que consta del trabajo (cobrado si ya está, si no el pactado). */
export function priceOf(j: {
  price_amount: number | null;
  closed_price: number | null;
}): number | null {
  return j.closed_price ?? j.price_amount ?? null;
}

/** "350 €" sin decimales sobrantes; vacío si no consta precio. */
export function eurShort(n: number | null | undefined): string {
  return n === null || n === undefined ? "" : `${num(n)} €`;
}

/** Dirección de recogida (mudanza) o de trabajo (resto). */
export function pickupOf(j: {
  job_type: string;
  pickup_point: string | null;
  work_point: string | null;
  address_info: string | null;
}): string | null {
  if (j.pickup_point) return j.pickup_point;
  return j.job_type === "mudanza" ? null : j.work_point || j.address_info || null;
}

export function dropoffOf(j: { dropoff_point: string | null }): string | null {
  return j.dropoff_point || null;
}

/** Ruta en Waze hacia una dirección. */
export function wazeUrl(address: string): string {
  return `https://waze.com/ul?q=${encodeURIComponent(address)}&navigate=yes`;
}

/** Enlace tel: limpio, o vacío si no hay teléfono. */
export function telHref(phone: string | null | undefined): string {
  const clean = String(phone || "").replace(/[^\d+]/g, "");
  return clean ? `tel:${clean}` : "";
}

/** Fecha local de hoy como "YYYY-MM-DD". */
export function todayKey(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

export function dateKeyOf(j: { job_date: string }): string {
  return String(j.job_date || "").slice(0, 10);
}

const WEEKDAY_SHORT = ["DOM", "LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB"];
const WEEKDAY_LONG = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

function parseDateKey(key: string): Date | null {
  const [y, m, d] = String(key || "").slice(0, 10).split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d, 12) : null;
}

/** "VIE" a partir de "YYYY-MM-DD". */
export function weekdayShort(key: string): string {
  const d = parseDateKey(key);
  return d ? WEEKDAY_SHORT[d.getDay()] : "";
}

/** "Viernes" a partir de "YYYY-MM-DD". */
export function weekdayLong(key: string): string {
  const d = parseDateKey(key);
  return d ? WEEKDAY_LONG[d.getDay()] : "";
}

/** "VIE 18 DIC" a partir de "YYYY-MM-DD". */
export function dayLabel(key: string): string {
  return `${weekdayShort(key)} ${day(key)} ${monthShort(key).toUpperCase()}`.trim();
}

/** Ordena por fecha y hora (sin hora, al final del día). */
export function sortByDateTime<T extends { job_date: string; start_time: string | null }>(jobs: T[]): T[] {
  return [...jobs].sort((a, b) =>
    `${dateKeyOf(a)} ${a.start_time || "99:99"}`.localeCompare(`${dateKeyOf(b)} ${b.start_time || "99:99"}`),
  );
}
