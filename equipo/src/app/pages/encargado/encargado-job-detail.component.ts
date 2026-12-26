import { Component, EventEmitter, Input, Output } from "@angular/core";
import { CommonModule } from "@angular/common";
import { IonContent, IonModal } from "@ionic/angular/standalone";

import { JobCloseFormComponent } from "../../components/job-close-form.component";
import { JobHistoryComponent } from "../../components/job-history.component";
import { JobPhotosComponent } from "../../components/job-photos.component";
import { availableActions } from "../../services/job-flow.service";
import { EncargadoJob } from "../../services/supabase.service";
import {
  dateKeyOf,
  day,
  dropoffOf,
  eur,
  eurShort,
  fmtDate,
  fmtTime,
  monthShort,
  num,
  pickupOf,
  priceOf,
  telHref,
  todayKey,
  typeLabel,
  wazeUrl,
  weekdayLong,
} from "./encargado.shared";

// Ficha del trabajo del encargado (pantalla 3 del rediseño):
// botones grandes en degradado encima de las fotos reales del
// cliente, direcciones y una sola caja "Qué se lleva y detalles".
// Conserva el cierre/historial que ya tenía la ficha anterior.
@Component({
  selector: "app-encargado-job-detail",
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonModal,
    JobCloseFormComponent,
    JobHistoryComponent,
    JobPhotosComponent,
  ],
  template: `
    <ion-modal [isOpen]="!!job" (didDismiss)="close()">
      <ng-template>
        <ion-content class="j-detail-content">
          <div class="j-detail" *ngIf="job">
            <div class="j-detail-head">
              <button type="button" class="j-back" (click)="close()" aria-label="Volver">←</button>
              <div class="j-detail-titles">
                <strong>{{ typeLabel(job.job_type) }} · {{ job.client_name }}</strong>
                <small>
                  {{ weekdayLong(dateKey) }} {{ dayNum }} {{ monthShort(dateKey) }}
                  <ng-container *ngIf="time"> · {{ time }}</ng-container>
                  <ng-container *ngIf="isToday"> · Hoy</ng-container>
                </small>
              </div>
              <strong class="j-detail-price" *ngIf="price !== null">{{ eurShort(price) }}</strong>
            </div>
            <div class="j-closed-stamp" *ngIf="job.status === 'finalizado'">✅ CERRADO</div>

            <ng-container *ngIf="!closing">
              <!-- Botones grandes encima de las fotos, mitad y mitad -->
              <div class="j-big-actions">
                <button
                  type="button"
                  class="j-big j-big-route"
                  [class.disabled]="!routeAddress"
                  [disabled]="!routeAddress"
                  (click)="showRoutes = !showRoutes"
                >
                  <span aria-hidden="true">△</span> Cómo llegar
                </button>
                <a class="j-big j-big-call" [class.disabled]="!tel" [href]="tel || null">
                  <span aria-hidden="true">📞</span> Llamar cliente
                </a>
              </div>
              <div class="j-routes" *ngIf="showRoutes">
                <a class="j-route-opt pickup" *ngIf="pickup" [href]="wazeUrl(pickup)" target="_blank" rel="noopener">
                  <strong>○ {{ job.job_type === 'mudanza' ? 'Ruta de recogida' : job.job_type === 'visita' ? 'Dirección de la visita' : 'Dirección del trabajo' }}</strong>
                  <small>{{ pickup }}</small>
                </a>
                <a class="j-route-opt dropoff" *ngIf="dropoff" [href]="wazeUrl(dropoff)" target="_blank" rel="noopener">
                  <strong>● Ruta de entrega</strong>
                  <small>{{ dropoff }}</small>
                </a>
              </div>
              <p class="j-big-hint">Cómo llegar abre Waze · Llamar llama directo</p>
              <button type="button" class="j-copy-link" (click)="copyLink()">
                <span aria-hidden="true">🔗</span> {{ copied ? "¡Enlace copiado!" : "Copiar enlace" }}
              </button>

              <!-- Fotos reales del cliente -->
              <div class="j-photos" *ngIf="job.is_mine">
                <app-job-photos [jobId]="job.id" [canUpload]="false"></app-job-photos>
              </div>

              <!-- Direcciones -->
              <div class="j-box" *ngIf="pickup || dropoff">
                <div class="j-addr pickup" *ngIf="pickup">○ {{ job.job_type === 'visita' ? "Dirección de la visita" : "Recogida" }} · {{ pickup }}</div>
                <div class="j-addr dropoff" *ngIf="dropoff">● Entrega · {{ dropoff }}</div>
              </div>

              <!-- Qué se lleva y detalles: una sola caja -->
              <div class="j-box" *ngIf="job.details">
                <strong class="j-box-title">{{ job.job_type === 'visita' ? "👁️ Qué hay que ver" : "📦 Qué se lleva y detalles" }}</strong>
                <p class="j-details">{{ job.details }}</p>
              </div>

              <!-- Datos que ya enseñaba la ficha anterior -->
              <div class="j-box j-meta" *ngIf="hasMeta">
                <div *ngIf="job.encargado_name"><span>Encargado</span><strong>{{ job.encargado_name }}</strong></div>
                <div *ngIf="job.duration_value">
                  <span>Duración</span>
                  <strong>
                    {{ num(job.duration_value) }} {{ job.duration_unit === "dias" ? "días" : "horas" }}
                    <ng-container *ngIf="job.my_hours"> · tú: {{ num(job.my_hours) }}</ng-container>
                  </strong>
                </div>
                <div *ngIf="job.price_amount != null && job.price_type && job.price_type !== 'fijo'">
                  <span>Precio</span>
                  <strong>{{ eur(job.price_amount) }} {{ job.price_type === "hora" ? "por hora" : "por día" }}</strong>
                </div>
                <div *ngIf="job.closed_price != null && job.price_amount != null && job.closed_price !== job.price_amount">
                  <span>Cobrado</span><strong>{{ eur(job.closed_price) }}</strong>
                </div>
                <div *ngIf="job.completion_date">
                  <span>Terminado</span>
                  <strong>{{ fmtDate(job.completion_date) }} {{ fmtTime(job.completion_time) }}</strong>
                </div>
              </div>

              <div class="j-banner warn" *ngIf="job.status === 'pendiente_revision'">
                <strong>En revisión.</strong> La secretaría está comprobando las horas. No se puede modificar hasta que lo apruebe o te lo devuelva.
              </div>
              <div class="j-banner danger" *ngIf="job.return_reason && job.status !== 'pendiente_revision' && job.status !== 'finalizado'">
                <strong>Devuelto para corregir:</strong> {{ job.return_reason }}
              </div>
              <div class="j-banner danger" *ngIf="job.status === 'cancelado'">
                <strong>Trabajo cancelado:</strong> {{ job.cancel_reason || "sin motivo" }}
              </div>

              <button type="button" class="j-close-btn" *ngIf="canClose" (click)="closing = true">
                {{ job.return_reason ? "Corregir y reenviar" : job.job_type === 'visita' ? "Visita hecha" : "Trabajo terminado" }}
              </button>
              <p class="j-hint" *ngIf="blockedByOther">
                Este trabajo lo lleva {{ job.encargado_name }}. Solo él puede terminarlo.
              </p>

              <div class="j-history" *ngIf="job.is_mine">
                <app-job-history [jobId]="job.id"></app-job-history>
              </div>
            </ng-container>

            <div *ngIf="closing">
              <h3 class="j-closing-title">{{ job.job_type === 'visita' ? "Visita hecha" : "Trabajo terminado" }}</h3>
              <app-job-close-form [job]="job" (saved)="afterClose()" (cancel)="closing = false"></app-job-close-form>
            </div>
          </div>
        </ion-content>
      </ng-template>
    </ion-modal>
  `,
  styles: [
    `
      ion-modal {
        --background: #0a0a0a;
        --border-radius: 24px;
      }
      .j-detail-content {
        --background: #0a0a0a;
        --color: #fff;
      }
      .j-detail {
        max-width: 560px;
        margin: 0 auto;
        padding: calc(16px + var(--t-safe-top, 0px)) 18px calc(28px + var(--t-safe-bottom, 0px));
        color: #fff;
        font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
      }
      .j-detail-head {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .j-back {
        width: 42px;
        height: 42px;
        border-radius: 999px;
        border: 0;
        background: #171717;
        color: #fff;
        font-size: 20px;
        font-weight: 900;
        display: grid;
        place-items: center;
        flex-shrink: 0;
        cursor: pointer;
      }
      .j-detail-titles {
        flex: 1;
        min-width: 0;
      }
      .j-detail-titles strong {
        display: block;
        font-size: 20px;
        font-weight: 900;
        overflow-wrap: anywhere;
      }
      .j-detail-titles small {
        display: block;
        font-size: 13px;
        color: #a3a3a3;
        text-transform: capitalize;
      }
      .j-detail-price {
        flex: none;
        font-size: 20px;
        font-weight: 900;
        color: #f97316;
        white-space: nowrap;
      }
      .j-closed-stamp {
        display: inline-block;
        margin-top: 14px;
        border: 3px solid #ef4444;
        color: #ef4444;
        border-radius: 10px;
        padding: 6px 16px;
        font-size: 20px;
        font-weight: 900;
        letter-spacing: 0.08em;
        transform: rotate(-4deg);
      }
      .j-big-actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
        margin-top: 18px;
      }
      .j-big {
        position: relative;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 16px 6px;
        border-radius: 15px;
        font-size: 14px;
        font-weight: 900;
        color: #fff;
        text-decoration: none;
        white-space: nowrap;
        border: 0;
        cursor: pointer;
        font-family: inherit;
      }
      .j-big::after {
        content: "";
        position: absolute;
        left: 38%;
        top: 0;
        width: 36px;
        height: 100%;
        background: rgba(255, 255, 255, 0.16);
        transform: skewX(-18deg);
      }
      .j-big-route {
        background: linear-gradient(120deg, #38bdf8, #2563eb);
        box-shadow: 0 10px 22px rgba(37, 99, 235, 0.4);
      }
      .j-big-call {
        background: linear-gradient(120deg, #4ade80, #16a34a);
        box-shadow: 0 10px 22px rgba(22, 163, 74, 0.4);
      }
      .j-big.disabled {
        opacity: 0.4;
        pointer-events: none;
      }
      .j-big-hint {
        margin: 8px 2px 0;
        font-size: 13px;
        color: #a3a3a3;
      }
      .j-routes {
        display: grid;
        gap: 8px;
        margin-top: 10px;
      }
      .j-route-opt {
        display: block;
        border-radius: 14px;
        padding: 14px;
        text-decoration: none;
        color: #fff;
        background: #171717;
        border: 1.5px solid #333;
      }
      .j-route-opt.pickup { border-color: #22c55e; }
      .j-route-opt.dropoff { border-color: #f97316; }
      .j-route-opt strong { display: block; font-size: 16px; font-weight: 900; }
      .j-route-opt small { display: block; margin-top: 2px; font-size: 13px; color: #a3a3a3; }
      .j-copy-link {
        width: 100%;
        margin-top: 12px;
        padding: 13px;
        border: 1px solid #333;
        border-radius: 13px;
        background: #171717;
        color: #f97316;
        font: inherit;
        font-size: 13px;
        font-weight: 800;
        cursor: pointer;
      }
      .j-photos {
        margin-top: 16px;
      }
      /* Fotos reales en oscuro (componente compartido, solo aquí) */
      .j-photos ::ng-deep .jp-title {
        color: #fff;
      }
      .j-photos ::ng-deep .jp-empty {
        color: #a3a3a3;
      }
      .j-photos ::ng-deep .jp-item {
        background: #262626;
        border-color: #333;
        border-radius: 14px;
      }
      .j-box {
        margin-top: 14px;
        padding: 15px;
        border-radius: 16px;
        border: 1px solid #333;
        background: #141414;
      }
      .j-addr {
        font-size: 15px;
        font-weight: 800;
        overflow-wrap: anywhere;
      }
      .j-addr.pickup {
        color: #4ade80;
      }
      .j-addr.dropoff {
        color: #f97316;
      }
      .j-addr + .j-addr {
        margin-top: 10px;
      }
      .j-box-title {
        font-size: 15px;
        font-weight: 900;
      }
      .j-details {
        margin: 10px 0 0;
        white-space: pre-wrap;
        line-height: 1.55;
        font-size: 15px;
        color: #e5e5e5;
      }
      .j-meta div {
        display: flex;
        justify-content: space-between;
        gap: 14px;
        padding: 7px 0;
        font-size: 14px;
      }
      .j-meta div + div {
        border-top: 1px solid #262626;
      }
      .j-meta span {
        color: #a3a3a3;
        font-weight: 600;
      }
      .j-meta strong {
        text-align: right;
        overflow-wrap: anywhere;
      }
      .j-banner {
        margin-top: 14px;
        padding: 13px 15px;
        border-radius: 15px;
        font-size: 14px;
        line-height: 1.45;
      }
      .j-banner.warn {
        background: rgba(245, 158, 11, 0.14);
        border: 1px solid rgba(245, 158, 11, 0.45);
        color: #fcd34d;
      }
      .j-banner.danger {
        background: rgba(239, 68, 68, 0.14);
        border: 1px solid rgba(239, 68, 68, 0.45);
        color: #fca5a5;
      }
      .j-close-btn {
        width: 100%;
        margin-top: 16px;
        padding: 16px;
        border: 0;
        border-radius: 15px;
        background: #f97316;
        color: #000;
        font: inherit;
        font-size: 15px;
        font-weight: 900;
        cursor: pointer;
      }
      .j-hint {
        margin: 12px 2px 0;
        font-size: 13px;
        color: #a3a3a3;
      }
      .j-history {
        margin-top: 18px;
      }
      .j-closing-title {
        margin: 18px 0 12px;
        font-size: 19px;
        font-weight: 900;
      }
    `,
  ],
})
export class EncargadoJobDetailComponent {
  @Input() job: EncargadoJob | null = null;
  @Input() myId = "";
  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<void>();

  closing = false;
  copied = false;
  private copiedTimer: ReturnType<typeof setTimeout> | null = null;

  readonly eur = eur;
  readonly eurShort = eurShort;
  readonly fmtDate = fmtDate;
  readonly fmtTime = fmtTime;
  readonly monthShort = monthShort;
  readonly num = num;
  readonly typeLabel = typeLabel;
  readonly wazeUrl = wazeUrl;
  showRoutes = false;
  readonly weekdayLong = weekdayLong;

  get dateKey(): string {
    return this.job ? dateKeyOf(this.job) : "";
  }

  get isToday(): boolean {
    return this.dateKey === todayKey();
  }

  get dayNum(): string {
    return String(Number(day(this.dateKey)) || "");
  }

  get time(): string {
    return this.job ? fmtTime(this.job.start_time) : "";
  }

  get pickup(): string | null {
    return this.job ? pickupOf(this.job) : null;
  }

  get dropoff(): string | null {
    return this.job ? dropoffOf(this.job) : null;
  }

  get routeAddress(): string | null {
    return this.pickup || this.dropoff;
  }

  get tel(): string {
    return this.job ? telHref(this.job.client_phone) : "";
  }

  get price(): number | null {
    return this.job ? priceOf(this.job) : null;
  }

  get hasMeta(): boolean {
    const j = this.job;
    if (!j) return false;
    return !!(
      j.encargado_name ||
      j.duration_value ||
      (j.price_amount != null && j.price_type && j.price_type !== "fijo") ||
      (j.closed_price != null && j.price_amount != null && j.closed_price !== j.price_amount) ||
      j.completion_date
    );
  }

  get canClose(): boolean {
    if (!this.job) return false;
    return availableActions(this.job, this.myId ? { id: this.myId, role: "encargado" } : null).includes("cerrar");
  }

  get blockedByOther(): boolean {
    const j = this.job;
    return !!(
      j &&
      (j.status === "confirmado" || j.status === "en_curso") &&
      j.encargado_id &&
      this.myId &&
      j.encargado_id !== this.myId
    );
  }

  /** Link directo a esta ficha, el que se manda en los avisos. */
  get directLink(): string {
    return this.job ? `https://tramo-app.netlify.app/employee/trabajo/${this.job.id}` : "";
  }

  async copyLink() {
    const link = this.directLink;
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // Safari antiguo / sin permiso de portapapeles: copia clásica.
      const ta = document.createElement("textarea");
      ta.value = link;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {
        /* si tampoco se puede, no se marca como copiado */
        document.body.removeChild(ta);
        return;
      }
      document.body.removeChild(ta);
    }
    this.copied = true;
    if (this.copiedTimer) clearTimeout(this.copiedTimer);
    this.copiedTimer = setTimeout(() => (this.copied = false), 2000);
  }

  close() {
    this.closing = false;
    this.copied = false;
    this.closed.emit();
  }

  afterClose() {
    this.closing = false;
    this.saved.emit();
  }
}
