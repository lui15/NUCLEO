import { Component, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { IonContent, IonRefresher, IonRefresherContent } from "@ionic/angular/standalone";

import { EncargadoJob, SupabaseService } from "../../services/supabase.service";
import { EncargadoJobDetailComponent } from "./encargado-job-detail.component";
import { EncargadoJobRowComponent } from "./encargado-job-row.component";
import { ENCARGADO_STYLES } from "./encargado.styles";
import {
  MonthCursor,
  dateKeyOf,
  sortByDateTime,
  todayKey,
  weekdayLong,
} from "./encargado.shared";

interface CalendarCell {
  key: string; // YYYY-MM-DD, vacío = hueco
  dayNum: number;
  count: number;
  isToday: boolean;
}

// =====================================================================
// CALENDARIO DEL ENCARGADO (rediseño Jostin)
// Atrás, mes con flechas y deslizando, cuadritos amplios con los
// días de trabajo marcados y cuántos hay; hoy en naranja sólido.
// Al tocar un día, debajo van sus trabajos separados.
// =====================================================================
@Component({
  selector: "app-encargado-calendario",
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

      <div class="j-page" (touchstart)="onTouchStart($event)" (touchend)="onTouchEnd($event)">
        <div class="j-cal-head">
          <a class="j-back" routerLink="/employee/inicio" aria-label="Volver">←</a>
          <div class="j-cal-title">
            <strong>{{ cursor.name }} {{ cursor.year }}</strong>
            <small>Desliza para cambiar de mes</small>
          </div>
          <div class="j-cal-arrows">
            <button type="button" class="j-back" (click)="shift(-1)" aria-label="Mes anterior">‹</button>
            <button type="button" class="j-back" (click)="shift(1)" aria-label="Mes siguiente">›</button>
          </div>
        </div>

        <div class="j-error" *ngIf="error">{{ error }}</div>

        <div class="j-weekdays">
          <span *ngFor="let d of weekdays">{{ d }}</span>
        </div>

        <div class="j-grid" [class.j-dim]="loading">
          <ng-container *ngFor="let c of cells">
            <span class="j-cell blank" *ngIf="!c.key"></span>
            <button
              type="button"
              class="j-cell"
              *ngIf="c.key"
              [class.has-jobs]="c.count > 0 && !c.isToday"
              [class.today]="c.isToday"
              [class.selected]="c.key === selectedDay"
              (click)="selectedDay = c.key"
            >
              <strong>{{ c.dayNum }}</strong>
              <small *ngIf="c.isToday">HOY<ng-container *ngIf="c.count"> · {{ c.count }}</ng-container></small>
              <small *ngIf="!c.isToday && c.count">{{ c.count }} {{ c.count === 1 ? "trabajo" : "trabajos" }}</small>
            </button>
          </ng-container>
        </div>

        <div class="j-section-head">
          <h2>{{ selectedLabel }}</h2>
        </div>
        <div class="j-skeleton" *ngIf="loading"></div>
        <ng-container *ngIf="!loading">
          <app-encargado-job-row
            *ngFor="let j of selectedJobs"
            [job]="j"
            variant="row"
            (open)="selected = $event"
          ></app-encargado-job-row>
          <div class="j-empty" *ngIf="selectedJobs.length === 0 && !error">Sin trabajos este día.</div>
        </ng-container>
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
      .j-cal-head {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .j-cal-title {
        flex: 1;
        text-align: center;
        min-width: 0;
      }
      .j-cal-title strong {
        display: block;
        font-size: 22px;
        font-weight: 900;
      }
      .j-cal-title small {
        display: block;
        font-size: 12px;
        color: var(--j-muted);
        margin-top: 2px;
      }
      .j-cal-arrows {
        display: flex;
        gap: 8px;
        flex-shrink: 0;
      }
      .j-weekdays {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 7px;
        text-align: center;
        margin-top: 20px;
        font-size: 12px;
        font-weight: 800;
        color: var(--j-muted);
      }
      .j-grid {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 7px;
        margin-top: 9px;
      }
      .j-grid.j-dim {
        opacity: 0.55;
      }
      .j-cell {
        min-height: 58px;
        padding: 10px 2px;
        border-radius: 14px;
        border: 1px solid transparent;
        background: #171717;
        color: #fff;
        font: inherit;
        text-align: center;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .j-cell.blank {
        background: transparent;
        cursor: default;
      }
      .j-cell strong {
        display: block;
        font-size: 16px;
        font-weight: 700;
        line-height: 1.2;
      }
      .j-cell small {
        display: block;
        font-size: 10px;
        font-weight: 900;
        margin-top: 2px;
      }
      .j-cell.has-jobs {
        background: #262626;
        border: 1.5px solid var(--j-orange);
      }
      .j-cell.has-jobs strong {
        font-weight: 900;
      }
      .j-cell.has-jobs small {
        color: var(--j-orange);
      }
      .j-cell.today {
        background: var(--j-orange);
        color: #000;
      }
      .j-cell.today strong {
        font-weight: 900;
      }
      .j-cell.selected {
        box-shadow: 0 0 0 2px #fff inset;
      }
    `,
  ],
})
export class EncargadoCalendarioPage implements OnInit {
  readonly weekdays = ["L", "M", "X", "J", "V", "S", "D"];
  cursor = new MonthCursor();
  jobs: EncargadoJob[] = [];
  selectedDay = todayKey();
  selected: EncargadoJob | null = null;
  myId = "";
  loading = true;
  error = "";

  private requestId = 0;
  private touchX: number | null = null;

  constructor(
    private readonly supabase: SupabaseService,
    private readonly route: ActivatedRoute,
  ) {}

  ngOnInit() {
    const dia = this.route.snapshot.queryParamMap.get("dia");
    if (dia && /^\d{4}-\d{2}-\d{2}$/.test(dia)) {
      this.selectedDay = dia;
      this.cursor = new MonthCursor(Number(dia.slice(0, 4)), Number(dia.slice(5, 7)));
    }
  }

  get cells(): CalendarCell[] {
    const { year, month } = this.cursor;
    const first = new Date(year, month - 1, 1);
    const offset = (first.getDay() + 6) % 7; // lunes primero
    const daysInMonth = new Date(year, month, 0).getDate();
    const today = todayKey();
    const counts = new Map<string, number>();
    for (const j of this.jobs) {
      if (j.status === "cancelado") continue;
      const key = dateKeyOf(j);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const cells: CalendarCell[] = Array.from({ length: offset }, () => ({
      key: "",
      dayNum: 0,
      count: 0,
      isToday: false,
    }));
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ key, dayNum: d, count: counts.get(key) ?? 0, isToday: key === today });
    }
    return cells;
  }

  get selectedJobs(): EncargadoJob[] {
    return sortByDateTime(this.jobs.filter((j) => dateKeyOf(j) === this.selectedDay));
  }

  get selectedLabel(): string {
    const dayNum = Number(this.selectedDay.slice(8, 10));
    const base = `${weekdayLong(this.selectedDay)} ${dayNum}`;
    return this.selectedDay === todayKey() ? `${base} · Hoy` : base;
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
    // Al cambiar de mes se selecciona hoy si es el mes actual; si no, el día 1.
    const now = new Date();
    this.selectedDay =
      this.cursor.year === now.getFullYear() && this.cursor.month === now.getMonth() + 1
        ? todayKey()
        : `${this.cursor.year}-${String(this.cursor.month).padStart(2, "0")}-01`;
    await this.load();
  }

  onTouchStart(event: TouchEvent) {
    this.touchX = event.changedTouches[0]?.clientX ?? null;
  }

  onTouchEnd(event: TouchEvent) {
    if (this.touchX === null) return;
    const endX = event.changedTouches[0]?.clientX ?? this.touchX;
    const delta = endX - this.touchX;
    this.touchX = null;
    if (Math.abs(delta) < 60) return;
    void this.shift(delta < 0 ? 1 : -1);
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
