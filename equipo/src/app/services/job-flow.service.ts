import { Injectable } from "@angular/core";
import { JobStatus, Role, SupabaseService } from "./supabase.service";

// =====================================================================
// MÁQUINA DE ESTADOS DE UN TRABAJO (único sitio con las reglas)
// =====================================================================
//
//   confirmado ──cerrar──▶ pendiente_revision ──aprobar──▶ finalizado
//        ▲                         │
//        └────────devolver─────────┘
//   confirmado / pendiente_revision ──cancelar──▶ cancelado
//   cancelado ──reactivar──▶ confirmado
//
// El servidor (funciones SQL + trigger guard_job_status) aplica las mismas
// reglas. Este servicio sirve para que la app solo muestre los botones
// posibles, valide antes de enviar y deshaga el cambio en pantalla si el
// servidor lo rechaza.
// =====================================================================

/** Estados antiguos ("pendiente", "en_curso") cuentan como confirmado. */
export function normalizeStatus(status: string | null | undefined): JobStatus {
  if (!status || status === "pendiente" || status === "en_curso") return "confirmado";
  return status as JobStatus;
}

export const STATUS_LABEL: Record<JobStatus, string> = {
  pendiente: "Confirmado",
  confirmado: "Confirmado",
  en_curso: "Confirmado",
  pendiente_revision: "En revisión",
  finalizado: "Finalizado",
  cancelado: "Cancelado",
};

export function statusLabel(status: string | null | undefined): string {
  return STATUS_LABEL[normalizeStatus(status)] ?? String(status ?? "");
}

/** Trabajo abierto: se puede editar, cerrar o cancelar. */
export function isOpen(status: string | null | undefined): boolean {
  return normalizeStatus(status) === "confirmado";
}

export type JobAction = "cerrar" | "aprobar" | "devolver" | "cancelar" | "reactivar";

const ACTION_TARGET: Record<JobAction, JobStatus> = {
  cerrar: "finalizado",
  aprobar: "finalizado",
  devolver: "confirmado",
  cancelar: "cancelado",
  reactivar: "confirmado",
};

interface Rule {
  action: JobAction;
  from: JobStatus[];
  roles: Role[];
  /** El encargado solo puede actuar en sus propios trabajos. */
  ownOnly?: Role[];
}

const RULES: Rule[] = [
  // Desde el 4-12-2026 los trabajos los cierra solo la oficina, en un paso (cerrar_y_aprobar_trabajo).
  { action: "cerrar", from: ["confirmado"], roles: ["admin", "secretaria"] },
  { action: "aprobar", from: ["pendiente_revision"], roles: ["admin", "secretaria"] },
  { action: "devolver", from: ["pendiente_revision"], roles: ["admin", "secretaria"] },
  { action: "cancelar", from: ["confirmado", "pendiente_revision"], roles: ["admin", "secretaria"] },
  { action: "reactivar", from: ["cancelado"], roles: ["admin", "secretaria"] },
];

export interface FlowJob {
  id: string;
  status: string;
  encargado_id?: string | null;
  [key: string]: any;
}

export interface FlowActor {
  id: string;
  role: Role;
}

/** Datos que exige cada paso. */
export interface TransitionData {
  reason?: string | null;
  /** cerrar: lo valida a fondo app-job-close-form y el servidor. */
  participants?: number;
  price?: number | null;
}

export interface TransitionCheck {
  ok: boolean;
  reason?: string;
}

/**
 * ¿Puede `actor` hacer `action` sobre `job` con estos datos?
 * Comprueba estado actual, rol, propiedad y datos obligatorios.
 */
export function canTransition(
  job: FlowJob,
  action: JobAction,
  actor: FlowActor | null,
  data: TransitionData = {},
): TransitionCheck {
  if (!actor) return { ok: false, reason: "Tienes que iniciar sesión." };

  const from = normalizeStatus(job.status);
  const rule = RULES.find((r) => r.action === action);
  if (!rule) return { ok: false, reason: "Acción desconocida." };

  if (!rule.roles.includes(actor.role)) {
    return { ok: false, reason: "Tu perfil no puede hacer esto." };
  }
  if (rule.ownOnly?.includes(actor.role) && job.encargado_id !== actor.id) {
    return { ok: false, reason: "Solo el encargado de este trabajo puede hacerlo." };
  }
  if (!rule.from.includes(from)) {
    return { ok: false, reason: `No se puede ${action} un trabajo ${statusLabel(from).toLowerCase()}.` };
  }

  const reason = (data.reason ?? "").trim();
  if ((action === "cancelar" || action === "devolver") && reason.length < 3) {
    return { ok: false, reason: action === "cancelar" ? "Escribe el motivo de la cancelación." : "Escribe el motivo de la devolución." };
  }
  if (action === "cerrar") {
    if (data.participants !== undefined && data.participants < 1) {
      return { ok: false, reason: "Indica al menos un participante." };
    }
    if (data.price !== undefined && (data.price === null || data.price < 0)) {
      return { ok: false, reason: "Indica cuánto se cobró al cliente." };
    }
  }
  return { ok: true };
}

/** Acciones posibles para mostrar solo los botones válidos. */
export function availableActions(job: FlowJob, actor: FlowActor | null): JobAction[] {
  if (!actor) return [];
  const from = normalizeStatus(job.status);
  return RULES.filter(
    (r) =>
      r.roles.includes(actor.role) &&
      r.from.includes(from) &&
      !(r.ownOnly?.includes(actor.role) && job.encargado_id !== actor.id),
  ).map((r) => r.action);
}

// ---------------------------------------------------------------------
// Errores del servidor -> mensaje claro
// ---------------------------------------------------------------------

export type FlowErrorKind = "conflict" | "validation" | "forbidden" | "network" | "missing" | "unknown";

export class FlowError extends Error {
  constructor(
    public readonly kind: FlowErrorKind,
    message: string,
  ) {
    super(message);
    this.name = "FlowError";
  }
}

/** Traduce un error de Supabase/PostgREST o de red. */
export function toFlowError(err: any): FlowError {
  if (err instanceof FlowError) return err;

  const code: string = String(err?.code ?? "");
  const status: number = Number(err?.status ?? 0);
  const msg: string = String(err?.message ?? err ?? "");

  if (/failed to fetch|network|load failed|timeout|offline/i.test(msg) || (!code && !status && /fetch/i.test(msg))) {
    return new FlowError("network", "Sin conexión. No se ha guardado nada; inténtalo de nuevo.");
  }
  if (/could not find the function|schema cache/i.test(msg) || code === "PGRST202") {
    return new FlowError("missing", "Falta actualizar la base de datos (ejecuta en Supabase el último EJECUTAR_EN_SQL_EDITOR_*.sql).");
  }
  if (code === "40001" || status === 409 || code === "23505") {
    return new FlowError("conflict", `${msg || "El trabajo cambió mientras lo mirabas."} Hemos recargado los datos.`);
  }
  if (code === "42501" || status === 401 || status === 403) {
    return new FlowError("forbidden", msg || "No tienes permiso para hacer esto.");
  }
  if (code === "22023" || code === "23502" || code === "23514" || code === "P0002" || status === 400 || status === 422) {
    return new FlowError("validation", msg || "Revisa los datos.");
  }
  return new FlowError("unknown", msg || "Algo ha fallado. Inténtalo de nuevo.");
}

export interface StatusHistoryEntry {
  id: number;
  job_id: string;
  from_status: string | null;
  to_status: string;
  changed_by: string | null;
  changed_at: string;
  note: string | null;
  changed_by_name?: string | null;
}

@Injectable({ providedIn: "root" })
export class JobFlowService {
  constructor(private readonly supa: SupabaseService) {}

  /**
   * Cambia el estado con actualización optimista: el trabajo se ve ya en el
   * estado nuevo y, si el servidor lo rechaza (409, 422, red...), se deja
   * exactamente como estaba y se lanza un FlowError con un mensaje claro.
   */
  async run(
    job: FlowJob,
    action: JobAction,
    actor: FlowActor | null,
    data: TransitionData,
    call: () => Promise<unknown>,
  ): Promise<void> {
    const check = canTransition(job, action, actor, data);
    if (!check.ok) throw new FlowError("validation", check.reason ?? "No se puede hacer este cambio.");

    const snapshot = { ...job };
    job.status = ACTION_TARGET[action];
    try {
      await call();
    } catch (err) {
      for (const k of Object.keys(job)) delete job[k];
      Object.assign(job, snapshot);
      throw toFlowError(err);
    }
  }

  async cancel(job: FlowJob, actor: FlowActor | null, reason: string) {
    await this.run(job, "cancelar", actor, { reason }, async () => {
      const { data, error } = await this.supa.supabase.rpc("cancelar_trabajo", {
        p_job: job.id,
        p_reason: reason.trim(),
      });
      if (error) throw error;
      Object.assign(job, data ?? {});
    });
  }

  async reactivate(job: FlowJob, actor: FlowActor | null) {
    await this.run(job, "reactivar", actor, {}, async () => {
      const { data, error } = await this.supa.supabase.rpc("reactivar_trabajo", { p_job: job.id });
      if (error) throw error;
      Object.assign(job, data ?? {});
    });
  }

  /** Historial de estados (quién, cuándo, de qué a qué y nota). */
  async history(jobId: string): Promise<StatusHistoryEntry[]> {
    const { data, error } = await this.supa.supabase
      .from("job_status_history")
      .select("id, job_id, from_status, to_status, changed_by, changed_at, note")
      .eq("job_id", jobId)
      .order("changed_at", { ascending: true });
    if (error) throw toFlowError(error);

    const rows = (data ?? []) as StatusHistoryEntry[];
    const ids = [...new Set(rows.map((r) => r.changed_by).filter(Boolean))] as string[];
    if (ids.length) {
      try {
        const team = await this.supa.listTeam();
        const names = new Map(team.map((t: any) => [t.id, t.full_name]));
        rows.forEach((r) => (r.changed_by_name = r.changed_by ? names.get(r.changed_by) ?? null : null));
      } catch {
        // Sin nombres: se muestra solo la fecha
      }
    }
    return rows;
  }
}
