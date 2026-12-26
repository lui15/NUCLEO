import { Injectable } from "@angular/core";
import { Capacitor } from "@capacitor/core";

import { environment } from "../../environments/environment";
import { SupabaseService } from "./supabase.service";

export type WebPushState =
  | "native" // app de Android/iPhone instalada: usa las notificaciones nativas
  | "unsupported" // este navegador no admite avisos
  | "install" // iPhone en Safari: hay que añadir Tramo a la pantalla de inicio
  | "prompt" // se puede activar (hay que pulsar un botón)
  | "granted" // activados en este dispositivo
  | "denied"; // bloqueados: se cambian en los ajustes del teléfono

// =====================================================
// AVISOS DE LA APP WEB (Web Push)
// =====================================================
// En iPhone sin App Store: se abre Tramo en Safari, se añade a la pantalla
// de inicio y, desde ese icono, se activan los avisos (iOS 16.4 o superior).
// La suscripción se guarda en device_tokens con plataforma "web" y la
// Edge Function send-push envía los avisos.
@Injectable({ providedIn: "root" })
export class WebPushService {
  constructor(private readonly supabase: SupabaseService) {}

  /** Registra el service worker (solo en navegador). */
  async registerWorker(): Promise<ServiceWorkerRegistration | null> {
    if (Capacitor.isNativePlatform() || !("serviceWorker" in navigator)) return null;
    try {
      return await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    } catch {
      return null;
    }
  }

  isIos(): boolean {
    const ua = navigator.userAgent;
    return /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  }

  /** ¿Se ha abierto desde el icono de la pantalla de inicio? */
  isStandalone(): boolean {
    return (
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (navigator as any).standalone === true
    );
  }

  state(): WebPushState {
    if (Capacitor.isNativePlatform()) return "native";
    const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    if (this.isIos() && !this.isStandalone()) return "install";
    if (!supported) return "unsupported";
    if (Notification.permission === "granted") return "granted";
    if (Notification.permission === "denied") return "denied";
    return "prompt";
  }

  /**
   * Pide permiso y suscribe este dispositivo. En iPhone tiene que llamarse
   * al pulsar un botón (Apple no deja pedirlo solo).
   */
  async enable(): Promise<WebPushState> {
    const profile = await this.supabase.getMyProfile().catch(() => null);
    if (profile?.role === "admin") return this.state();
    if (this.state() !== "prompt" && this.state() !== "granted") return this.state();

    const permission = await Notification.requestPermission();
    if (permission !== "granted") return this.state();

    await this.subscribe();
    return this.state();
  }

  /** Si ya hay permiso, se asegura de que la suscripción está guardada. */
  async refresh(): Promise<void> {
    if (this.state() === "granted") {
      await this.subscribe().catch(() => undefined);
    }
  }

  /** Elimina la suscripción Web Push si existe (por ejemplo, para admin). */
  async unsubscribe(): Promise<void> {
    if (Capacitor.isNativePlatform() || !("serviceWorker" in navigator)) return;
    try {
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) await sub.unsubscribe();
    } catch {
      // Ignorar si no hay suscripción o el navegador bloquea el acceso
    }
  }

  private async subscribe(): Promise<void> {
    const reg = (await navigator.serviceWorker.getRegistration("/")) ?? (await this.registerWorker());
    if (!reg) throw new Error("No se pudo preparar el servicio de avisos.");
    await navigator.serviceWorker.ready;

    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.keyBytes(environment.vapidPublicKey),
      });
    }

    const { error } = await this.supabase.supabase.rpc("registrar_token", {
      p_token: JSON.stringify(sub.toJSON()),
      p_plataforma: "web",
    });
    if (error) throw error;
  }

  private keyBytes(b64url: string): Uint8Array {
    const pad = "=".repeat((4 - (b64url.length % 4)) % 4);
    const raw = atob((b64url + pad).replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(raw, (c) => c.charCodeAt(0));
  }
}
