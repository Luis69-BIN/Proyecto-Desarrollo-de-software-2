import { Injectable, inject, signal } from '@angular/core';
import { ReporteOcupacionResponse } from '../models';
import { diffDays, finDeMes, inicioDeMes } from '../date.util';
import { mensajeDeError } from '../error.util';
import { ReporteService } from '../services/reporte.service';
import { ToastService } from '../services/toast.service';

@Injectable({ providedIn: 'root' })
export class ReportesFacade {
  private readonly api = inject(ReporteService);
  private readonly toast = inject(ToastService);

  readonly fechaInicio = signal(inicioDeMes());
  readonly fechaFin = signal(finDeMes());
  readonly reporte = signal<ReporteOcupacionResponse | null>(null);
  readonly cargando = signal(false);
  readonly descargando = signal(false);
  readonly error = signal('');

  cambiarInicio(valor: string): void {
    this.fechaInicio.set(valor);
  }

  cambiarFin(valor: string): void {
    this.fechaFin.set(valor);
  }

  diasPeriodo(): number {
    const desde = this.fechaInicio();
    const hasta = this.fechaFin();
    if (!desde || !hasta || hasta < desde) {
      return 0;
    }
    return diffDays(desde, hasta) + 1;
  }

  calcular(): void {
    this.error.set('');
    const desde = this.fechaInicio();
    const hasta = this.fechaFin();

    if (!desde || !hasta) {
      this.error.set('Selecciona el rango de fechas.');
      return;
    }

    if (hasta < desde) {
      this.error.set('La fecha final debe ser igual o posterior a la inicial.');
      return;
    }

    this.cargando.set(true);
    this.api.calcular(desde, hasta).subscribe({
      next: (reporte) => {
        this.reporte.set(reporte);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(mensajeDeError(err, 'No se pudo generar el reporte de ocupación.'));
      },
    });
  }

  descargar(): void {
    if (!this.reporte()) {
      this.toast.info('Calcula el reporte antes de descargarlo.');
      return;
    }

    this.descargando.set(true);
    this.api.descargarPdf(this.fechaInicio(), this.fechaFin()).subscribe({
      next: ({ blob, nombre }) => {
        this.descargando.set(false);
        const url = URL.createObjectURL(blob);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = nombre;
        document.body.appendChild(enlace);
        enlace.click();
        enlace.remove();
        URL.revokeObjectURL(url);
        this.toast.exito('Reporte PDF descargado.');
      },
      error: (err) => {
        this.descargando.set(false);
        this.toast.error(mensajeDeError(err, 'No se pudo descargar el reporte.'));
      },
    });
  }
}
