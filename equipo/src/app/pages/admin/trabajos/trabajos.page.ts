import { Component, OnInit, ViewChild } from "@angular/core";
import { Router } from "@angular/router";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";

import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonIcon,
  IonItem,
  IonLabel,
  IonSelect,
  IonSelectOption,
  IonInput,
  IonDatetime,
  IonModal,
  IonPopover,
  IonItemSliding,
  IonItemOptions,
  IonItemOption,
  IonButton,
  IonButtons,
  AlertController,
  ActionSheetController,
} from "@ionic/angular/standalone";

import { addIcons } from "ionicons";

import {
  addOutline,
  trashOutline,
  cubeOutline,
  hammerOutline,
  constructOutline,
  chevronForwardOutline,
  chevronBackOutline,
  documentTextOutline,
  calendarOutline,
  timeOutline,
  hourglassOutline,
  alertCircleOutline,
  checkmarkDoneOutline,
  closeCircleOutline,
  refreshOutline,
  cameraOutline as tramoCameraOutline,
  closeOutline as tramoCloseOutline,
} from "ionicons/icons";

import { SupabaseService, Profile } from "../../../services/supabase.service";


import { PageHeaderComponent } from "../../../components/page-header.component";
import { TabbarComponent } from "../../../components/tabbar.component";
import { JobCloseFormComponent } from "../../../components/job-close-form.component";
import { JobPhotosComponent } from "../../../components/job-photos.component";
import { JobReviewComponent } from "../../../components/job-review.component";
import { ContractJobsComponent } from "../../../components/contract-jobs.component";
import { JobHistoryComponent } from "../../../components/job-history.component";
import {
  FlowActor,
  JobAction,
  JobFlowService,
  availableActions,
  isOpen,
  statusLabel as flowStatusLabel,
  toFlowError,
} from "../../../services/job-flow.service";

@Component({
  selector: "app-admin-trabajos",
  standalone: true,
  imports: [
    PageHeaderComponent,
    JobCloseFormComponent,
    JobPhotosComponent,
    JobReviewComponent,
    JobHistoryComponent,
    ContractJobsComponent,
    TabbarComponent,
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonIcon,
    IonItem,
    IonLabel,
    IonSelect,
    IonSelectOption,
    IonInput,
    IonDatetime,
    IonModal,
    IonPopover,
    IonItemSliding,
    IonItemOptions,
    IonItemOption,
    IonButton,
    IonButtons,
  ],
  template: `
    <!-- =========================
         HEADER
    ========================== -->
    <app-page-header title="Trabajos" subtitle="Gestión"></app-page-header>

    <!-- =========================
         CONTENIDO PRINCIPAL
    ========================== -->
    <ion-content>
      <div class="t-page tj" *ngIf="!loading; else loadingState">
        <!-- MIS TRABAJOS / COMO CONTRATISTA (solo administrador) -->
        <nav class="t-seg tj-view" *ngIf="isAdmin">
          <button type="button" [class.on]="view === 'mine'" (click)="view = 'mine'">Mis trabajos</button>
          <button type="button" [class.on]="view === 'contract'" (click)="view = 'contract'">Como contratista</button>
        </nav>

        <!-- MES -->
        <nav class="t-month tj-month">
          <button type="button" class="t-month-arrow" (click)="shiftMonth(-1)" aria-label="Mes anterior">
            <ion-icon name="chevron-back-outline"></ion-icon>
          </button>
          <div class="t-month-current">
            <strong>{{ monthNames[selectedMonth] }}</strong>
            <span>{{ selectedYear }}</span>
          </div>
          <button type="button" class="t-month-arrow" (click)="shiftMonth(1)" aria-label="Mes siguiente">
            <ion-icon name="chevron-forward-outline"></ion-icon>
          </button>
        </nav>

        <app-contract-jobs
          *ngIf="view === 'contract'"
          [year]="selectedYear"
          [month]="selectedMonth"
        ></app-contract-jobs>

        <ng-container *ngIf="view === 'mine'">
          <!-- RESUMEN DEL MES -->
          <section class="tj-stats">
            <div class="t-kpi k-blue">
              <span class="t-kpi-label">Trabajos</span>
              <span class="t-kpi-value">{{ monthJobs.length }}</span>
            </div>
            <div class="t-kpi k-green">
              <span class="t-kpi-label">Finalizados</span>
              <span class="t-kpi-value">{{ monthFinished }}</span>
            </div>
            <div class="t-kpi tj-income">
              <span class="t-kpi-label">Facturado</span>
              <span class="t-kpi-value">{{ monthIncome | number: "1.0-0" }} €</span>
            </div>
          </section>

          <button type="button" class="jf-alert tj-alert" *ngIf="reviewCount && !reviewOnly" (click)="reviewOnly = true; listTab = 'revision'">
            <ion-icon name="hourglass-outline"></ion-icon>
            <span>
              <strong>{{ reviewCount }} {{ reviewCount === 1 ? "trabajo espera" : "trabajos esperan" }} tu revisión</strong>
              Revisa las horas y aprueba para que cobren.
            </span>
            <ion-icon name="chevron-forward-outline"></ion-icon>
          </button>

          <!-- PESTAÑAS -->
          <nav class="t-seg tj-tabs">
            <button type="button" [class.on]="listTab === 'confirmados'" (click)="listTab = 'confirmados'">
              Confirmados <span class="t-seg-count">{{ monthOpenCount }}</span>
            </button>
            <button type="button" [class.on]="listTab === 'revision'" (click)="listTab = 'revision'">
              Revisión <span class="t-seg-count">{{ reviewCount }}</span>
            </button>
            <button type="button" [class.on]="listTab === 'terminados'" (click)="listTab = 'terminados'">
              Terminados <span class="t-seg-count">{{ monthFinished }}</span>
            </button>
            <button type="button" [class.on]="listTab === 'cancelados'" (click)="listTab = 'cancelados'">
              Cancelados <span class="t-seg-count">{{ monthCancelled }}</span>
            </button>
          </nav>

          <!-- LISTA -->
          <section class="t-list tj-list" *ngIf="visibleJobs.length; else emptyState">
            <ion-item-sliding *ngFor="let job of visibleJobs">
              <button type="button" class="t-row tj-row" (click)="openDetail(job)">
                <div class="t-date" [ngClass]="job.status === 'cancelado' ? 'tj-date-off' : ''">
                  <strong>{{ dayNum(job.job_date) }}</strong>
                  <span>{{ monthShort(job.job_date) }}</span>
                </div>
                <div class="t-row-main">
                  <strong>{{ job.job_type | titlecase }} · {{ job.client_name }}</strong>
                  <span>
                    {{ weekday(job.job_date) }}{{ job.start_time ? " · " + (job.start_time | slice: 0 : 5) : "" }}
                    · {{ place(job) }}
                  </span>
                </div>
                <div class="tj-end">
                  <span class="t-badge" [ngClass]="statusTone(job.status)">{{ statusLabel(job.status) }}</span>
                  <span class="tj-price" *ngIf="job.total_cost != null || job.price_amount != null">
                    {{ (job.total_cost ?? job.price_amount) | number: "1.0-0" }} €
                  </span>
                </div>
              </button>

              <ion-item-options side="end">
                <ion-item-option color="danger" (click)="remove(job)">
                  <ion-icon name="trash-outline"></ion-icon>
                </ion-item-option>
              </ion-item-options>
            </ion-item-sliding>
          </section>

          <ng-template #emptyState>
            <section class="t-list">
              <div class="t-empty">
                <ion-icon name="document-text-outline"></ion-icon>
                <ng-container *ngIf="listTab !== 'revision'">
                  No hay trabajos aquí en {{ monthNames[selectedMonth] }}.
                </ng-container>
                <ng-container *ngIf="listTab === 'revision'">
                  Todo revisado. Cuando un encargado termine un trabajo aparecerá aquí.
                </ng-container>
              </div>
            </section>
          </ng-template>
        </ng-container>
      </div>

      <ng-template #loadingState>
        <div class="t-page">
          <div class="t-skeleton" style="height: 56px; margin-bottom: 12px"></div>
          <div class="t-skeleton" style="height: 110px; margin-bottom: 12px"></div>
          <div class="t-skeleton" style="height: 260px"></div>
        </div>
      </ng-template>
    </ion-content>

    <button type="button" class="t-fab" *ngIf="!loading && !showCreateModal && !showDetailModal" (click)="openCreate()" aria-label="Crear trabajo">
      <ion-icon name="add-outline"></ion-icon>
      <span>Trabajo</span>
    </button>

    <!-- ==================================================
         MODAL CREAR TRABAJO
    =================================================== -->
    <ion-modal
      [isOpen]="showCreateModal"
      (didDismiss)="showCreateModal = false"
    >
      <ng-template>
        <ion-header class="trab-header">
          <ion-toolbar>
            <ion-title> Nuevo trabajo </ion-title>
          </ion-toolbar>
        </ion-header>

        <ion-content class="trab-content">
          <div class="form-wrap">
            <div class="form-card">
              <!-- TIPO -->
              <div class="tipo-label">Tipo de trabajo</div>
              <div class="tipo-chips" role="radiogroup" aria-label="Tipo de trabajo">
                <button
                  type="button"
                  *ngFor="let t of tiposTrabajo"
                  class="tipo-chip"
                  role="radio"
                  [class.on]="newJob.job_type === t.k"
                  [attr.aria-checked]="newJob.job_type === t.k"
                  (click)="newJob.job_type = t.k"
                >{{ t.l }}</button>
              </div>

              <!-- CLIENTE -->
              <ion-item class="form-item" fill="outline" shape="round">
                <ion-input
                  label="Nombre del cliente"
                  labelPlacement="stacked"
                  [(ngModel)]="newJob.client_name"
                ></ion-input>
              </ion-item>

              <!-- TELÉFONO -->
              <ion-item class="form-item" fill="outline" shape="round">
                <ion-input
                  label="Teléfono del cliente"
                  labelPlacement="stacked"
                  [(ngModel)]="newJob.client_phone"
                ></ion-input>
              </ion-item>

              <!-- CARGA -->
              <ion-item
                class="form-item"
                fill="outline"
                shape="round"
                *ngIf="newJob.job_type === 'mudanza'"
              >
                <ion-input
                  label="Punto de carga"
                  labelPlacement="stacked"
                  [(ngModel)]="newJob.pickup_point"
                ></ion-input>
              </ion-item>

              <!-- DESCARGA -->
              <ion-item
                class="form-item"
                fill="outline"
                shape="round"
                *ngIf="newJob.job_type === 'mudanza'"
              >
                <ion-input
                  label="Punto de descarga"
                  labelPlacement="stacked"
                  [(ngModel)]="newJob.dropoff_point"
                ></ion-input>
              </ion-item>

              <!-- PUNTO DE TRABAJO -->
              <ion-item
                class="form-item"
                fill="outline"
                shape="round"
                *ngIf="
                  newJob.job_type === 'reforma' || newJob.job_type === 'montaje'
                "
              >
                <ion-input
                  label="Punto de trabajo"
                  labelPlacement="stacked"
                  [(ngModel)]="newJob.work_point"
                ></ion-input>
              </ion-item>

              <!-- DETALLES -->
              <label class="jf-input details-input">
                <span>Detalles del trabajo</span>
                <textarea
                  [(ngModel)]="newJob.details"
                  maxlength="2000"
                  [placeholder]="detailsPlaceholder(newJob.job_type)"
                ></textarea>
              </label>

              <!-- FECHA -->
              <div class="date-field" id="create-date-trigger">
                <div class="date-field-icon">
                  <ion-icon name="calendar-outline"></ion-icon>
                </div>

                <div class="date-field-text">
                  <span class="date-field-label"> Fecha </span>

                  <span
                    class="date-field-value"
                    [class.placeholder]="!newJob.job_date"
                  >
                    {{
                      newJob.job_date
                        ? formatDate(newJob.job_date)
                        : "Seleccionar fecha"
                    }}
                  </span>
                </div>
              </div>

              <ion-popover trigger="create-date-trigger" show-backdrop="true">
                <ng-template>
                  <ion-datetime
                    presentation="date"
                    [(ngModel)]="newJob.job_date"
                  ></ion-datetime>
                </ng-template>
              </ion-popover>

              <!-- HORA -->
              <div class="date-field" id="create-time-trigger">
                <div class="date-field-icon">
                  <ion-icon name="time-outline"></ion-icon>
                </div>

                <div class="date-field-text">
                  <span class="date-field-label"> Hora de inicio </span>

                  <span
                    class="date-field-value"
                    [class.placeholder]="!newJob.start_time"
                  >
                    {{
                      newJob.start_time
                        ? formatTime(newJob.start_time)
                        : "Seleccionar hora"
                    }}
                  </span>
                </div>
              </div>

              <ion-popover trigger="create-time-trigger" show-backdrop="true">
                <ng-template>
                  <ion-datetime
                    presentation="time"
                    [(ngModel)]="newJob.start_time"
                  ></ion-datetime>
                </ng-template>
              </ion-popover>
            </div>

            <!-- PRECIO -->
            <div class="form-card">
              <div class="price-label">Precio del trabajo</div>
              <div class="jf-seg price-seg">
                <button type="button" [class.on]="newJob.price_type === 'fijo'" (click)="newJob.price_type = 'fijo'">Fijo</button>
                <button type="button" [class.on]="newJob.price_type === 'hora'" (click)="newJob.price_type = 'hora'">Por hora</button>
                <button type="button" [class.on]="newJob.price_type === 'dia'" (click)="newJob.price_type = 'dia'">Por día</button>
              </div>
              <div class="jf-money">
                <input type="number" inputmode="decimal" min="0" step="0.01" [(ngModel)]="newJob.price_amount" placeholder="0,00" />
                <span>{{ priceSuffix(newJob.price_type) }}</span>
              </div>
            </div>

            <!-- FOTOS (qué hay que transportar / montar) -->
            <div class="form-card">
              <div class="price-label">Fotos del trabajo</div>
              <p class="price-help" style="margin: 0 4px 10px">
                Sube fotos de lo que hay que transportar o montar. El encargado las verá en su ficha.
              </p>
              <div class="new-photos">
                <div class="new-photo" *ngFor="let p of newPhotos; let i = index">
                  <img [src]="p.preview" alt="Foto" />
                  <button type="button" (click)="removeNewPhoto(i)" aria-label="Quitar foto">
                    <ion-icon name="close-outline"></ion-icon>
                  </button>
                </div>
                <label class="new-photo add">
                  <input type="file" accept="image/*" multiple hidden (change)="addNewPhotos($event)" />
                  <ion-icon name="camera-outline"></ion-icon>
                  <span>Añadir</span>
                </label>
              </div>
            </div>

            <!-- ENCARGADO (obligatorio) -->
            <div class="form-card">
              <ion-item class="form-item" fill="outline" shape="round">
                <ion-select label="Encargado del trabajo *" labelPlacement="stacked" [(ngModel)]="newJob.encargado_id"
                            placeholder="Elige un encargado" interface="action-sheet">
                  <ion-select-option *ngFor="let e of encargados" [value]="e.id">{{ e.full_name }}</ion-select-option>
                </ion-select>
              </ion-item>
              <p class="price-help" *ngIf="!encargados.length">No hay encargados activos. Crea uno en Equipo.</p>
              <p class="price-help" *ngIf="encargados.length">Solo este encargado verá el trabajo. Los ayudantes no lo ven.</p>
            </div>

            <!-- BOTONES -->
            <div class="modal-actions">
              <ion-button
                expand="block"
                class="primary-btn"
                (click)="createJob()"
              >
                Crear trabajo
              </ion-button>

              <ion-button
                expand="block"
                fill="clear"
                class="cancel-btn"
                (click)="showCreateModal = false"
              >
                Cancelar
              </ion-button>
            </div>
          </div>
        </ion-content>
      </ng-template>
    </ion-modal>

    <!-- ==================================================
         MODAL DETALLE / CAMBIAR ESTADO
    =================================================== -->
    <ion-modal
      [isOpen]="showDetailModal"
      (didDismiss)="showDetailModal = false"
    >
      <ng-template>
        <ion-header class="trab-header">
          <ion-toolbar>
            <ion-title>
              {{ selectedJob?.job_type | titlecase }} · {{ selectedJob?.client_name }}
            </ion-title>
            <ion-buttons slot="end">
              <ion-button class="tj-close" (click)="showDetailModal = false">Cerrar</ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>

        <ion-content class="trab-content" *ngIf="selectedJob">
          <div class="form-wrap">
            <!-- RESUMEN (solo cuando no se está editando) -->
            <div class="detail-summary" *ngIf="closingMode || !isOpenStatus(selectedJob.status)">
              <p>
                <b>Cliente:</b>
                {{ selectedJob.client_name }}
                ·
                {{ selectedJob.client_phone }}
              </p>

              <p>
                <b>Fecha:</b>
                {{ weekday(selectedJob.job_date) }} {{ dayNum(selectedJob.job_date) }} {{ monthShort(selectedJob.job_date) }}
                <ng-container *ngIf="selectedJob.start_time">· {{ selectedJob.start_time | slice: 0 : 5 }}</ng-container>
              </p>

              <ng-container *ngIf="selectedJob.job_type === 'mudanza'; else workPointTpl">
                <p><b>📦 Recogida:</b> {{ selectedJob.pickup_point || "—" }}</p>
                <p><b>🏁 Entrega:</b> {{ selectedJob.dropoff_point || "—" }}</p>
              </ng-container>
              <ng-template #workPointTpl>
                <p><b>📍 Dirección:</b> {{ selectedJob.work_point || "—" }}</p>
              </ng-template>

              <div class="detail-notes" *ngIf="selectedJob.details">
                <b>📝 Detalles</b>
                <span>{{ selectedJob.details }}</span>
              </div>

              <p *ngIf="selectedJob.price_amount != null">
                <b>Precio:</b>
                {{ selectedJob.price_amount | number: "1.2-2" }} €{{ priceSuffixText(selectedJob.price_type) }}
              </p>

              <p *ngIf="selectedJob.closed_price != null">
                <b>Cobrado (según encargado):</b>
                {{ selectedJob.closed_price | number: "1.2-2" }} €
              </p>
            </div>

            <!-- ==================================================
                 EN REVISIÓN / FINALIZADO -> revisión
            =================================================== -->
            <app-job-review
              *ngIf="selectedJob.status === 'pendiente_revision' || selectedJob.status === 'finalizado'"
              [jobId]="selectedJob.id"
              (done)="afterFlow()"
            ></app-job-review>

            <!-- ==================================================
                 CERRAR (registrar horas y participantes)
            =================================================== -->
            <app-job-close-form
              *ngIf="closingMode"
              [job]="selectedJob"
              [staffMode]="true"
              (saved)="afterFlow()"
              (cancel)="closingMode = false"
            ></app-job-close-form>

            <ng-container *ngIf="!closingMode && isOpenStatus(selectedJob.status)">
              <div class="jf-banner warn" *ngIf="selectedJob.return_reason" style="margin-bottom: 14px">
                <ion-icon name="alert-circle-outline"></ion-icon>
                <div><strong>Devuelto al encargado:</strong> {{ selectedJob.return_reason }}</div>
              </div>

              <!-- EDITAR INFORMACIÓN -->
              <div class="form-card edit-card">
                <div class="price-label">✏️ Información del trabajo</div>
                <div class="jf-input">
                  <span>Tipo de trabajo</span>
                  <div class="tipo-chips" role="radiogroup" aria-label="Tipo de trabajo">
                  <button
                    type="button"
                    *ngFor="let t of tiposTrabajo"
                    class="tipo-chip"
                    role="radio"
                    [class.on]="selectedJob.job_type === t.k"
                    [attr.aria-checked]="selectedJob.job_type === t.k"
                    (click)="selectedJob.job_type = t.k"
                  >{{ t.l }}</button>
                </div>
                </div>
                <div class="jf-grid2">
                  <label class="jf-input">
                    <span>Cliente</span>
                    <input [(ngModel)]="selectedJob.client_name" maxlength="80" />
                  </label>
                  <label class="jf-input">
                    <span>Teléfono</span>
                    <input [(ngModel)]="selectedJob.client_phone" maxlength="20" inputmode="tel" />
                  </label>
                </div>
                <ng-container *ngIf="selectedJob.job_type === 'mudanza'; else editWorkTpl">
                  <label class="jf-input">
                    <span>Dirección de recogida</span>
                    <input [(ngModel)]="selectedJob.pickup_point" maxlength="200" />
                  </label>
                  <label class="jf-input">
                    <span>Dirección de entrega</span>
                    <input [(ngModel)]="selectedJob.dropoff_point" maxlength="200" />
                  </label>
                </ng-container>
                <ng-template #editWorkTpl>
                  <label class="jf-input">
                    <span>Dirección del trabajo</span>
                    <input [(ngModel)]="selectedJob.work_point" maxlength="200" />
                  </label>
                </ng-template>
                <div class="jf-grid2">
                  <label class="jf-input">
                    <span>Fecha</span>
                    <input type="date" [(ngModel)]="selectedJob.job_date" />
                  </label>
                  <label class="jf-input">
                    <span>Hora</span>
                    <input type="time" [(ngModel)]="selectedJob.start_time" />
                  </label>
                </div>
                <label class="jf-input">
                  <span>Detalles</span>
                  <textarea [(ngModel)]="selectedJob.details" maxlength="2000"
                            [placeholder]="detailsPlaceholder(selectedJob.job_type)"></textarea>
                </label>
              </div>

              <div class="form-card">
                <!-- Los trabajos solo están Confirmados hasta que se terminan -->
                <div class="status-fixed">
                  <span>Estado</span>
                  <strong>Confirmado</strong>
                </div>

                <ion-item class="form-item" fill="outline" shape="round">
                  <ion-select label="Encargado *" [(ngModel)]="selectedJob.encargado_id" placeholder="Elige un encargado"
                              interface="action-sheet">
                    <ion-select-option *ngFor="let e of encargados" [value]="e.id">{{ e.full_name }}</ion-select-option>
                  </ion-select>
                </ion-item>

                <div class="price-label">Precio del trabajo</div>
                <div class="jf-seg price-seg">
                  <button type="button" [class.on]="selectedJob.price_type === 'fijo'" (click)="selectedJob.price_type = 'fijo'">Fijo</button>
                  <button type="button" [class.on]="selectedJob.price_type === 'hora'" (click)="selectedJob.price_type = 'hora'">Por hora</button>
                  <button type="button" [class.on]="selectedJob.price_type === 'dia'" (click)="selectedJob.price_type = 'dia'">Por día</button>
                </div>
                <div class="jf-money">
                  <input type="number" inputmode="decimal" min="0" step="0.01" [(ngModel)]="selectedJob.price_amount" placeholder="0,00" />
                  <span>{{ priceSuffix(selectedJob.price_type) }}</span>
                </div>
              </div>

              <div class="form-card">
                <app-job-photos [jobId]="selectedJob.id" [canUpload]="true"></app-job-photos>
              </div>

              <div class="modal-actions">
                <ion-button expand="block" class="primary-btn" (click)="saveStatus()">
                  Guardar cambios
                </ion-button>

                <ion-button
                  *ngIf="selectedJob.status === 'confirmado' || selectedJob.status === 'en_curso'"
                  expand="block"
                  fill="outline"
                  class="outline-btn"
                  (click)="closingMode = true"
                >
                  <ion-icon slot="start" name="checkmark-done-outline"></ion-icon>
                  Cerrar trabajo (horas, equipo y cobro)
                </ion-button>

                <ion-button expand="block" fill="clear" class="cancel-btn" (click)="showDetailModal = false">
                  Cerrar
                </ion-button>
              </div>
            </ng-container>

            <!-- ==================================================
                 CANCELADO / CANCELAR / REACTIVAR
            =================================================== -->
            <div class="jf-banner danger" *ngIf="selectedJob.status === 'cancelado'">
              <ion-icon name="close-circle-outline"></ion-icon>
              <div><strong>Trabajo cancelado:</strong> {{ selectedJob.cancel_reason || "sin motivo" }}</div>
            </div>

            <div class="flow-actions" *ngIf="!closingMode">
              <ion-button
                *ngIf="can(selectedJob, 'cancelar')"
                expand="block"
                fill="outline"
                color="danger"
                [disabled]="flowBusy"
                (click)="cancelJob(selectedJob)"
              >
                <ion-icon slot="start" name="close-circle-outline"></ion-icon>
                Cancelar trabajo
              </ion-button>
              <ion-button
                *ngIf="can(selectedJob, 'reactivar')"
                expand="block"
                class="primary-btn"
                [disabled]="flowBusy"
                (click)="reactivateJob(selectedJob)"
              >
                <ion-icon slot="start" name="refresh-outline"></ion-icon>
                Reactivar trabajo
              </ion-button>
            </div>

            <app-job-history [jobId]="selectedJob.id" [version]="historyVersion"></app-job-history>

            <!-- =========================
                 ELIMINAR DESDE DETALLE
            ========================== -->
            <div class="delete-section">
              <ion-button
                expand="block"
                fill="outline"
                class="delete-btn"
                (click)="remove(selectedJob)"
              >
                <ion-icon slot="start" name="trash-outline"></ion-icon>

                Eliminar trabajo
              </ion-button>
            </div>
          </div>
        </ion-content>
      </ng-template>
    </ion-modal>

    <app-tabbar></app-tabbar>
  `,

  styles: [
    `

      /* ===== Rediseño v2 ===== */
      .tj {
        padding-bottom: 120px;
      }
      .tj-view {
        max-width: 420px;
        margin: 4px auto 12px;
      }
      .tj-month {
        max-width: 420px;
        margin: 0 auto 14px;
      }
      .tj-stats {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 10px;
        margin-bottom: 14px;
      }
      .tj-stats .t-kpi {
        min-height: 0;
        padding: 14px;
        gap: 6px;
      }
      .tj-stats .t-kpi-label {
        font-size: 11px;
      }
      .tj-stats .t-kpi-value {
        font-size: 22px;
      }
      .tj-alert {
        width: 100%;
        margin: 0 0 14px;
        border: 0;
        text-align: left;
        font: inherit;
      }
      .tj-tabs {
        margin-bottom: 14px;
      }
      .tj-list ion-item-sliding {
        display: block;
        border-bottom: 1px solid var(--t-border);
      }
      .tj-list ion-item-sliding:last-child {
        border-bottom: 0;
      }
      .tj-row {
        border-bottom: 0;
        background: var(--t-surface);
        cursor: pointer;
      }
      .tj-end {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 6px;
        flex-shrink: 0;
      }
      .tj-price {
        font-size: 15px;
        font-weight: 850;
        font-variant-numeric: tabular-nums;
      }
      .tj-date-off {
        background: var(--t-surface-3) !important;
        color: var(--t-muted) !important;
      }
      .tj-close {
        font-weight: 800;
      }
      .view-switch {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
        padding: 5px;
        margin: 14px 0 12px;
        border-radius: 16px;
        background: var(--t-surface);
        border: 1px solid var(--t-border);
        box-shadow: var(--t-shadow);
      }
      .view-switch button {
        min-height: 46px;
        border: 0;
        border-radius: 12px;
        background: transparent;
        color: var(--t-muted);
        font: inherit;
        font-size: 14px;
        font-weight: 800;
      }
      .view-switch button.on {
        background: var(--t-primary);
        color: var(--t-on-primary);
      }
      .review-switch.three {
        grid-template-columns: 1fr 1fr 1fr;
      }
      .review-switch.four {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
      .review-switch.four button {
        min-height: 44px;
        padding-left: 4px;
        padding-right: 4px;
        font-size: 13px;
      }
      .tab-count {
        margin-left: 4px;
        padding: 1px 7px;
        border-radius: 999px;
        font-size: 11px;
        background: var(--t-primary-soft);
        color: var(--t-primary);
      }
      .details-input {
        margin: 4px 0 10px;
      }
      .detail-notes {
        display: grid;
        gap: 4px;
        margin: 8px 0;
        padding: 12px 14px;
        border-radius: 14px;
        background: var(--t-surface-2);
      }
      .detail-notes span {
        white-space: pre-wrap;
        line-height: 1.5;
        color: var(--t-text);
      }
      .edit-card {
        display: grid;
        gap: 10px;
      }
      .review-switch {
        display: grid;
        grid-template-columns: 1fr 1.4fr;
        gap: 6px;
        padding: 4px;
        margin: 4px 0 12px;
        background: var(--t-surface-2);
        border-radius: 14px;
      }
      .review-switch button {
        min-height: 42px;
        border: 0;
        border-radius: 11px;
        background: transparent;
        color: var(--t-muted);
        font: inherit;
        font-size: 13px;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        cursor: pointer;
      }
      .review-switch button.on {
        background: var(--t-surface);
        color: var(--t-text);
        box-shadow: var(--t-shadow);
      }
      .review-count {
        min-width: 20px;
        height: 20px;
        padding: 0 6px;
        border-radius: 999px;
        background: var(--t-warning);
        color: #fff;
        font-size: 11px;
        font-weight: 800;
        display: inline-grid;
        place-items: center;
      }
      .review-alert {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 14px 16px;
        margin-bottom: 14px;
        border: 1px solid transparent;
        border-radius: var(--t-radius);
        background: var(--t-warning-soft);
        color: var(--t-warning);
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .review-alert > ion-icon:first-child {
        font-size: 24px;
        flex-shrink: 0;
      }
      .review-alert span {
        flex: 1;
        font-size: 12px;
        line-height: 1.35;
      }
      .review-alert strong {
        display: block;
        font-size: 14px;
      }

      :host {
        --finance-bg: var(--t-surface-2);
        --finance-white: #ffffff;

        --finance-primary: var(--t-primary);
        --finance-primary-dark: var(--t-text);
        --finance-primary-light: var(--t-primary-soft);

        --finance-text: var(--t-text);
        --finance-text-soft: var(--t-muted);
        --finance-muted: var(--t-muted);

        --finance-border: var(--t-border);

        --finance-orange: #e99316;
        --finance-orange-bg: #fff4e4;

        --finance-green: #299b45;
        --finance-green-bg: #eaf8ed;

        --finance-teal: #269e8b;
        --finance-teal-bg: #e9f8f5;

        --finance-shadow: 0 8px 30px rgba(24, 47, 83, 0.06);

        --finance-shadow-soft: 0 4px 18px rgba(24, 47, 83, 0.05);
      }

      /* =========================
         HEADER
      ========================== */

      .trab-header {
        --background: var(--t-surface);
      }

      .trab-header ion-toolbar {
        --background: var(--t-surface);
        --border-width: 0;
        --min-height: 64px;

        padding: 0 12px;
      }

      .trab-header ion-title {
        color: var(--finance-primary-dark);

        font-size: 25px;
        font-weight: 800;

        text-align: center;
        letter-spacing: -0.5px;
      }

      /* =========================
         CONTENT
      ========================== */

      .trab-content {
        --background: var(--finance-bg);
      }

      .trab-wrap {
        width: 100%;
        max-width: 900px;

        margin: 0 auto;

        padding: 20px 16px 120px;
      }

      .form-wrap {
        width: 100%;
        max-width: 900px;

        margin: 0 auto;

        padding: 20px 16px 60px;
      }

      /* =========================
         CTA CREAR
      ========================== */

      .cta-card {
        position: relative;

        display: flex;
        flex-direction: column;

        align-items: center;
        text-align: center;

        background: var(--t-surface);

        border: 1px solid var(--t-border);
        border-radius: 24px;

        overflow: hidden;

        padding: 26px 20px 28px;

        margin-bottom: 22px;

        box-shadow: var(--t-shadow);

        cursor: pointer;

        transition: transform 0.2s ease,
          box-shadow 0.2s ease;
      }

      .cta-card:active {
        transform: scale(0.98);
      }

      .cta-card::before {
        content: "";

        position: absolute;

        top: 0;
        left: 0;
        right: 0;

        height: 8px;

        display: none;
      }

      .cta-icon-wrapper {
        width: 74px;
        height: 74px;

        display: flex;

        align-items: center;
        justify-content: center;

        margin-top: 5px;
        margin-bottom: 12px;

        border-radius: 50%;

        background: radial-gradient(
          circle,
          var(--t-surface) 35%,
          var(--t-primary-soft) 36%,
          var(--t-primary-soft) 100%
        );
      }

      .cta-icon-circle {
        width: 46px;
        height: 46px;

        display: flex;

        align-items: center;
        justify-content: center;

        border-radius: 14px;

        background: var(--t-surface);

        box-shadow: 0 5px 18px rgba(23, 105, 255, 0.16);
      }

      .cta-icon-circle ion-icon {
        font-size: 26px;
        color: var(--finance-primary);
      }

      .cta-label {
        color: var(--finance-primary-dark);

        font-size: 1.05rem;
        font-weight: 800;
      }

      .cta-sub {
        margin-top: 4px;

        color: var(--finance-text-soft);

        font-size: 0.85rem;
        font-weight: 500;
      }

      /* =========================
         SECCIÓN
      ========================== */

      .recent-section {
        margin-top: 10px;
      }

      .section-header {
        display: flex;

        align-items: center;
        justify-content: space-between;

        gap: 10px;

        margin: 10px 2px 14px;
      }

      .section-title-wrapper {
        display: flex;

        align-items: center;

        gap: 10px;

        min-width: 0;
      }

      .section-icon {
        width: 38px;
        height: 38px;

        flex: 0 0 38px;

        display: flex;

        align-items: center;
        justify-content: center;

        border-radius: 11px;

        background: var(--finance-primary);

        box-shadow: 0 5px 14px rgba(23, 105, 255, 0.2);
      }

      .section-icon ion-icon {
        color: #ffffff;
        font-size: 21px;
      }

      .section-header h3 {
        margin: 0;

        color: var(--finance-text);

        font-size: 0.86rem;
        font-weight: 800;

        letter-spacing: 0.05em;
        line-height: 1.25;
      }

      /* =========================
         LISTA
      ========================== */

      .ledger {
        overflow: hidden;

        background: var(--t-surface);

        border: 1px solid var(--finance-border);

        border-radius: 20px;

        box-shadow: var(--finance-shadow-soft);
      }

      .ledger-row {
        display: flex;

        align-items: center;

        gap: 12px;

        min-height: 76px;

        padding: 12px 15px;

        border-bottom: 1px solid var(--t-surface-2);

        cursor: pointer;
      }

      ion-item-sliding:last-child .ledger-row {
        border-bottom: none;
      }

      .job-type-icon {
        width: 42px;
        height: 42px;

        flex: 0 0 42px;

        display: flex;

        align-items: center;
        justify-content: center;

        border-radius: 13px;

        background: var(--finance-primary-light);
      }

      .job-type-icon ion-icon {
        font-size: 21px;
        color: var(--finance-primary);
      }

      .job-type-icon.mudanza {
        background: var(--t-primary-soft);
      }

      .job-type-icon.reforma {
        background: #fff3e5;
      }

      .job-type-icon.reforma ion-icon {
        color: var(--finance-orange);
      }

      .job-type-icon.montaje {
        background: #edf8f6;
      }

      .job-type-icon.montaje ion-icon {
        color: var(--finance-teal);
      }

      .ledger-main {
        display: flex;

        flex-direction: column;

        flex: 1;

        min-width: 0;
      }

      .ledger-type {
        overflow: hidden;

        color: var(--finance-text);

        font-size: 0.9rem;
        font-weight: 700;

        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .ledger-date {
        margin-top: 4px;

        color: var(--finance-muted);

        font-size: 0.72rem;
        font-weight: 500;

        line-height: 1.45;
      }

      .ledger-right {
        display: flex;

        align-items: center;

        gap: 8px;
      }

      .ledger-arrow {
        color: #a7b0be;
        font-size: 16px;
      }

      /* =========================
         ESTADOS
      ========================== */

      .status-badge {
        padding: 5px 10px;

        border-radius: 20px;

        font-size: 0.68rem;
        font-weight: 800;

        letter-spacing: 0.03em;

        text-transform: uppercase;

        white-space: nowrap;
      }

      .status-badge.pendiente {
        background: var(--finance-orange-bg);

        color: var(--finance-orange);
      }

      .status-badge.confirmado {
        background: var(--finance-primary-light);

        color: var(--finance-primary);
      }

      .status-fixed {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px 16px;
        margin-bottom: 10px;
        border-radius: 14px;
        background: var(--t-primary-soft);
        color: var(--t-primary);
        font-size: 14px;
      }
      .status-fixed span {
        font-weight: 600;
        color: var(--t-text-2);
      }
      .status-fixed strong {
        font-weight: 800;
      }
      .status-badge.en_curso {
        background: #fff4e4;

        color: #b8860b;
      }

      .status-badge.finalizado {
        background: var(--finance-green-bg);

        color: var(--finance-green);
      }

      .status-badge.cancelado {
        background: rgba(229, 72, 77, 0.12);
        color: #d93036;
      }

      .flow-actions {
        display: grid;
        gap: 10px;
        margin-top: 14px;
      }

      /* =========================
         EMPTY
      ========================== */

      .empty-state {
        display: flex;

        flex-direction: column;

        align-items: center;
        justify-content: center;

        min-height: 280px;

        padding: 35px 20px;

        text-align: center;

        background: var(--t-surface);

        border: 1px solid var(--finance-border);

        border-radius: 20px;

        box-shadow: var(--finance-shadow-soft);
      }

      .empty-icon-wrapper {
        width: 120px;
        height: 120px;

        display: flex;

        align-items: center;
        justify-content: center;

        margin-bottom: 18px;

        border-radius: 50%;

        border: 1px dashed var(--t-border);

        background: var(--t-surface-2);
      }

      .empty-icon {
        width: 75px;
        height: 75px;

        display: flex;

        align-items: center;
        justify-content: center;

        border-radius: 22px;

        background: var(--t-primary-soft);
      }

      .empty-icon ion-icon {
        font-size: 42px;
        color: #8db1f5;
      }

      .empty-state h4 {
        margin: 0 0 8px;

        color: var(--finance-text);

        font-size: 1rem;
        font-weight: 800;
      }

      .empty-state p {
        max-width: 280px;

        margin: 0;

        color: var(--finance-text-soft);

        font-size: 0.88rem;
        line-height: 1.5;
      }

      /* =========================
         LOADING
      ========================== */

      .loading-state {
        min-height: 65vh;

        display: flex;

        flex-direction: column;

        align-items: center;
        justify-content: center;

        gap: 15px;

        color: var(--finance-text-soft);

        font-size: 0.9rem;
      }

      .loading-spinner {
        width: 34px;
        height: 34px;

        border: 3px solid #e3eaf5;

        border-top-color: var(--finance-primary);

        border-radius: 50%;

        animation: trabSpin 0.8s linear infinite;
      }

      @keyframes trabSpin {
        to {
          transform: rotate(360deg);
        }
      }

      /* =========================
         FORMULARIO
      ========================== */

      .form-card {
        background: var(--t-surface);

        border: 1px solid var(--finance-border);

        border-radius: 20px;

        padding: 16px;

        margin-bottom: 4px;

        box-shadow: var(--finance-shadow-soft);
      }

      /* Tipo de trabajo: 3 botones con emoji, iguales (como en Núcleo) */
      .tipo-label {
        font-weight: 700;
        font-size: 14px;
        color: var(--finance-primary-dark);
        margin: 0 0 8px 4px;
      }
      .tipo-chips {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
        margin-bottom: 14px;
      }
      .tipo-chip {
        min-height: 50px;
        padding: 0 6px;
        border-radius: 14px;
        border: 1.5px solid var(--t-border);
        background: var(--t-surface);
        color: var(--finance-text);
        font: inherit;
        font-weight: 700;
        font-size: 15px;
        white-space: nowrap;
        cursor: pointer;
        transition: background 0.15s, color 0.15s, border-color 0.15s;
      }
      .tipo-chip.on {
        background: var(--finance-primary);
        border-color: var(--finance-primary);
        color: #fff;
      }
      .tipo-chip:focus-visible {
        outline: 2px solid var(--finance-primary);
        outline-offset: 2px;
      }

      .form-item {
        --background: var(--t-surface);

        --border-color: var(--t-border);
        --border-width: 1.5px;

        --highlight-color-focused: var(--finance-primary);

        --padding-start: 14px;
        --inner-padding-end: 14px;

        --min-height: 54px;

        margin-bottom: 12px;

        --color: var(--finance-text);
      }

      .form-item::part(native) {
        border-radius: 14px;
      }

      .form-item ion-label {
        color: var(--finance-primary-dark) !important;

        font-weight: 700;
      }

      /* =========================
         FECHA / HORA
      ========================== */

      .date-field {
        display: flex;

        align-items: center;

        gap: 12px;

        background: var(--t-surface);

        border: 1.5px solid var(--t-border);

        border-radius: 14px;

        padding: 12px 14px;

        margin-bottom: 12px;

        cursor: pointer;

        box-shadow: var(--finance-shadow-soft);

        transition: border-color 0.15s ease;
      }

      .date-field:hover {
        border-color: var(--finance-primary);
      }

      .date-field-icon {
        width: 38px;
        height: 38px;

        flex: 0 0 38px;

        display: flex;

        align-items: center;
        justify-content: center;

        border-radius: 11px;

        background: var(--finance-primary-light);
      }

      .date-field-icon ion-icon {
        font-size: 19px;

        color: var(--finance-primary);
      }

      .date-field-text {
        display: flex;

        flex-direction: column;

        gap: 2px;
      }

      .date-field-label {
        font-size: 0.68rem;

        font-weight: 800;

        letter-spacing: 0.04em;

        text-transform: uppercase;

        color: var(--finance-primary);
      }

      .date-field-value {
        font-size: 0.95rem;

        font-weight: 700;

        color: var(--finance-text);
      }

      .date-field-value.placeholder {
        font-weight: 500;

        color: var(--finance-muted);
      }

      /* =========================
         DETALLE
      ========================== */

      .detail-summary {
        background: var(--t-surface);

        border: 1px solid var(--finance-border);

        border-radius: 16px;

        padding: 14px 16px;

        margin-bottom: 16px;

        color: var(--finance-text);

        font-size: 0.88rem;

        box-shadow: var(--finance-shadow-soft);
      }

      .detail-summary p {
        margin: 4px 0;
      }

      .block-title {
        color: var(--finance-primary-dark);

        font-size: 0.86rem;

        font-weight: 800;

        letter-spacing: 0.03em;

        text-transform: uppercase;

        margin: 20px 4px 10px;
      }

      /* =========================
         PARTICIPANTES
      ========================== */

      .participant-card {
        background: var(--t-surface);

        border: 1px solid var(--finance-border);

        border-radius: 16px;

        padding: 10px;

        margin-bottom: 12px;

        box-shadow: var(--finance-shadow-soft);
      }

      /* =========================
         BOTONES
      ========================== */

      .modal-actions {
        margin-top: 18px;
      }

      .primary-btn {
        --background: var(--t-primary);

        --background-hover: #0f5be0;

        --background-activated: #0d4fc5;

        --background-focused: #0d4fc5;

        --color: #ffffff;

        --border-radius: 14px;

        --box-shadow: 0 8px 20px rgba(23, 105, 255, 0.28);

        --padding-top: 0;
        --padding-bottom: 0;

        height: 50px;

        font-weight: 800;

        letter-spacing: 0.01em;
      }

      ion-button.primary-btn {
        --background: var(--t-primary) !important;

        --color: #ffffff !important;

        --border-color: var(--t-primary) !important;
      }

      .outline-btn {
        --border-color: var(--finance-primary);

        --color: var(--finance-primary);

        --border-radius: 14px;

        --border-width: 1.5px;

        font-weight: 700;
      }

      .cancel-btn {
        --color: var(--finance-text-soft);

        margin-top: 4px;
      }

      /* =========================
         ELIMINAR
      ========================== */

      .delete-section {
        margin-top: 26px;

        padding-top: 20px;

        border-top: 1px solid var(--finance-border);
      }

      .delete-btn {
        --border-color: #dc2626;

        --color: #dc2626;

        --border-width: 1.5px;

        --border-radius: 14px;

        height: 48px;

        font-weight: 700;
      }

      ion-button.delete-btn {
        --border-color: #dc2626 !important;

        --color: #dc2626 !important;
      }

      /* =========================
         RESPONSIVE
      ========================== */

      @media (max-width: 380px) {
        .trab-wrap,
        .form-wrap {
          padding-left: 12px;
          padding-right: 12px;
        }

        .section-header h3 {
          font-size: 0.75rem;
        }

        .status-badge {
          padding: 4px 7px;

          font-size: 0.62rem;
        }

        .ledger-row {
          gap: 8px;

          padding-left: 10px;
          padding-right: 10px;
        }
      }

      @media (min-width: 768px) {
        .trab-wrap,
        .form-wrap {
          padding: 30px 30px 120px;
        }

        .ledger-row {
          padding-left: 20px;
          padding-right: 20px;
        }
      }
    `,
  ],
})
export class AdminTrabajosPage implements OnInit {
  jobs: any[] = [];

  /* Vista por meses (como en Historial) */
  selectedMonth = new Date().getMonth();
  selectedYear = new Date().getFullYear();
  readonly monthNames = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
  ];

  get monthJobs(): any[] {
    const prefix = `${this.selectedYear}-${String(this.selectedMonth + 1).padStart(2, "0")}`;
    return this.jobs
      .filter((j) => String(j.job_date || "").startsWith(prefix))
      .sort((a, b) =>
        `${b.job_date} ${b.start_time || ""}`.localeCompare(`${a.job_date} ${a.start_time || ""}`),
      );
  }

  /** Filtro "Pendientes de revisión" (de cualquier mes). */
  /** Pestaña de "Mis trabajos". */
  listTab: "confirmados" | "terminados" | "revision" | "cancelados" = "confirmados";
  get reviewOnly(): boolean {
    return this.listTab === "revision";
  }
  set reviewOnly(v: boolean) {
    this.listTab = v ? "revision" : "confirmados";
  }

  get monthOpenCount(): number {
    return this.monthJobs.filter((j) => this.isOpenStatus(j.status)).length;
  }

  /** Mis trabajos (equipo) o trabajos como contratista (solo admin). */
  view: "mine" | "contract" = "mine";
  readonly isAdmin: boolean;
  @ViewChild(ContractJobsComponent) contractJobs?: ContractJobsComponent;

  get reviewJobs(): any[] {
    return this.jobs
      .filter((j) => j.status === "pendiente_revision")
      .sort((a, b) => String(a.closed_at || "").localeCompare(String(b.closed_at || "")));
  }

  get reviewCount(): number {
    return this.reviewJobs.length;
  }

  get visibleJobs(): any[] {
    if (this.listTab === "revision") return this.reviewJobs;
    if (this.listTab === "terminados") return this.monthJobs.filter((j) => j.status === "finalizado");
    if (this.listTab === "cancelados") return this.monthJobs.filter((j) => j.status === "cancelado");
    return this.monthJobs.filter((j) => this.isOpenStatus(j.status));
  }

  get encargados(): Profile[] {
    return this.employees.filter(
      (e: any) => e.role === "encargado" && e.account_status === "activo" && !e.deleted_at,
    );
  }

  closingMode = false;

  isOpenStatus(status: string) {
    return isOpen(status);
  }

  get monthCancelled(): number {
    return this.monthJobs.filter((j) => j.status === "cancelado").length;
  }

  // =========================================================
  // MÁQUINA DE ESTADOS (reglas en JobFlowService)
  // =========================================================
  me: FlowActor | null = null;
  flowBusy = false;
  historyVersion = 0;

  can(job: any, action: JobAction): boolean {
    return !!job && availableActions(job, this.me).includes(action);
  }

  async cancelJob(job: any) {
    const alert = await this.alertCtrl.create({
      header: "Cancelar trabajo",
      message: "El encargado recibirá un aviso con el motivo. Podrás reactivarlo más tarde.",
      inputs: [{ name: "reason", type: "textarea", placeholder: "Motivo (obligatorio)" }],
      buttons: [
        { text: "Volver", role: "cancel" },
        {
          text: "Cancelar trabajo",
          role: "destructive",
          handler: (v: { reason?: string }) => {
            const reason = (v?.reason ?? "").trim();
            if (reason.length < 3) return false; // el aviso sigue abierto
            void this.runFlow(() => this.flow.cancel(job, this.me, reason));
            return true;
          },
        },
      ],
    });
    await alert.present();
  }

  async reactivateJob(job: any) {
    await this.runFlow(() => this.flow.reactivate(job, this.me));
  }

  /** Ejecuta un paso; si falla, el trabajo ya está restaurado y se avisa. */
  private async runFlow(step: () => Promise<void>) {
    this.flowBusy = true;
    try {
      await step();
      this.historyVersion++;
      this.closingMode = false;
      await this.load();
    } catch (err) {
      const e = toFlowError(err);
      await this.showError("No se pudo cambiar el estado", e);
      if (e.kind === "conflict") await this.load();
    } finally {
      this.flowBusy = false;
    }
  }

  async afterFlow() {
    this.closingMode = false;
    this.showDetailModal = false;
    await this.load();
  }

  get monthFinished(): number {
    return this.monthJobs.filter((j) => j.status === "finalizado").length;
  }

  get monthIncome(): number {
    return this.monthJobs
      .filter((j) => j.status === "finalizado")
      .reduce((t, j) => t + (Number(j.total_cost) || 0), 0);
  }

  shiftMonth(delta: number) {
    const d = new Date(this.selectedYear, this.selectedMonth + delta, 1);
    this.selectedMonth = d.getMonth();
    this.selectedYear = d.getFullYear();
  }

  employees: Profile[] = [];

  loading = true;

  showCreateModal = false;

  tiposTrabajo = [
    { k: "mudanza", l: "🚚 Mudanza" },
    { k: "montaje", l: "🪛 Montaje" },
    { k: "reforma", l: "🧱 Reforma" },
  ];

  newJob: any = {
    job_type: "mudanza",
    client_name: "",
    client_phone: "",
    pickup_point: "",
    dropoff_point: "",
    work_point: "",
    job_date: "",
    start_time: "",
    encargado_id: null,
    price_type: "fijo",
    price_amount: null,
  };

  showDetailModal = false;

  selectedJob: any = null;

  finalizeData: any = {
    completion_date: "",
    completion_time: "",
    duration_value: null,
    duration_unit: "horas",
    total_cost: null,
    participants: [],
  };

  constructor(
    private flow: JobFlowService,
    private supabase: SupabaseService,
    private alertCtrl: AlertController,
    private actionSheetCtrl: ActionSheetController,
    router: Router,
  ) {
    this.isAdmin = router.url.startsWith("/admin");
    addIcons({
      "camera-outline": tramoCameraOutline,
      "close-outline": tramoCloseOutline,
      addOutline,
      trashOutline,
      cubeOutline,
      hammerOutline,
      constructOutline,
      chevronForwardOutline,
      chevronBackOutline,
      documentTextOutline,
      calendarOutline,
      timeOutline,
      hourglassOutline,
      alertCircleOutline,
      checkmarkDoneOutline,
      closeCircleOutline,
      refreshOutline,
    });
  }

  /* =========================
     INIT
  ========================== */

  async ngOnInit() {
    try {
      const p = await this.supabase.getMyProfile();
      this.me = p ? { id: p.id, role: p.role } : null;
    } catch {
      this.me = null;
    }

    await this.load();

    try {
      this.employees = (await this.supabase.getAllEmployees()).filter(
        (e) => e.is_approved,
      );
    } catch (err) {
      await this.showError("No se pudieron cargar los empleados", err);
    }
  }

  /* =========================
     CARGAR TRABAJOS
  ========================== */

  async load() {
    this.loading = true;

    try {
      this.jobs = await this.supabase.getAllJobs();
    } catch (err) {
      await this.showError("No se pudieron cargar los trabajos", err);
    } finally {
      this.loading = false;
    }
  }

  /* =========================
     ICONO TRABAJO
  ========================== */

  jobIcon(type: string) {
    return (
      (
        {
          mudanza: "cube-outline",
          reforma: "hammer-outline",
          montaje: "construct-outline",
        } as Record<string, string>
      )[type] ?? "cube-outline"
    );
  }

  /* =========================
     LABEL ESTADO
  ========================== */

  /* ---------- Formato de la lista ---------- */
  private static readonly MON = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  private static readonly WEEK = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

  dayNum(d: string) {
    return String(d || "").slice(8, 10);
  }

  monthShort(d: string) {
    return AdminTrabajosPage.MON[Number(String(d || "").slice(5, 7)) - 1] ?? "";
  }

  weekday(d: string) {
    const m = String(d || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return "";
    return AdminTrabajosPage.WEEK[new Date(+m[1], +m[2] - 1, +m[3]).getDay()];
  }

  place(job: any) {
    return job.job_type === "mudanza"
      ? [job.pickup_point, job.dropoff_point].filter(Boolean).join(" → ") || "Sin dirección"
      : job.work_point || "Sin dirección";
  }

  statusTone(status: string) {
    return (
      {
        confirmado: "tone-blue",
        en_curso: "tone-purple",
        pendiente_revision: "tone-orange",
        finalizado: "tone-green",
        cancelado: "tone-gray",
      } as Record<string, string>
    )[status] ?? "tone-gray";
  }

  statusLabel(status: string) {
    return flowStatusLabel(status);
  }

  /* =========================
     DURACIÓN
  ========================== */

  formatDuration(
    value: number | string | null | undefined,
    unit: string | null | undefined,
  ): string {
    if (
      value === null ||
      value === undefined ||
      value === "" ||
      !Number.isFinite(Number(value))
    ) {
      return "--";
    }

    const amount = Number(value);

    const normalizedUnit = String(unit ?? "")
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

    if (normalizedUnit === "dias" || normalizedUnit === "dia") {
      return amount === 1 ? "1 día" : `${amount} días`;
    }

    return amount === 1 ? "1 hora" : `${amount} horas`;
  }

  /* =========================
     FECHA
  ========================== */

  formatDate(iso: string) {
    if (!iso) {
      return "";
    }

    const d = new Date(iso);

    if (Number.isNaN(d.getTime())) {
      return iso;
    }

    return d.toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  /* =========================
     HORA
  ========================== */

  formatTime(iso: string) {
    if (!iso) {
      return "";
    }

    const d = new Date(iso);

    if (Number.isNaN(d.getTime())) {
      return iso;
    }

    return d.toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  /* =========================
     ABRIR CREAR
  ========================== */

  /** Botón "Crear trabajo": el administrador elige si lo hace su equipo o como contratista. */
  async openCreate() {
    if (!this.isAdmin) {
      this.openOwnCreate();
      return;
    }
    const sheet = await this.actionSheetCtrl.create({
      header: "¿Qué trabajo vas a crear?",
      buttons: [
        { text: "🏠 Lo hago yo (mi equipo)", handler: () => this.openOwnCreate() },
        { text: "🤝 Como contratista (lo hace un asociado)", handler: () => this.openContractCreate() },
        { text: "Cancelar", role: "cancel" },
      ],
    });
    await sheet.present();
  }

  private openContractCreate() {
    this.view = "contract";
    // Espera a que se pinte el componente de contratista
    setTimeout(() => this.contractJobs?.openCreate(), 60);
  }

  detailsPlaceholder(type: string): string {
    if (type === "mudanza") return "Qué hay que mover: muebles, cajas, electrodomésticos, pisos, ascensor…";
    if (type === "montaje") return "Qué hay que montar: muebles, cocina, armarios, medidas…";
    return "Qué hay que hacer en la obra: estancias, materiales, plazos…";
  }

  openOwnCreate() {
    this.newJob = {
      job_type: "mudanza",
      client_name: "",
      client_phone: "",
      pickup_point: "",
      dropoff_point: "",
      work_point: "",
      job_date: "",
      start_time: "",
      encargado_id: this.encargados.length === 1 ? this.encargados[0].id : null,
      price_type: "fijo",
      price_amount: null,
      details: "",
    };
    this.clearNewPhotos();

    this.showCreateModal = true;
  }

  /* =========================
     ERROR
  ========================== */

  private async showError(titulo: string, err: any) {
    const alert = await this.alertCtrl.create({
      header: titulo,

      message: err?.message ?? String(err),

      buttons: ["OK"],
    });

    await alert.present();
  }

  /* =========================
     VALIDAR NUEVO TRABAJO
  ========================== */

  private validateNewJob(): string | null {
    if (!this.newJob.client_name?.trim()) {
      return "Falta el nombre del cliente";
    }

    if (!this.newJob.client_phone?.trim()) {
      return "Falta el teléfono del cliente";
    }

    if (!this.newJob.job_date) {
      return "Falta la fecha del trabajo";
    }

    if (!this.newJob.start_time) {
      return "Falta la hora de inicio";
    }

    if (
      this.newJob.job_type === "mudanza" &&
      (!this.newJob.pickup_point || !this.newJob.dropoff_point)
    ) {
      return "Faltan los puntos de carga y descarga";
    }

    if (
      (this.newJob.job_type === "reforma" ||
        this.newJob.job_type === "montaje") &&
      !this.newJob.work_point
    ) {
      return "Falta el punto de trabajo";
    }

    const priceError = this.priceError(this.newJob.price_type, this.newJob.price_amount);
    if (priceError) {
      return priceError;
    }

    if (!this.newJob.encargado_id) {
      return "Elige el encargado del trabajo";
    }

    return null;
  }

  /** Fotos elegidas en "Nuevo trabajo" (se suben al crear). */
  newPhotos: { file: File; preview: string }[] = [];

  addNewPhotos(ev: Event) {
    const input = ev.target as HTMLInputElement;
    for (const file of Array.from(input.files ?? [])) {
      if (!file.type.startsWith("image/")) continue;
      this.newPhotos.push({ file, preview: URL.createObjectURL(file) });
    }
    input.value = "";
  }

  removeNewPhoto(i: number) {
    const [p] = this.newPhotos.splice(i, 1);
    if (p) URL.revokeObjectURL(p.preview);
  }

  clearNewPhotos() {
    this.newPhotos.forEach((p) => URL.revokeObjectURL(p.preview));
    this.newPhotos = [];
  }

  /** Precio obligatorio: tipo + importe válido. */
  priceError(type: string | null, amount: any): string | null {
    if (!type || !["fijo", "hora", "dia"].includes(type)) {
      return "Indica si el precio es fijo, por hora o por día";
    }
    const n = Number(amount);
    if (amount === null || amount === "" || amount === undefined || !Number.isFinite(n) || n <= 0) {
      return type === "fijo" ? "Indica el precio del trabajo" : `Indica cuánto se cobra ${type === "hora" ? "por hora" : "por día"}`;
    }
    return null;
  }

  priceSuffix(type: string | null): string {
    return type === "hora" ? "€ / hora" : type === "dia" ? "€ / día" : "€";
  }

  priceSuffixText(type: string | null): string {
    return type === "hora" ? " por hora" : type === "dia" ? " por día" : " (fijo)";
  }

  /* =========================
     CREAR TRABAJO
  ========================== */

  async createJob() {
    const error = this.validateNewJob();

    if (error) {
      await this.showError("Revisa el formulario", error);

      return;
    }

    try {
      const payload = {
        ...this.newJob,

        job_date: this.newJob.job_date?.slice(0, 10),

        start_time: this.newJob.start_time?.slice(11, 16),

        price_amount: Math.round(Number(this.newJob.price_amount) * 100) / 100,

        details: String(this.newJob.details || "").trim() || null,
      };

      const created: any = await this.supabase.createJob(payload);

      // Fotos: se suben cuando el trabajo ya existe (la ruta lleva su id)
      let failed = 0;
      for (const p of this.newPhotos) {
        try {
          await this.supabase.uploadJobPhoto(created.id, p.file);
        } catch {
          failed++;
        }
      }
      this.clearNewPhotos();

      this.showCreateModal = false;

      if (failed > 0) {
        await this.showError(
          "Trabajo creado",
          `No se ${failed === 1 ? "pudo subir 1 foto" : `pudieron subir ${failed} fotos`}. Puedes añadirlas desde el detalle del trabajo.`,
        );
      }

      await this.load();
    } catch (err) {
      await this.showError("No se pudo crear el trabajo", err);
    }
  }

  /* =========================
     ABRIR DETALLE
  ========================== */

  openDetail(job: any) {
    this.selectedJob = {
      ...job,
      start_time: job.start_time ? String(job.start_time).slice(0, 5) : job.start_time,
    };

    this.finalizeData = {
      completion_date: job.completion_date ?? "",

      completion_time: job.completion_time ?? "",

      duration_value: job.duration_value,

      duration_unit: job.duration_unit ?? "horas",

      total_cost: job.total_cost,

      participants: [],
    };

    this.closingMode = false;
    this.showDetailModal = true;
  }

  /* =========================
     GUARDAR ESTADO
  ========================== */

  async saveStatus() {
    if (!this.selectedJob?.id) {
      await this.showError("Error", "No se encontró el trabajo.");

      return;
    }

    try {
      if (!this.selectedJob.encargado_id) {
        await this.showError("Revisa el trabajo", "Elige un encargado para este trabajo.");
        return;
      }
      const priceError = this.priceError(this.selectedJob.price_type, this.selectedJob.price_amount);
      if (priceError) {
        await this.showError("Revisa el precio", priceError);
        return;
      }

      const j = this.selectedJob;
      if (!String(j.client_name || "").trim()) {
        await this.showError("Revisa el trabajo", "Falta el nombre del cliente.");
        return;
      }
      if (!j.job_date) {
        await this.showError("Revisa el trabajo", "Falta la fecha.");
        return;
      }
      const isMove = j.job_type === "mudanza";

      await this.supabase.updateJob(this.selectedJob.id, {
        job_type: j.job_type,
        client_name: String(j.client_name).trim(),
        client_phone: String(j.client_phone || "").trim(),
        pickup_point: isMove ? String(j.pickup_point || "").trim() : j.pickup_point ?? "",
        dropoff_point: isMove ? String(j.dropoff_point || "").trim() : j.dropoff_point ?? "",
        work_point: isMove ? j.work_point ?? "" : String(j.work_point || "").trim(),
        job_date: String(j.job_date).slice(0, 10),
        start_time: j.start_time ? String(j.start_time).slice(0, 5) : null,
        details: String(j.details || "").trim() || null,
        status: "confirmado",
        encargado_id: this.selectedJob.encargado_id,
        price_type: this.selectedJob.price_type,
        price_amount: Math.round(Number(this.selectedJob.price_amount) * 100) / 100,
      });

      this.showDetailModal = false;

      await this.load();
    } catch (err) {
      await this.showError("No se pudo guardar el estado", err);
    }
  }

  /* =========================
     ELIMINAR TRABAJO
  ========================== */

  async remove(job: any) {
    if (!job?.id) {
      await this.showError("Error", "No se encontró el trabajo.");

      return;
    }

    const alert = await this.alertCtrl.create({
      header: "Eliminar trabajo",

      message: `¿Seguro que quieres eliminar el trabajo de ${
        job.client_name ?? "este cliente"
      }? Esta acción no se puede deshacer.`,

      buttons: [
        {
          text: "Cancelar",
          role: "cancel",
        },

        {
          text: "Eliminar",
          role: "destructive",

          handler: async () => {
            try {
              await this.supabase.deleteJob(job.id);

              this.showCreateModal = false;
              this.showDetailModal = false;

              await this.load();
            } catch (err) {
              await this.showError("No se pudo eliminar el trabajo", err);
            }
          },
        },
      ],
    });

    await alert.present();
  }
}
