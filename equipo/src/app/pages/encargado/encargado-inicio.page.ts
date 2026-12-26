import { Component } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterLink } from "@angular/router";
import { IonContent, IonRefresher, IonRefresherContent } from "@ionic/angular/standalone";

import { NotificationBellComponent } from "../../components/notification-bell.component";
import { WebPushCardComponent } from "../../components/web-push-card.component";
import { EncargadoJob, Profile, SupabaseService } from "../../services/supabase.service";
import { EncargadoJobDetailComponent } from "./encargado-job-detail.component";
import { EncargadoJobRowComponent } from "./encargado-job-row.component";
import { ENCARGADO_STYLES } from "./encargado.styles";
import { MonthCursor, dateKeyOf, groupOf, isVisit, sortByDateTime, todayKey } from "./encargado.shared";

// =====================================================================
// INICIO DEL ENCARGADO (rediseño Jostin)
// Pantalla larga, sin menú de abajo: trabajos de hoy primero,
// después trabajos por hacer y trabajos hechos. Notificaciones
// arriba en la esquina y avatar (lleva a Ajustes). Mi dinero queda
// accesible desde el enlace de abajo.
// =====================================================================
@Component({
  selector: "app-encargado-inicio",
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    IonContent,
    IonRefresher,
    IonRefresherContent,
    NotificationBellComponent,
    WebPushCardComponent,
    EncargadoJobRowComponent,
    EncargadoJobDetailComponent,
  ],
  template: `
    <ion-content>
      <ion-refresher slot="fixed" (ionRefresh)="refresh($event)">
        <ion-refresher-content></ion-refresher-content>
      </ion-refresher>

      <div class="j-page">
        <div class="j-top">
          <div class="j-zone">
            <small>Ensanche de Vallecas</small>
            <strong>Madrid</strong>
          </div>
          <div class="j-top-actions">
            <app-notification-bell></app-notification-bell>
            <a class="j-avatar" routerLink="/ajustes" aria-label="Ajustes">{{ initials }}</a>
          </div>
        </div>

        <h1 class="j-hello">
          Hola{{ firstName ? ", " + firstName : "" }}.<br />
          <span class="accent" *ngIf="todayJobs.length === 1">Hoy tienes 1 trabajo,</span>
          <span class="accent" *ngIf="todayJobs.length !== 1">Hoy tienes {{ todayJobs.length }} trabajos,</span><br />
          listos para salir.
        </h1>

        <app-web-push-card></app-web-push-card>

        <div class="j-error" *ngIf="error">{{ error }}</div>

        <!-- TRABAJOS DE HOY -->
        <div class="j-section-head">
          <h2>Trabajos de hoy</h2>
          <a class="j-more" routerLink="/employee/calendario">Ver más →</a>
        </div>
        <div class="j-skeleton" *ngIf="loading"></div>
        <ng-container *ngIf="!loading">
          <app-encargado-job-row
            *ngFor="let j of todayJobs"
            [job]="j"
            variant="hoy"
            (open)="selected = $event"
          ></app-encargado-job-row>
          <div class="j-empty" *ngIf="todayJobs.length === 0 && !error">Hoy no tienes trabajos.</div>
        </ng-container>

        <!-- VISITAS -->
        <div class="j-section-head">
          <h2>👁️ Visitas</h2>
          <a class="j-more" routerLink="/employee/calendario">Calendario →</a>
        </div>
        <div class="j-skeleton" *ngIf="loading"></div>
        <ng-container *ngIf="!loading">
          <app-encargado-job-row
            *ngFor="let j of visits"
            [job]="j"
            [variant]="isTodayVisit(j) ? 'hoy' : 'row'"
            (open)="selected = $event"
          ></app-encargado-job-row>
          <div class="j-empty" *ngIf="visits.length === 0 && !error">No hay visitas agendadas este mes.</div>
        </ng-container>

        <!-- TRABAJOS POR HACER -->
        <div class="j-section-head">
          <h2>Trabajos por hacer</h2>
          <a class="j-more" routerLink="/employee/calendario">Calendario →</a>
        </div>
        <div class="j-skeleton" *ngIf="loading"></div>
        <ng-container *ngIf="!loading">
          <app-encargado-job-row
            *ngFor="let j of visibleUpcoming"
            [job]="j"
            variant="row"
            (open)="selected = $event"
          ></app-encargado-job-row>
          <div class="j-empty" *ngIf="upcoming.length === 0 && !error">No hay trabajos próximos este mes.</div>
          <button type="button" class="j-more" *ngIf="upcoming.length > preview" (click)="showAllUpcoming = !showAllUpcoming">
            {{ showAllUpcoming ? "Ver menos ↑" : "Ver más →" }}
          </button>
        </ng-container>

        <!-- TRABAJOS HECHOS -->
        <div class="j-section-head">
          <h2>Trabajos hechos</h2>
          <button type="button" class="j-more" *ngIf="done.length > preview" (click)="showAllDone = !showAllDone">
            {{ showAllDone ? "Ver menos ↑" : "Ver más →" }}
          </button>
        </div>
        <div class="j-skeleton" *ngIf="loading"></div>
        <ng-container *ngIf="!loading">
          <app-encargado-job-row
            *ngFor="let j of visibleDone"
            [job]="j"
            variant="row"
            (open)="selected = $event"
          ></app-encargado-job-row>
          <div class="j-empty" *ngIf="done.length === 0 && !error">Todavía no hay trabajos hechos este mes.</div>
        </ng-container>

        <!-- Accesos discretos (sin menú de abajo) -->
        <nav class="j-foot-links">
          <a routerLink="/employee/finanzas">Mi dinero</a>
          <a routerLink="/employee/calendario">Calendario</a>
          <a routerLink="/ajustes">Ajustes</a>
        </nav>
      </div>
    </ion-content>

    <app-encargado-job-detail
      [job]="selected"
      [myId]="myId"
      (closed)="selected = null"
      (saved)="afterSaved()"
    ></app-encargado-job-detail>
  `,
  styles: [ENCARGADO_STYLES],
})
export class EncargadoInicioPage {
  readonly preview = 5;
  jobs: EncargadoJob[] = [];
  profile: Profile | null = null;
  myId = "";
  loading = true;
  error = "";
  selected: EncargadoJob | null = null;
  showAllUpcoming = false;
  showAllDone = false;

  constructor(private readonly supabase: SupabaseService) {}

  get firstName(): string {
    return (this.profile?.full_name || "").trim().split(/\s+/)[0] || "";
  }

  get initials(): string {
    const parts = (this.profile?.full_name || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "·";
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  /** Abiertos de hoy, por hora. */
  get todayJobs(): EncargadoJob[] {
    const today = todayKey();
    return sortByDateTime(
      this.jobs.filter((j) => !isVisit(j) && groupOf(j.status) === "confirmados" && dateKeyOf(j) === today),
    );
  }

  /** Abiertos futuros del mes, cada uno en su cuadrito. */
  get upcoming(): EncargadoJob[] {
    const today = todayKey();
    return sortByDateTime(
      this.jobs.filter((j) => !isVisit(j) && groupOf(j.status) === "confirmados" && dateKeyOf(j) > today),
    );
  }

  /** Hechos del mes (sin cancelados), lo más reciente arriba. */
  get done(): EncargadoJob[] {
    return sortByDateTime(
      this.jobs.filter((j) => !isVisit(j) && groupOf(j.status) === "terminados" && j.status !== "cancelado"),
    ).reverse();
  }

  /** Visitas abiertas de hoy en adelante, por fecha y hora. */
  get visits(): EncargadoJob[] {
    const today = todayKey();
    return sortByDateTime(
      this.jobs.filter((j) => isVisit(j) && groupOf(j.status) === "confirmados" && dateKeyOf(j) >= today),
    );
  }

  isTodayVisit(j: EncargadoJob): boolean {
    return dateKeyOf(j) === todayKey();
  }

  get visibleUpcoming(): EncargadoJob[] {
    return this.showAllUpcoming ? this.upcoming : this.upcoming.slice(0, this.preview);
  }

  get visibleDone(): EncargadoJob[] {
    return this.showAllDone ? this.done : this.done.slice(0, this.preview);
  }

  async ionViewWillEnter() {
    await this.load();
  }

  async refresh(event: any) {
    await this.load();
    event?.target?.complete?.();
  }

  async afterSaved() {
    this.selected = null;
    await this.load();
  }

  async load() {
    this.error = "";
    try {
      const cursor = new MonthCursor();
      const [jobs, profile, user] = await Promise.all([
        this.supabase.getEncargadoJobs(cursor.year, cursor.month),
        this.supabase.getMyProfile().catch(() => null),
        this.supabase.getCurrentUser().catch(() => null),
      ]);
      this.jobs = jobs;
      this.profile = profile;
      this.myId = user?.id ?? profile?.id ?? "";
    } catch (e: any) {
      this.error = e?.message || "No se pudieron cargar tus trabajos.";
    } finally {
      this.loading = false;
    }
  }
}
