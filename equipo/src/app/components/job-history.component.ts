import { Component, Input, OnChanges } from "@angular/core";
import { CommonModule } from "@angular/common";
import { JobFlowService, StatusHistoryEntry, statusLabel, toFlowError } from "../services/job-flow.service";

// Historial auditable de estados de un trabajo: de qué a qué, quién,
// cuándo y con qué nota (motivo de cancelación, devolución o cierre).
@Component({
  selector: "app-job-history",
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="jh">
      <h4>Historial del trabajo</h4>
      <p class="jh-empty" *ngIf="loading">Cargando…</p>
      <p class="jh-empty" *ngIf="!loading && error">{{ error }}</p>
      <p class="jh-empty" *ngIf="!loading && !error && !rows.length">Sin cambios registrados.</p>
      <ol *ngIf="!loading && rows.length">
        <li *ngFor="let r of rows" [attr.data-s]="r.to_status">
          <span class="jh-dot"></span>
          <div>
            <strong>
              <ng-container *ngIf="r.from_status && label(r.from_status) !== label(r.to_status)">{{ label(r.from_status) }} → </ng-container>{{ label(r.to_status) }}
            </strong>
            <small>{{ r.changed_at | date: "dd/MM/yyyy HH:mm" }}<ng-container *ngIf="r.changed_by_name"> · {{ r.changed_by_name }}</ng-container></small>
            <p *ngIf="r.note">{{ r.note }}</p>
          </div>
        </li>
      </ol>
    </section>
  `,
  styles: [
    `
      .jh { margin-top: 16px; padding: 14px 16px; border-radius: 16px; background: var(--t-surface); border: 1px solid var(--t-border); }
      h4 { margin: 0 0 10px; font-size: 13px; font-weight: 800; letter-spacing: 0.3px; text-transform: uppercase; color: var(--t-muted); }
      .jh-empty { margin: 0; font-size: 14px; color: var(--t-muted); }
      ol { list-style: none; margin: 0; padding: 0; }
      li { position: relative; display: grid; grid-template-columns: 18px 1fr; gap: 10px; padding-bottom: 12px; }
      li:not(:last-child)::after { content: ""; position: absolute; left: 5px; top: 16px; bottom: 0; width: 2px; background: var(--t-border); }
      .jh-dot { width: 12px; height: 12px; margin-top: 4px; border-radius: 50%; background: var(--t-primary); }
      li[data-s="cancelado"] .jh-dot { background: var(--ion-color-danger, #e5484d); }
      li[data-s="finalizado"] .jh-dot { background: var(--ion-color-success, #2fb171); }
      li[data-s="pendiente_revision"] .jh-dot { background: var(--ion-color-warning, #f5a524); }
      strong { display: block; font-size: 15px; color: var(--t-text); }
      small { display: block; font-size: 12px; color: var(--t-muted); font-variant-numeric: tabular-nums; }
      p { margin: 4px 0 0; font-size: 14px; color: var(--t-text); }
    `,
  ],
})
export class JobHistoryComponent implements OnChanges {
  @Input() jobId: string | null = null;
  /** Cambia este valor para recargar (p. ej. tras cancelar). */
  @Input() version = 0;

  rows: StatusHistoryEntry[] = [];
  loading = false;
  error = "";

  constructor(private readonly flow: JobFlowService) {}

  label(s: string) {
    return statusLabel(s);
  }

  async ngOnChanges() {
    if (!this.jobId) return;
    this.loading = true;
    this.error = "";
    try {
      this.rows = await this.flow.history(this.jobId);
    } catch (err) {
      this.rows = [];
      this.error = toFlowError(err).message;
    } finally {
      this.loading = false;
    }
  }
}
