// Utilidades HTTP compartidas por las Edge Functions de Tramo.

export const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export function fail(message: string, status = 400): Response {
  return json({ error: message }, status);
}

export function preflight(req: Request): Response | null {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return fail("Método no permitido", 405);
  }
  return null;
}

export const USERNAME_RE = /^[a-z0-9._-]{3,30}$/;
export const MIN_PASSWORD = 8;

export function normalizeUsername(value: unknown): string {
  return String(value ?? "").trim().toLowerCase();
}

// ---------------------------------------------------------------------
// Teléfono en formato internacional E.164 (+34600000000)
// Acepta "600 00 00 00", "0034600000000" o "+34 600-000-000".
// Un número español de 9 cifras (6, 7, 8 o 9) recibe el prefijo +34.
// ---------------------------------------------------------------------
export const E164_RE = /^\+[1-9]\d{7,14}$/;

export function normalizePhone(value: unknown, defaultCountry = "+34"): string | null {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  let v = raw.replace(/[\s().-]/g, "");
  if (v.startsWith("00")) v = "+" + v.slice(2);
  if (!v.startsWith("+") && /^[6789]\d{8}$/.test(v)) v = defaultCountry + v;
  return E164_RE.test(v) ? v : "";
}

export const LOCALES = ["es-ES", "en-US", "pt-PT", "ro-RO", "fr-FR"];
export const TIMEZONE_RE = /^([A-Za-z]+(\/[A-Za-z_+-]+)+|UTC)$/;
