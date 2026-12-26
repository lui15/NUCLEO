import { Component, Input, OnInit } from "@angular/core";
import { NgIf } from "@angular/common";
import { IonIcon } from "@ionic/angular/standalone";
import { addIcons } from "ionicons";
import { notificationsOutline, shareOutline, addCircleOutline, closeOutline, checkmarkCircleOutline } from "ionicons/icons";

import { WebPushService, WebPushState } from "../services/web-push.service";

// =====================================================
// TARJETA "INSTALA TRAMO / ACTIVA LOS AVISOS" (solo app web)
// =====================================================
// - iPhone en Safari: cómo añadir Tramo a la pantalla de inicio.
// - Navegador o app web instalada sin permiso: botón para activar avisos.
// - En la app nativa, o con los avisos ya activos, no se muestra
//   (salvo en Ajustes, con [always]="true", que enseña el estado).
@Component({
  selector: "app-web-push-card",
  standalone: true,
  imports: [NgIf, IonIcon],
  template: `
    <ng-container *ngIf="visible">
      <!-- iPhone en Safari: instalar -->
      <section class="wp wp-install" *ngIf="state === 'install'">
        <div class="wp-icon"><ion-icon name="add-circle-outline"></ion-icon></div>
        <div class="wp-text">
          <strong>Instala Tramo en tu iPhone</strong>
          <span>
            Toca <b>Compartir</b> <ion-icon name="share-outline"></ion-icon> abajo en Safari y luego
            <b>«Añadir a pantalla de inicio»</b>. Ábrela desde ese icono para recibir avisos.
          </span>
        </div>
        <button type="button" class="wp-x" *ngIf="!always" (click)="dismiss()" aria-label="Cerrar">
          <ion-icon name="close-outline"></ion-icon>
        </button>
      </section>

      <!-- Se pueden activar -->
      <section class="wp" *ngIf="state === 'prompt'">
        <div class="wp-icon"><ion-icon name="notifications-outline"></ion-icon></div>
        <div class="wp-text">
          <strong>Activa los avisos</strong>
          <span>Te avisamos de trabajos nuevos, cambios y del recordatorio del día antes.</span>
        </div>
        <button type="button" class="wp-btn" (click)="enable()" [disabled]="busy">
          {{ busy ? "Activando…" : "Activar" }}
        </button>
      </section>

      <!-- Estado (solo en Ajustes) -->
      <section class="wp wp-ok" *ngIf="always && state === 'granted'">
        <div class="wp-icon"><ion-icon name="checkmark-circle-outline"></ion-icon></div>
        <div class="wp-text">
          <strong>Avisos activados en este dispositivo</strong>
          <span>Te llegarán aunque la app esté cerrada.</span>
        </div>
      </section>
      <section class="wp wp-warn" *ngIf="always && state === 'denied'">
        <div class="wp-icon"><ion-icon name="notifications-outline"></ion-icon></div>
        <div class="wp-text">
          <strong>Avisos bloqueados</strong>
          <span>Actívalos en los ajustes del teléfono: Ajustes › Notificaciones › Tramo.</span>
        </div>
      </section>
      <section class="wp wp-warn" *ngIf="always && state === 'unsupported'">
        <div class="wp-icon"><ion-icon name="notifications-outline"></ion-icon></div>
        <div class="wp-text">
          <strong>Este navegador no admite avisos</strong>
          <span>En iPhone hace falta iOS 16.4 o superior y abrir Tramo desde el icono de inicio.</span>
        </div>
      </section>

      <p class="wp-error" *ngIf="error">{{ error }}</p>
    </ng-container>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .wp {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 14px 14px 14px 16px;
        margin-bottom: var(--t-gap, 12px);
        border-radius: var(--t-radius-lg, 24px);
        background: var(--t-surface);
        box-shadow: var(--t-shadow);
        color: var(--t-text);
      }
      .wp-icon {
        flex: 0 0 42px;
        height: 42px;
        border-radius: 14px;
        display: grid;
        place-items: center;
        font-size: 22px;
        background: var(--t-primary-soft);
        color: var(--t-primary);
      }
      .wp-ok .wp-icon {
        background: var(--t-success-soft);
        color: var(--t-success);
      }
      .wp-warn .wp-icon {
        background: var(--t-warning-soft);
        color: var(--t-warning);
      }
      .wp-text {
        flex: 1;
        min-width: 0;
      }
      .wp-text strong {
        display: block;
        font-size: 15px;
        font-weight: 800;
      }
      .wp-text span {
        display: block;
        margin-top: 2px;
        font-size: 13px;
        line-height: 1.4;
        color: var(--t-muted);
      }
      .wp-text span ion-icon {
        vertical-align: -2px;
        color: var(--t-primary);
      }
      .wp-btn {
        flex-shrink: 0;
        min-height: 40px;
        padding: 0 16px;
        border: 0;
        border-radius: 999px;
        background: var(--t-ink);
        color: var(--t-on-ink);
        font: inherit;
        font-size: 14px;
        font-weight: 800;
        cursor: pointer;
      }
      .wp-btn:disabled {
        opacity: 0.6;
      }
      .wp-x {
        align-self: flex-start;
        width: 32px;
        height: 32px;
        flex-shrink: 0;
        border: 0;
        border-radius: 999px;
        background: var(--t-surface-2);
        color: var(--t-muted);
        display: grid;
        place-items: center;
        font-size: 18px;
      }
      .wp-error {
        margin: -4px 4px 12px;
        font-size: 13px;
        color: var(--t-danger);
      }
    `,
  ],
})
export class WebPushCardComponent implements OnInit {
  /** En Ajustes se muestra siempre (también el estado). */
  @Input() always = false;

  state: WebPushState = "native";
  busy = false;
  error = "";

  private static readonly HIDE_KEY = "tramo_install_hint_hidden";

  constructor(private readonly webPush: WebPushService) {
    addIcons({ notificationsOutline, shareOutline, addCircleOutline, closeOutline, checkmarkCircleOutline });
  }

  ngOnInit() {
    this.state = this.webPush.state();
  }

  get visible(): boolean {
    if (this.state === "native") return false;
    if (this.always) return true;
    if (this.state === "install") return localStorage.getItem(WebPushCardComponent.HIDE_KEY) !== "1";
    return this.state === "prompt";
  }

  async enable() {
    this.busy = true;
    this.error = "";
    try {
      this.state = await this.webPush.enable();
      if (this.state === "denied") {
        this.error = "Has bloqueado los avisos. Puedes activarlos en los ajustes del teléfono.";
      }
    } catch (e: any) {
      this.error = e?.message || "No se pudieron activar los avisos.";
    } finally {
      this.busy = false;
    }
  }

  dismiss() {
    localStorage.setItem(WebPushCardComponent.HIDE_KEY, "1");
    this.state = "granted"; // oculta la tarjeta en esta pantalla
  }
}
