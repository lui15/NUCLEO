import { Component } from "@angular/core";
import { CommonModule } from "@angular/common";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { IonContent, IonRefresher, IonRefresherContent } from "@ionic/angular/standalone";

import { EncargadoJob, SupabaseService } from "../../services/supabase.service";
import { EncargadoJobDetailComponent } from "./encargado-job-detail.component";
import { ENCARGADO_STYLES } from "./encargado.styles";

// =====================================================================
// ENLACE DIRECTO A UN TRABAJO DEL ENCARGADO
// /employee/trabajo/:id abre directamente la ficha de ese trabajo
// (es el link que se manda en los avisos). Si el trabajo no consta
// entre los suyos, se avisa y se vuelve al inicio, sin enseñar
// datos de nadie.
// =====================================================================
@Component({
  selector: "app-encargado-trabajo",
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    IonContent,
    IonRefresher,
    IonRefresherContent,
    EncargadoJobDetailComponent,
  ],
  template: `
    <ion-content>
      <ion-refresher slot="fixed" (ionRefresh)="refresh($event)">
        <ion-refresher-content></ion-refresher-content>
      </ion-refresher>

      <div class="j-page" *ngIf="!job">
        <div class="j-skeleton" *ngIf="loading"></div>
        <ng-container *ngIf="!loading">
          <div class="j-empty">{{ message }}</div>
          <nav class="j-foot-links">
            <a routerLink="/employee/inicio">Ir a mis trabajos</a>
          </nav>
        </ng-container>
      </div>
    </ion-content>

    <app-encargado-job-detail
      [job]="job"
      [myId]="myId"
      (closed)="back()"
      (saved)="afterSaved()"
    ></app-encargado-job-detail>
  `,
  styles: [ENCARGADO_STYLES],
})
export class EncargadoTrabajoPage {
  job: EncargadoJob | null = null;
  myId = "";
  loading = true;
  message = "";

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly supabase: SupabaseService,
  ) {}

  async ionViewWillEnter() {
    await this.load();
  }

  async refresh(event: any) {
    await this.load();
    event?.target?.complete?.();
  }

  back() {
    this.job = null;
    void this.router.navigateByUrl("/employee/inicio");
  }

  async afterSaved() {
    await this.load();
  }

  async load() {
    this.loading = true;
    this.message = "";
    const id = this.route.snapshot.paramMap.get("id") || "";
    try {
      const [job, profile, user] = await Promise.all([
        this.findJob(id),
        this.supabase.getMyProfile().catch(() => null),
        this.supabase.getCurrentUser().catch(() => null),
      ]);
      this.myId = user?.id ?? profile?.id ?? "";
      this.job = job;
      if (!job) {
        this.message =
          "Este trabajo no consta entre los tuyos. Puede que ya no exista o que lo lleve otra persona.";
      }
    } catch (e: any) {
      this.job = null;
      this.message = e?.message || "No se pudo cargar el trabajo.";
    } finally {
      this.loading = false;
    }
  }

  /**
   * La vista del encargado carga los trabajos por mes
   * (encargado_trabajos): se busca el id en el mes actual y en los
   * de alrededor, que es donde caen los avisos. Solo devuelve el
   * trabajo si consta entre los visibles para el encargado.
   */
  private async findJob(id: string): Promise<EncargadoJob | null> {
    if (!id) return null;
    const now = new Date();
    for (const delta of [0, 1, -1, 2, -2]) {
      const d = new Date(now.getFullYear(), now.getMonth() + delta, 1);
      const jobs = await this.supabase.getEncargadoJobs(d.getFullYear(), d.getMonth() + 1);
      const found = jobs.find((j) => j.id === id);
      if (found) return found;
    }
    return null;
  }
}
