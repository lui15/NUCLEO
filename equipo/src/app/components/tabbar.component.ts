import { Component, Input, OnInit } from "@angular/core";
import { NgFor } from "@angular/common";
import { Router, RouterLink, RouterLinkActive } from "@angular/router";
import { IonFooter, IonIcon } from "@ionic/angular/standalone";
import { addIcons } from "ionicons";
import {
  homeOutline,
  home,
  briefcaseOutline,
  briefcase,
  peopleOutline,
  people,
  walletOutline,
  wallet,
  timeOutline,
  time,
  cashOutline,
  cash,
} from "ionicons/icons";

export interface TabItem {
  label: string;
  route: string;
  icon: string;
}

// Pestañas de cada zona. La barra elige la lista según la URL
// (/admin, /secretaria o /employee), así hay un solo componente.
export const TABS: Record<"admin" | "secretaria" | "employee", TabItem[]> = {
  admin: [
    { label: "Inicio", route: "/admin/inicio", icon: "home" },
    { label: "Trabajos", route: "/admin/trabajos", icon: "briefcase" },
    { label: "Equipo", route: "/admin/colaboradores", icon: "people" },
    { label: "Finanzas", route: "/admin/finanzas", icon: "wallet" },
    { label: "Historial", route: "/admin/historial", icon: "time" },
  ],
  secretaria: [
    { label: "Inicio", route: "/secretaria/inicio", icon: "home" },
    { label: "Trabajos", route: "/secretaria/trabajos", icon: "briefcase" },
    { label: "Equipo", route: "/secretaria/equipo", icon: "people" },
    { label: "Finanzas", route: "/secretaria/finanzas", icon: "wallet" },
    { label: "Mi dinero", route: "/secretaria/mi-dinero", icon: "cash" },
  ],
  employee: [
    { label: "Inicio", route: "/employee/inicio", icon: "home" },
    { label: "Trabajos", route: "/employee/trabajos", icon: "briefcase" },
    { label: "Mi dinero", route: "/employee/finanzas", icon: "wallet" },
  ],
};

export function tabsForUrl(url: string): TabItem[] {
  if (url.startsWith("/secretaria")) return TABS.secretaria;
  if (url.startsWith("/employee")) return TABS.employee;
  return TABS.admin;
}

// =====================================================
// BARRA INFERIOR ÚNICA (todos los roles)
// =====================================================
// Sin [items], usa las pestañas de la zona de la URL actual.
@Component({
  selector: "app-tabbar",
  standalone: true,
  imports: [NgFor, RouterLink, RouterLinkActive, IonFooter, IonIcon],
  template: `
    <ion-footer class="tb-footer ion-no-border">
      <nav class="tb-bar">
        <div class="tb-brand">
          <img src="assets/logo/tramo-mark.svg" alt="" width="36" height="36" />
          <span>Tramo</span>
        </div>
        <a
          *ngFor="let t of items"
          class="tb-item"
          [routerLink]="t.route"
          routerLinkActive="tb-active"
          #rla="routerLinkActive"
        >
          <span class="tb-pill">
            <ion-icon [name]="rla.isActive ? t.icon : t.icon + '-outline'"></ion-icon>
            <span class="tb-label">{{ t.label }}</span>
          </span>
        </a>
      </nav>
    </ion-footer>
  `,
  styles: [
    `
      /* La barra se coloca sola: fija abajo en el móvil y a la izquierda
         en el ordenador. Ninguna pantalla debe cambiar su posición. */
      :host {
        display: block;
        position: fixed;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 50;
        pointer-events: none;
      }
      .tb-bar {
        pointer-events: auto;
      }
      /* ---------- Móvil: barra flotante ---------- */
      .tb-footer {
        background: transparent;
        padding: 0 max(12px, var(--t-safe-right)) calc(10px + var(--t-safe-bottom)) max(12px, var(--t-safe-left));
      }
      .tb-bar {
        display: flex;
        align-items: center;
        gap: 4px;
        max-width: 560px;
        margin: 0 auto;
        padding: 6px;
        border-radius: 999px;
        background: color-mix(in srgb, var(--t-surface) 88%, transparent);
        -webkit-backdrop-filter: saturate(180%) blur(18px);
        backdrop-filter: saturate(180%) blur(18px);
        border: 1px solid var(--t-border);
        box-shadow: 0 10px 30px rgba(15, 23, 42, 0.12);
      }
      .tb-brand {
        display: none;
      }
      .tb-item {
        flex: 1 1 0;
        min-width: 0;
        display: flex;
        justify-content: center;
        text-decoration: none;
        color: var(--t-muted);
        -webkit-tap-highlight-color: transparent;
      }
      .tb-pill {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;
        width: 100%;
        min-height: 50px;
        border-radius: 999px;
        transition: background 0.2s ease, color 0.2s ease, transform 0.12s ease;
      }
      .tb-item:active .tb-pill {
        transform: scale(0.94);
      }
      .tb-pill ion-icon {
        font-size: 22px;
      }
      .tb-label {
        font-size: 10.5px;
        font-weight: 700;
        white-space: nowrap;
      }
      .tb-active {
        color: var(--t-on-ink);
      }
      .tb-active .tb-pill {
        background: var(--t-ink);
      }
      .tb-active .tb-label {
        font-weight: 800;
      }

      /* ---------- Ordenador: menú lateral ---------- */
      @media (min-width: 1024px) {
        :host {
          position: fixed;
          top: 0;
          bottom: 0;
          left: 0;
          right: auto;
          width: 248px;
          z-index: 50;
        }
        .tb-footer {
          height: 100%;
          padding: 16px 0 16px 16px;
        }
        .tb-bar {
          height: 100%;
          flex-direction: column;
          align-items: stretch;
          justify-content: flex-start;
          gap: 6px;
          padding: 20px 14px;
          border-radius: 28px;
          box-shadow: var(--t-shadow);
          background: var(--t-surface);
        }
        .tb-brand {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 4px 10px 22px;
          font-size: 20px;
          font-weight: 900;
          letter-spacing: -0.5px;
          color: var(--t-text);
        }
        .tb-brand img {
          border-radius: 11px;
        }
        .tb-item {
          flex: 0 0 auto;
          justify-content: stretch;
        }
        .tb-pill {
          flex-direction: row;
          justify-content: flex-start;
          gap: 12px;
          min-height: 48px;
          padding: 0 16px;
          border-radius: 16px;
        }
        .tb-item:not(.tb-active):hover .tb-pill {
          background: var(--t-surface-2);
          color: var(--t-text);
        }
        .tb-pill ion-icon {
          font-size: 20px;
        }
        .tb-label {
          font-size: 14px;
          font-weight: 700;
        }
      }
    `,
  ],
})
export class TabbarComponent implements OnInit {
  @Input() items: TabItem[] = [];

  constructor(private readonly router: Router) {
    addIcons({
      "home-outline": homeOutline,
      home,
      "briefcase-outline": briefcaseOutline,
      briefcase,
      "people-outline": peopleOutline,
      people,
      "wallet-outline": walletOutline,
      wallet,
      "time-outline": timeOutline,
      time,
      "cash-outline": cashOutline,
      cash,
    });
  }

  ngOnInit() {
    if (!this.items.length) {
      this.items = tabsForUrl(this.router.url);
    }
  }
}
