import { Component, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import {
  IonContent,
  IonIcon,
  IonSpinner,
  IonRefresher,
  IonRefresherContent,
  ToastController,
} from "@ionic/angular/standalone";
import { addIcons } from "ionicons";
import {
  checkmarkCircleOutline,
  timeOutline,
  alertCircleOutline,
  calendarOutline,
  playOutline,
  arrowUndoOutline,
} from "ionicons/icons";

import { SupabaseService } from "../../services/supabase.service";
import { PageHeaderComponent } from "../../components/page-header.component";
import { TabbarComponent } from "../../components/tabbar.component";

interface Tarea {
  id: string;
  titulo: string;
  detalle: string | null;
  fecha_limite: string | null;
  prioridad: "normal" | "urgente";
  estado: "pendiente" | "en_curso" | "hecha" | "cancelada";
  respuesta: string | null;
  hecha_at: string | null;
  created_at: string;
}

// =====================================================
// MIS TAREAS
// Tareas que manda el administrador (desde Núcleo). Llegan como aviso al
// móvil; aquí se ven, se empiezan y se marcan como hechas con una respuesta.
// =====================================================
@Component({
  selector: "app-tareas",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonIcon,
    IonSpinner,
    IonRefresher,
    IonRefresherContent,
    PageHeaderComponent,
    TabbarComponent,
  ],
  template: `
    <app-page-header title="Mis tareas" subtitle="Lo que te han pedido"></app-page-header>

    <ion-content class="tk-content">
      <ion-refresher slot="fixed" (ionRefresh)="refresh($event)">
        <ion-refresher-content></ion-refresher-content>
      </ion-refresher>

      <div class="tk-wrap">
        <div class="tk-error" *ngIf="error"><ion-icon name="alert-circle-outline"></ion-icon>{{ error }}</div>
        <div class="tk-loading" *ngIf="loading"><ion-spinner></ion-spinner></div>

        <ng-container *ngIf="!loading">
          <h2 class="tk-h">Por hacer <span>{{ abiertas.length }}</span></h2>
          <p class="tk-empty" *ngIf="!abiertas.length">No tienes tareas pendientes. 🎉</p>

          <article class="tk-card" *ngFor="let t of abiertas" [class.urg]="t.prioridad === 'urgente'" [class.sel]="t.id === destacada">
            <div class="tk-top">
              <strong>{{ t.titulo }}</strong>
              <span class="tk-pill urg" *ngIf="t.prioridad === 'urgente'">Urgente</span>
              <span class="tk-pill run" *ngIf="t.estado === 'en_curso'">En curso</span>
            </div>
            <p class="tk-det" *ngIf="t.detalle">{{ t.detalle }}</p>
            <div class="tk-meta">
              <span *ngIf="t.fecha_limite" [class.late]="vencida(t)"><ion-icon name="calendar-outline"></ion-icon>Para el {{ fecha(t.fecha_limite) }}</span>
              <span><ion-icon name="time-outline"></ion-icon>Recibida {{ hace(t.created_at) }}</span>
            </div>

            <textarea class="tk-resp" *ngIf="abierta === t.id" [(ngModel)]="respuesta" maxlength="1000"
              placeholder="¿Algo que contar? (opcional) Ej.: llamado, viene el martes a las 10"></textarea>

            <div class="tk-actions">
              <button class="tk-btn sec" *ngIf="t.estado === 'pendiente'" (click)="cambiar(t, 'en_curso')" [disabled]="saving">
                <ion-icon name="play-outline"></ion-icon>Empezar
              </button>
              <button class="tk-btn" *ngIf="abierta !== t.id" (click)="abrir(t)" [disabled]="saving">
                <ion-icon name="checkmark-circle-outline"></ion-icon>Hecha
              </button>
              <button class="tk-btn" *ngIf="abierta === t.id" (click)="cambiar(t, 'hecha')" [disabled]="saving">
                <ion-icon name="checkmark-circle-outline"></ion-icon>Confirmar hecha
              </button>
            </div>
          </article>

          <h2 class="tk-h" *ngIf="hechas.length">Hechas <span>{{ hechas.length }}</span></h2>
          <article class="tk-card done" *ngFor="let t of hechas">
            <div class="tk-top"><strong>{{ t.titulo }}</strong></div>
            <p class="tk-det" *ngIf="t.respuesta">Tu respuesta: {{ t.respuesta }}</p>
            <div class="tk-meta">
              <span><ion-icon name="checkmark-circle-outline"></ion-icon>Hecha {{ hace(t.hecha_at || t.created_at) }}</span>
              <button class="tk-link" (click)="cambiar(t, 'pendiente')" [disabled]="saving"><ion-icon name="arrow-undo-outline"></ion-icon>Reabrir</button>
            </div>
          </article>
        </ng-container>
      </div>
    </ion-content>
    <app-tabbar></app-tabbar>
  `,
  styles: [
    `
      .tk-content { --background: var(--tramo-bg, var(--t-surface-2)); }
      .tk-wrap { max-width: 720px; margin: 0 auto; padding: 16px 16px 110px; }
      .tk-h { display: flex; align-items: center; gap: 8px; font-size: 17px; margin: 18px 4px 10px; }
      .tk-h span { font-size: 12px; background: var(--t-surface-3, #eef0f4); border-radius: 999px; padding: 2px 9px; }
      .tk-empty { color: var(--t-text-2, #6b7280); padding: 18px 6px; }
      .tk-card { background: var(--t-surface-1, #fff); border-radius: 18px; padding: 14px 16px; margin-bottom: 10px;
        box-shadow: 0 1px 2px rgba(15, 23, 42, .06); border: 1px solid transparent; }
      .tk-card.urg { border-color: #f87171; }
      .tk-card.sel { box-shadow: 0 0 0 3px rgba(59, 130, 246, .35); }
      .tk-card.done { opacity: .75; }
      .tk-top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .tk-top strong { font-size: 15.5px; flex: 1; min-width: 60%; }
      .tk-pill { font-size: 11.5px; font-weight: 700; border-radius: 999px; padding: 2px 9px; }
      .tk-pill.urg { background: #fee2e2; color: #b91c1c; }
      .tk-pill.run { background: #dbeafe; color: #1d4ed8; }
      .tk-det { margin: 8px 0 0; white-space: pre-wrap; line-height: 1.45; font-size: 14px; }
      .tk-meta { display: flex; gap: 14px; flex-wrap: wrap; align-items: center; margin-top: 10px; font-size: 12.5px; color: var(--t-text-2, #6b7280); }
      .tk-meta span { display: inline-flex; align-items: center; gap: 4px; }
      .tk-meta .late { color: #b91c1c; font-weight: 700; }
      .tk-resp { width: 100%; margin-top: 10px; min-height: 64px; border-radius: 12px; border: 1px solid var(--t-border, #e5e7eb);
        padding: 10px; font: inherit; background: var(--t-surface-2, #f7f7f9); color: inherit; }
      .tk-actions { display: flex; gap: 8px; margin-top: 12px; justify-content: flex-end; }
      .tk-btn { display: inline-flex; align-items: center; gap: 6px; border: 0; border-radius: 999px; padding: 10px 16px;
        font-weight: 700; font-size: 14px; background: #16a34a; color: #fff; cursor: pointer; }
      .tk-btn.sec { background: var(--t-surface-3, #eef0f4); color: inherit; }
      .tk-btn:disabled { opacity: .6; }
      .tk-link { border: 0; background: none; color: inherit; text-decoration: underline; display: inline-flex; align-items: center; gap: 4px; cursor: pointer; font-size: 12.5px; }
      .tk-error { display: flex; gap: 8px; align-items: center; color: #b91c1c; background: #fee2e2; border-radius: 12px; padding: 10px 12px; }
      .tk-loading { display: grid; place-items: center; padding: 40px; }
    `,
  ],
})
export class TareasPage implements OnInit {
  tareas: Tarea[] = [];
  loading = true;
  saving = false;
  error = "";
  abierta: string | null = null;
  respuesta = "";
  destacada: string | null = null;

  constructor(
    private readonly sb: SupabaseService,
    private readonly toast: ToastController,
  ) {
    addIcons({ checkmarkCircleOutline, timeOutline, alertCircleOutline, calendarOutline, playOutline, arrowUndoOutline });
  }

  get abiertas(): Tarea[] {
    return this.tareas.filter((t) => t.estado === "pendiente" || t.estado === "en_curso");
  }
  get hechas(): Tarea[] {
    return this.tareas.filter((t) => t.estado === "hecha").slice(0, 20);
  }

  async ngOnInit() {
    this.destacada = new URLSearchParams(location.search).get("id");
    await this.load();
  }

  async load() {
    this.error = "";
    const { data: u } = await this.sb.supabase.auth.getUser();
    if (!u.user) {
      this.loading = false;
      this.error = "Vuelve a iniciar sesión.";
      return;
    }
    const { data, error } = await this.sb.supabase
      .from("tareas")
      .select("id,titulo,detalle,fecha_limite,prioridad,estado,respuesta,hecha_at,created_at")
      .eq("asignada_a", u.user.id)
      .neq("estado", "cancelada")
      .order("created_at", { ascending: false })
      .limit(100);
    this.loading = false;
    if (error) {
      this.error = "No se han podido cargar las tareas.";
      return;
    }
    const orden = (t: Tarea) => (t.prioridad === "urgente" ? 0 : 1);
    this.tareas = ((data as Tarea[]) ?? []).sort(
      (a, b) => orden(a) - orden(b) || (a.fecha_limite ?? "9999").localeCompare(b.fecha_limite ?? "9999"),
    );
  }

  async refresh(ev: CustomEvent) {
    await this.load();
    (ev.target as HTMLIonRefresherElement).complete();
  }

  abrir(t: Tarea) {
    this.abierta = t.id;
    this.respuesta = t.respuesta ?? "";
  }

  async cambiar(t: Tarea, estado: Tarea["estado"]) {
    this.saving = true;
    const cambio: Partial<Tarea> = { estado };
    if (estado === "hecha") cambio.respuesta = this.respuesta.trim() || null;
    const { error } = await this.sb.supabase.from("tareas").update(cambio).eq("id", t.id);
    this.saving = false;
    if (error) {
      (await this.toast.create({ message: "No se pudo guardar. Prueba otra vez.", duration: 2500, color: "danger" })).present();
      return;
    }
    Object.assign(t, cambio);
    this.abierta = null;
    this.respuesta = "";
    const msg = estado === "hecha" ? "¡Hecha! Ya le ha llegado el aviso." : estado === "en_curso" ? "Tarea empezada" : "Tarea reabierta";
    (await this.toast.create({ message: msg, duration: 2000, color: estado === "hecha" ? "success" : "medium" })).present();
  }

  vencida(t: Tarea): boolean {
    return !!t.fecha_limite && t.fecha_limite < new Date().toISOString().slice(0, 10);
  }

  fecha(d: string): string {
    return new Date(d + "T12:00").toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" });
  }

  hace(iso: string): string {
    const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (min < 60) return min <= 1 ? "ahora" : `hace ${min} min`;
    const h = Math.round(min / 60);
    if (h < 24) return `hace ${h} h`;
    const d = Math.round(h / 24);
    return d === 1 ? "ayer" : `hace ${d} días`;
  }
}
