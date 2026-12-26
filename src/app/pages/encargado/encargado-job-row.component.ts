import { Component, EventEmitter, Input, Output } from "@angular/core";
import { CommonModule } from "@angular/common";

import { EncargadoJob } from "../../services/supabase.service";
import {
  dateKeyOf,
  day,
  dayLabel,
  dropoffOf,
  eurShort,
  fmtTime,
  pickupOf,
  priceOf,
  telHref,
  todayKey,
  typeIcon,
  typeLabel,
  wazeUrl,
  weekdayShort,
} from "./encargado.shared";

// Tarjeta de trabajo del encargado.
//  - variant "hoy": rectángulo con marco naranja, direcciones
//    (recogida verde arriba, entrega naranja debajo) y los dos
//    botones mitad y mitad: Cómo llegar (Waze) y Llamar.
//  - variant "row": fila compacta para por hacer / hechos / calendario.
@Component({
  selector: "app-encargado-job-row",
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- HOY -->
    <article class="j-today" [class.is-visit]="job.job_type === 'visita'" *ngIf="variant === 'hoy'" (click)="open.emit(job)">
      <div class="j-today-main">
        <div class="j-today-date">
          <span>{{ weekdayShort(dateKey) }} · HOY</span>
          <strong>{{ dayNum }}</strong>
        </div>
        <div class="j-today-info">
          <div class="j-today-title">
            <ng-container *ngIf="time">{{ time }} · </ng-container>{{ typeLabel(job.job_type) }} · {{ job.client_name }}
          </div>
          <div class="j-pickup" *ngIf="pickup">○ {{ pickup }}</div>
          <div class="j-dropoff" *ngIf="dropoff">● {{ dropoff }}</div>
        </div>
        <strong class="j-price" *ngIf="price !== null">{{ eurShort(price) }}</strong>
      </div>
      <div class="j-actions">
        <button
          type="button"
          class="j-btn j-btn-route"
          [class.disabled]="!routeAddress"
          [disabled]="!routeAddress"
          (click)="$event.stopPropagation(); showRoutes = !showRoutes"
        >
          <span aria-hidden="true">△</span> Cómo llegar
        </button>
        <a
          class="j-btn j-btn-call"
          [class.disabled]="!tel"
          [href]="tel || null"
          (click)="$event.stopPropagation()"
        >
          <span aria-hidden="true">📞</span> Llamar
        </a>
      </div>
      <div class="j-routes" *ngIf="showRoutes" (click)="$event.stopPropagation()">
        <a class="j-route-opt pickup" *ngIf="pickup" [href]="wazeUrl(pickup)" target="_blank" rel="noopener">
          <strong>○ {{ job.job_type === 'mudanza' ? 'Ruta de recogida' : job.job_type === 'visita' ? 'Dirección de la visita' : 'Dirección del trabajo' }}</strong>
          <small>{{ pickup }}</small>
        </a>
        <a class="j-route-opt dropoff" *ngIf="dropoff" [href]="wazeUrl(dropoff)" target="_blank" rel="noopener">
          <strong>● Ruta de entrega</strong>
          <small>{{ dropoff }}</small>
        </a>
      </div>
    </article>

    <!-- FILA -->
    <button type="button" class="j-row" *ngIf="variant === 'row'" [class.is-today]="isToday" [class.is-visit]="job.job_type === 'visita'" (click)="open.emit(job)">
      <span class="j-row-date">
        <small [class.today]="isToday">{{ dayLabel(dateKey) }}<ng-container *ngIf="isToday"> · HOY</ng-container></small>
        <strong>{{ time || "—" }}</strong>
      </span>
      <span class="j-row-sep"></span>
      <span class="j-row-main">
        <strong>{{ job.client_name }}</strong>
        <small>{{ typeIcon(job.job_type) }} {{ typeLabel(job.job_type) }}<ng-container *ngIf="job.status === 'finalizado'"> · ✅</ng-container></small>
      </span>
      <strong class="j-price" [class.today]="isToday" *ngIf="price !== null">{{ eurShort(price) }}</strong>
    </button>
  `,
  styles: [
    `
      :host {
        display: block;
        --j-card: #141414;
        --j-border: #333333;
        --j-orange: #f97316;
        --j-muted: #a3a3a3;
        --j-soft: #d4d4d4;
      }
      .j-today {
        background: var(--j-card);
        border: 1.5px solid var(--j-orange);
        border-radius: 18px;
        padding: 15px;
        margin-bottom: 12px;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .j-today-main {
        display: flex;
        align-items: flex-start;
        gap: 13px;
      }
      .j-today-date {
        flex: none;
        width: 56px;
        text-align: center;
      }
      .j-today-date span {
        display: block;
        font-size: 11px;
        font-weight: 900;
        color: var(--j-orange);
        white-space: nowrap;
      }
      .j-today-date strong {
        display: block;
        font-size: 34px;
        font-weight: 900;
        line-height: 1.15;
      }
      .j-today-info {
        flex: 1;
        min-width: 0;
      }
      .j-today-title {
        font-size: 16px;
        font-weight: 900;
        overflow-wrap: anywhere;
      }
      .j-pickup {
        margin-top: 6px;
        font-size: 14px;
        font-weight: 700;
        color: #4ade80;
        overflow-wrap: anywhere;
      }
      .j-dropoff {
        margin-top: 3px;
        font-size: 14px;
        font-weight: 700;
        color: var(--j-orange);
        overflow-wrap: anywhere;
      }
      .j-price {
        flex: none;
        font-size: 17px;
        font-weight: 900;
        white-space: nowrap;
      }
      .j-today .j-price,
      .j-price.today {
        color: var(--j-orange);
        font-size: 18px;
      }
      .j-actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
        margin-top: 15px;
      }
      .j-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 13px 6px;
        border-radius: 13px;
        font-size: 13px;
        font-weight: 800;
        color: #fff;
        text-decoration: none;
        white-space: nowrap;
      }
      .j-btn-route {
        background: linear-gradient(120deg, #38bdf8, #2563eb);
        border: 0;
        color: #fff;
        cursor: pointer;
        font: inherit;
      }
      .j-btn-call {
        background: #15803d;
      }
      .j-btn.disabled {
        opacity: 0.4;
        pointer-events: none;
      }
      .j-routes {
        display: grid;
        gap: 8px;
        margin-top: 10px;
      }
      .j-route-opt {
        display: block;
        border-radius: 14px;
        padding: 12px 14px;
        text-decoration: none;
        color: #fff;
        background: #1c1c1c;
        border: 1.5px solid #333;
      }
      .j-route-opt.pickup { border-color: #22c55e; }
      .j-route-opt.dropoff { border-color: #f97316; }
      .j-route-opt strong { display: block; font-size: 15px; font-weight: 900; }
      .j-route-opt small { display: block; margin-top: 2px; font-size: 13px; color: #a3a3a3; }
      .j-row {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 13px;
        padding: 13px;
        margin-bottom: 9px;
        border-radius: 15px;
        border: 1px solid var(--j-border);
        background: var(--j-card);
        color: #fff;
        font: inherit;
        text-align: left;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .j-row.is-today {
        border: 1.5px solid var(--j-orange);
      }
      .j-today.is-visit,
      .j-row.is-visit {
        border: 1.5px solid #38bdf8;
      }
      .j-today.is-visit .j-today-date span,
      .j-row.is-visit .j-row-date small {
        color: #38bdf8;
      }
      .j-row-date {
        flex: none;
        min-width: 86px;
      }
      .j-row-date small {
        display: block;
        font-size: 11px;
        font-weight: 800;
        color: var(--j-muted);
        white-space: nowrap;
      }
      .j-row-date small.today {
        color: var(--j-orange);
        font-weight: 900;
      }
      .j-row-date strong {
        display: block;
        font-size: 24px;
        font-weight: 900;
        line-height: 1.15;
      }
      .j-row-sep {
        width: 1px;
        height: 42px;
        background: var(--j-border);
        flex: none;
      }
      .j-row-main {
        flex: 1;
        min-width: 0;
      }
      .j-row-main strong {
        display: block;
        font-size: 16px;
        font-weight: 900;
        overflow-wrap: anywhere;
      }
      .j-row-main small {
        display: block;
        font-size: 14px;
        color: var(--j-soft);
      }
    `,
  ],
})
export class EncargadoJobRowComponent {
  @Input({ required: true }) job!: EncargadoJob;
  @Input() variant: "hoy" | "row" = "row";
  @Output() open = new EventEmitter<EncargadoJob>();

  readonly eurShort = eurShort;
  readonly typeIcon = typeIcon;
  readonly typeLabel = typeLabel;
  readonly dayLabel = dayLabel;
  readonly weekdayShort = weekdayShort;
  readonly wazeUrl = wazeUrl;
  showRoutes = false;

  get dateKey(): string {
    return dateKeyOf(this.job);
  }

  get isToday(): boolean {
    return this.dateKey === todayKey();
  }

  get dayNum(): string {
    return String(Number(day(this.dateKey)) || "");
  }

  get time(): string {
    return fmtTime(this.job.start_time);
  }

  get pickup(): string | null {
    return pickupOf(this.job);
  }

  get dropoff(): string | null {
    return dropoffOf(this.job);
  }

  get routeAddress(): string | null {
    return this.pickup || this.dropoff;
  }

  get tel(): string {
    return telHref(this.job.client_phone);
  }

  get price(): number | null {
    return priceOf(this.job);
  }
}
