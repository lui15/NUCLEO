// =====================================================================
// Teléfono en formato internacional E.164 (+34600000000)
// Las mismas reglas que supabase/functions/_shared/http.ts y que la
// restricción profiles_phone_e164 de la base de datos.
// =====================================================================

export const E164_RE = /^\+[1-9]\d{7,14}$/;

/**
 * Normaliza lo que escribe el usuario.
 * - "" -> null (sin teléfono)
 * - "600 00 00 00" -> "+34600000000"
 * - "0034 600..." -> "+34600..."
 * - algo no válido -> "" (para mostrar el error)
 */
export function normalizePhone(value: string | null | undefined, defaultCountry = "+34"): string | null {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  let v = raw.replace(/[\s().-]/g, "");
  if (v.startsWith("00")) v = "+" + v.slice(2);
  if (!v.startsWith("+") && /^[6789]\d{8}$/.test(v)) v = defaultCountry + v;
  return E164_RE.test(v) ? v : "";
}

export function isValidPhone(value: string | null | undefined): boolean {
  return normalizePhone(value) !== "";
}

/** +34600000000 -> "+34 600 00 00 00" (solo para mostrar). */
export function formatPhone(e164: string | null | undefined): string {
  if (!e164) return "";
  const m = /^\+34(\d{3})(\d{2})(\d{2})(\d{2})$/.exec(e164);
  return m ? `+34 ${m[1]} ${m[2]} ${m[3]} ${m[4]}` : e164;
}

export const LOCALE_OPTIONS: { value: string; label: string }[] = [
  { value: "es-ES", label: "Español" },
  { value: "en-US", label: "English" },
  { value: "pt-PT", label: "Português" },
  { value: "ro-RO", label: "Română" },
  { value: "fr-FR", label: "Français" },
];

export const TIMEZONE_OPTIONS: { value: string; label: string }[] = [
  { value: "Europe/Madrid", label: "España peninsular (Madrid)" },
  { value: "Atlantic/Canary", label: "Canarias" },
  { value: "Europe/Lisbon", label: "Portugal (Lisboa)" },
  { value: "Europe/London", label: "Reino Unido (Londres)" },
  { value: "Europe/Bucharest", label: "Rumanía (Bucarest)" },
  { value: "America/Santo_Domingo", label: "República Dominicana" },
  { value: "UTC", label: "UTC" },
];
