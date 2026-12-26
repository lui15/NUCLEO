// Estilos comunes del rediseño del encargado (Jostin).
// Oscuro con naranja, pensado para el móvil. Solo se usa en las
// pantallas de encargado; no toca admin ni secretaría.
export const ENCARGADO_STYLES = `
  :host {
    --j-bg: #0a0a0a;
    --j-card: #141414;
    --j-border: #333333;
    --j-orange: #f97316;
    --j-muted: #a3a3a3;
    --j-soft: #d4d4d4;
    --j-green: #4ade80;
    display: block;
    height: 100%;
    background: var(--j-bg);
    color: #fff;
    font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  }
  ion-content {
    --background: var(--j-bg);
    --color: #fff;
  }
  .j-page {
    max-width: 560px;
    margin: 0 auto;
    padding: calc(14px + var(--t-safe-top, 0px)) max(18px, var(--t-safe-right, 0px))
      calc(28px + var(--t-safe-bottom, 0px)) max(18px, var(--t-safe-left, 0px));
  }
  .j-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
  }
  .j-zone small {
    display: block;
    font-size: 13px;
    color: var(--j-soft);
  }
  .j-zone strong {
    display: block;
    font-size: 17px;
    font-weight: 900;
  }
  .j-top-actions {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
  }
  /* Campana existente, en oscuro */
  .j-top-actions ::ng-deep app-notification-bell .bell-button {
    --background: #171717;
    --color: #fff;
    --border-radius: 999px;
    height: 42px;
    width: 42px;
    --padding-start: 0;
    --padding-end: 0;
  }
  .j-top-actions ::ng-deep app-notification-bell .bell-badge {
    background: var(--j-orange);
    color: #000;
    box-shadow: 0 0 0 2px var(--j-bg);
  }
  .j-avatar {
    width: 46px;
    height: 46px;
    border-radius: 999px;
    border: 0;
    background: #fb923c;
    color: #000;
    font: inherit;
    font-size: 16px;
    font-weight: 900;
    display: grid;
    place-items: center;
    text-decoration: none;
    flex-shrink: 0;
  }
  .j-hello {
    margin: 18px 0 0;
    font-size: 31px;
    font-weight: 900;
    line-height: 1.15;
    letter-spacing: -0.5px;
  }
  .j-hello .accent {
    color: var(--j-orange);
  }
  .j-section-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    margin: 24px 0 12px;
  }
  .j-section-head h2 {
    margin: 0;
    font-size: 19px;
    font-weight: 900;
  }
  .j-more {
    border: 0;
    background: transparent;
    padding: 6px 0;
    font: inherit;
    font-size: 13px;
    font-weight: 800;
    color: var(--j-orange);
    text-decoration: none;
    white-space: nowrap;
    cursor: pointer;
  }
  .j-empty {
    padding: 16px;
    border: 1px solid var(--j-border);
    border-radius: 15px;
    background: var(--j-card);
    color: var(--j-muted);
    font-size: 14px;
  }
  .j-error {
    margin-top: 16px;
    padding: 13px 15px;
    border-radius: 15px;
    background: rgba(239, 68, 68, 0.14);
    border: 1px solid rgba(239, 68, 68, 0.45);
    color: #fca5a5;
    font-size: 14px;
    font-weight: 600;
  }
  .j-skeleton {
    height: 120px;
    border-radius: 18px;
    background: #171717;
    margin-bottom: 12px;
    animation: jPulse 1.2s ease-in-out infinite;
  }
  @keyframes jPulse {
    0%, 100% { opacity: 0.55; }
    50% { opacity: 1; }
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
    text-decoration: none;
    flex-shrink: 0;
    cursor: pointer;
  }
  .j-foot-links {
    display: flex;
    gap: 10px;
    margin-top: 28px;
  }
  .j-foot-links a {
    flex: 1;
    text-align: center;
    padding: 13px 8px;
    border-radius: 14px;
    background: #171717;
    border: 1px solid var(--j-border);
    color: var(--j-soft);
    font-size: 13px;
    font-weight: 800;
    text-decoration: none;
  }
`;
