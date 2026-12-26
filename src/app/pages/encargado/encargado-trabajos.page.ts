import { Component, OnDestroy, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { Subscription } from "rxjs";
import { IonContent, IonRefresher, IonRefresherContent } from "@ionic/angular/standalone";

import { EncargadoJob, SupabaseService } from "../../services/supabase.service";
import { EncargadoJobDetailComponent } from "./encargado-job-detail.component";
import { EncargadoJobRowComponent } from "./encargado-job-row.component";
import { ENCARGADO_STYLES } from "./encargado.styles";
import { MonthCursor, dateKeyOf, groupOf, sortByDateTime, todayKey } from "./encargado.shared";

type ListKind = "por-hacer" | "hechos";

// =====================================================================
// TRABAJOS DEL ENCARGADO (rediseño Jostin)
// Lista del mes en dos grupos: por hacer y hechos, cada trabajo en
// su cuadrito. Sin menú de abajo; se vuelve con la flecha.
// Acepta los enlaces antiguos ?f=confirmados / ?f=terminados.
// =====================================================================
@Component({
  selector: "app-encargado-trabajos",
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    IonContent,
    IonRefresher,
    IonRefresherContent,
    EncargadoJobRowComponent,
    EncargadoJobDetailComponent,
  ],
  template: `
    <ion-content>
      <ion-refresher slot="fixed" (ionRefresh)="refresh($event)">
        <ion-refresher-content></ion-refresher-content>
      </ion-refresher>

      <div class="j-page">
        <div class="j-list-head">
          <a class="j-back" routerLink="/employee/inicio" aria-label="Volver">←</a>
          <div class="j-list-title">
            <strong>Trabajos</strong>
            <small>{{ cursor.name }} {{ cursor.year }}</small>
          </div>
          <div class="j-list-arrows">
            <button type="button" class="j-back" (click)="shift(-1)" aria-label="Mes anterior">‹</button>
            <button type="button" class="j-back" (click)="shift(1)" aria-label="Mes siguiente">›</button>
          </div>
        </div>

        <nav class="j-seg">
          <button type="button" [class.on]="kind === 'por-hacer'" (click)="kind = 'por-hacer'">
            Por hacer <span>{{ loading ? "–" : upcoming.length }}</span>
          </button>
          <button type="button" [class.on]="kind === 'hechos'" (click)="kind = 'hechos'">
            Hechos <span>{{ loading ? "–" : done.length }}</span>
          </button>
        </nav>

        <div class="j-error" *ngIf="error">{{ error }}</div>
        <div class="j-skeleton" *ngIf="loading"></div>

        <ng-container *ngIf="!loading && !error">
          <app-encargado-job-row
            *ngFor="let j of visible"
            [job]="j"
            variant="row"
            (open)="selected = $event"
          ></app-encargado-job-row>
          <div class="j-empty" *ngIf="visible.length === 0">
            {{ kind === "por-hacer" ? "No hay trabajos por hacer" : "No hay trabajos hechos" }}
            en {{ cursor.name | lowercase }} de {{ cursor.year }}.
          </div>
        </ng-container>

        <nav class="j-foot-links">
          <a routerLink="/employee/calendario">Calendario</a>
          <a routerLink="/employee/finanzas">Mi dinero</a>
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
  styles: [
    ENCARGADO_STYLES,
    `
      .j-list-head {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .j-list-title {
        flex: 1;
        min-width: 0;
      }
      .j-list-title strong {
        display: block;
        font-size: 22px;
        font-weight: 900;
      }
      .j-list-title small {
        display: block;
        font-size: 13px;
        color: var(--j-muted);
        text-transform: capitalize;
      }
      .j-list-arrows {
        display: flex;
        gap: 8px;
        flex-shrink: 0;
      }
      .j-seg {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
        margin: 18px 0 14px;
        padding: 4px;
        border-radius: 14px;
        border: 1px solid var(--j-border);
        background: #171717;
      }
      .j-seg button {
        min-height: 44px;
        border: 0;
        border-radius: 11px;
        background: transparent;
        color: var(--j-soft);
        font: inherit;
        font-size: 14px;
        font-weight: 800;
        cursor: pointer;
      }
      .j-seg button span {
        display: inline-grid;
        place-items: center;
        min-width: 22px;
        height: 22px;
        padding: 0 6px;
        margin-left: 4px;
        border-radius: 999px;
        background: #262626;
        font-size: 12px;
      }
      .j-seg button.on {
        background: var(--j-orange);
        color: #000;
      }
      .j-seg button.on span {
        background: rgba(0, 0, 0, 0.2);
      }
    `,
  ],
})
export class EncargadoTrabajosPage implements OnInit, OnDestroy {
  cursor = new MonthCursor();
  jobs: EncargadoJob[] = [];
  kind: ListKind = "por-hacer";
  loading = true;
  error = "";
  myId = "";
  selected: EncargadoJob | null = null;

  private sub?: Subscription;
  private requestId = 0;

  constructor(
    private readonly supabase: SupabaseService,
    private readonly route: ActivatedRoute,
  ) {}

  ngOnInit() {
    this.sub = this.route.queryParamMap.subscribe((q) => {
      const f = q.get("f");
      if (f === "terminados" || f === "hechos") this.kind = "hechos";
      if (f === "confirmados" || f === "por-hacer") this.kind = "por-hacer";
    });
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
  }

  /** Abiertos del mes desde hoy (incluye hoy), por fecha y hora. */
  get upcoming(): EncargadoJob[] {
    const today = todayKey();
    const inCurrentMonth =
      this.cursor.year === Number(today.slice(0, 4)) && this.cursor.month === Number(today.slice(5, 7));
    return sortByDateTime(
      this.jobs.filter(
        (j) => groupOf(j.status) === "confirmados" && (!inCurrentMonth || dateKeyOf(j) >= today),
      ),
    );
  }

  /** Hechos del mes (sin cancelados), lo más reciente arriba. */
  get done(): EncargadoJob[] {
    return sortByDateTime(
      this.jobs.filter((j) => groupOf(j.status) === "terminados" && j.status !== "cancelado"),
    ).reverse();
  }

  get visible(): EncargadoJob[] {
    return this.kind === "hechos" ? this.done : this.upcoming;
  }

  async ionViewWillEnter() {
    if (!this.myId) {
      const user = await this.supabase.getCurrentUser().catch(() => null);
      this.myId = user?.id ?? "";
    }
    await this.load();
  }

  async shift(delta: number) {
    this.cursor.shift(delta);
    await this.load();
  }

  async refresh(event: any) {
    await this.load();
    event?.target?.complete?.();
  }

  async afterSaved() {
    this.selected = null;
    this.kind = "hechos";
    await this.load();
  }

  async load() {
    const id = ++this.requestId;
    this.loading = true;
    this.error = "";
    try {
      const jobs = await this.supabase.getEncargadoJobs(this.cursor.year, this.cursor.month);
      if (id !== this.requestId) return;
      this.jobs = jobs;
    } catch (e: any) {
      if (id !== this.requestId) return;
      this.jobs = [];
      this.error = e?.message || "No se pudieron cargar los trabajos.";
    } finally {
      if (id === this.requestId) this.loading = false;
    }
  }
}
