import { inject } from "@angular/core";
import { ActivatedRouteSnapshot, CanActivateFn, CanMatchFn, Router, RouterStateSnapshot, UrlTree } from "@angular/router";
import { SupabaseService, Profile, Role, homeForRole } from "./supabase.service";
import { isUnifiedApp, openAdminPanel } from "./unified-app";
import { environment } from "../../environments/environment";

// =====================================================
// GUARDS POR ROL
// =====================================================
//
// Importante: esto solo decide QUÉ PANTALLAS se ven.
// La protección real de los datos está en Supabase (RLS).
//
// - admin       -> /admin
// - secretaria  -> /secretaria
// - encargado   -> /employee
// - ayudante    -> /employee
//
// Si la cuenta no está activa se cierra la sesión.
// Si tiene que cambiar la contraseña inicial -> /cuenta/clave
// =====================================================

async function loadProfile(supabase: SupabaseService): Promise<Profile | null> {
  try {
    return await supabase.getMyProfile();
  } catch {
    return null;
  }
}

function isUsable(profile: Profile | null): profile is Profile {
  return (
    !!profile &&
    profile.is_active !== false &&
    profile.account_status === "activo" &&
    !profile.deleted_at
  );
}

async function redirectOut(
  supabase: SupabaseService,
  router: Router,
  profile: Profile | null,
): Promise<UrlTree> {
  if (profile && !isUsable(profile)) {
    await supabase.signOut();
    return router.parseUrl("/login?motivo=cuenta");
  }

  if (!profile) {
    return router.parseUrl("/login");
  }

  if (profile.must_change_password) {
    return router.parseUrl("/cuenta/clave");
  }

  return router.parseUrl(homeForRole(profile.role));
}

/** Guard genérico: permite la ruta solo a los roles indicados. */
export function roleGuard(...roles: Role[]): (route: ActivatedRouteSnapshot, state: RouterStateSnapshot) => Promise<boolean | UrlTree> {
  return async (_route, state) => {
    const supabase = inject(SupabaseService);
    const router = inject(Router);

    const profile = await loadProfile(supabase);

    if (
      isUsable(profile) &&
      roles.includes(profile.role) &&
      !profile.must_change_password
    ) {
      return true;
    }

    // Sin sesión: al login guardando la ruta pedida (p. ej. el enlace
    // directo a un trabajo), para aterrizar en ella tras entrar.
    if (!profile) {
      return router.createUrlTree(["/login"], {
        queryParams: { volver: state.url },
      });
    }

    return redirectOut(supabase, router, profile);
  };
}

const adminOnly = roleGuard("admin");

/** En la app unida, el administrador no usa estas pantallas: va a su panel. */
export const adminGuard: CanActivateFn = async (route, state) => {
  const supabase = inject(SupabaseService);
  const allowed = await adminOnly(route, state);

  if (allowed === true && isUnifiedApp()) {
    return !(await openAdminPanel(supabase.supabase, environment.supabaseUrl));
  }

  return allowed;
};

export const secretaryGuard: CanActivateFn = roleGuard("secretaria");

export const employeeGuard: CanActivateFn = roleGuard("encargado", "ayudante");

/** Cualquier usuario con sesión y cuenta activa (p. ej. cambiar contraseña). */
export const signedInGuard: CanActivateFn = async () => {
  const supabase = inject(SupabaseService);
  const router = inject(Router);

  const profile = await loadProfile(supabase);

  if (isUsable(profile)) {
    return true;
  }

  return redirectOut(supabase, router, profile);
};

// =====================================================
// LOGIN
// =====================================================
//
// Como Trello: si ya hay una sesión guardada en el móvil y la cuenta está
// activa, la app entra directa al inicio de su rol, sin pedir contraseña
// ni huella. El login (y la huella) solo aparece al cerrar sesión, si la
// sesión caduca o si la cuenta deja de estar activa.
//
export const publicOnlyGuard: CanActivateFn = async () => {
  const supabase = inject(SupabaseService);
  const router = inject(Router);

  const { data } = await supabase.supabase.auth.getSession();
  if (!data.session) {
    return true;
  }

  const profile = await loadProfile(supabase);

  if (isUsable(profile)) {
    return router.parseUrl(
      profile.must_change_password ? "/cuenta/clave" : homeForRole(profile.role),
    );
  }

  if (profile) {
    // Cuenta suspendida o eliminada: se cierra la sesión y se queda en el login
    await supabase.signOut();
  }

  return true;
};

// =====================================================
// PANEL DEL ENCARGADO
// =====================================================
// Las rutas /employee/inicio, /trabajos y /finanzas tienen una versión
// propia para el encargado. Este canMatch elige esa versión solo cuando el
// usuario conectado es encargado; el ayudante sigue con las de siempre.
export const encargadoMatch: CanMatchFn = async () => {
  const supabase = inject(SupabaseService);
  const profile = await loadProfile(supabase);
  return isUsable(profile) && profile.role === "encargado";
};

/**
 * "Mi dinero" nuevo (sueldo del mes, adelantos y pendiente): encargados y
 * ayudantes con sueldo fijo. El ayudante por horas/días sigue con el suyo.
 */
export const myMoneyMatch: CanMatchFn = async () => {
  const supabase = inject(SupabaseService);
  const profile = await loadProfile(supabase);
  if (!isUsable(profile)) return false;
  if (profile.role === "encargado") return true;
  return (
    profile.role === "ayudante" &&
    (profile.payment_method === "fijo" || profile.salary_type === "mes")
  );
};
