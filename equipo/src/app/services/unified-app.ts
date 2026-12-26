import { SupabaseClient } from "@supabase/supabase-js";

// =====================================================
// APP UNIDA
// =====================================================
// La app TRAMO lleva dentro las pantallas del equipo y el panel de Luis
// (/nucleo/). La marca TRAMO_UNIDA la pone movil-apk/build.mjs; en la web
// normal de Tramo no existe y nada de esto se activa.

const PANEL_URL = "/nucleo/index.html";
const PANEL_SESSION_KEY = "nucleo-movil";

export function isUnifiedApp(): boolean {
  return (window as any).TRAMO_UNIDA === true;
}

/**
 * Pasa la sesión del administrador al panel y lo abre. La sesión se MUEVE
 * (no se copia): si las dos partes renovaran la misma, Supabase la cerraría.
 */
export async function openAdminPanel(client: SupabaseClient, supabaseUrl: string): Promise<boolean> {
  await client.auth.stopAutoRefresh();
  const { data } = await client.auth.getSession();
  if (!data.session) return false;

  localStorage.setItem(PANEL_SESSION_KEY, JSON.stringify(data.session));
  localStorage.removeItem(`sb-${new URL(supabaseUrl).hostname.split(".")[0]}-auth-token`);
  // El panel vuelve a apuntar este móvil a sus avisos.
  localStorage.removeItem("push-token");
  window.location.replace(PANEL_URL);
  return true;
}
