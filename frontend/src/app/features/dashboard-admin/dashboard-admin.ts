import { Component, OnInit, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { Card } from 'primeng/card';
import { ProgressBar } from 'primeng/progressbar';
import { ProgressSpinner } from 'primeng/progressspinner';
import { Tag } from 'primeng/tag';
import {
  ESTADOS_HABITACION,
  EstadoHabitacion,
  EstadoReserva,
  etiquetaEstadoReserva,
  etiquetaTipo,
} from '../../core/models';
import { formatFecha, todayIso, diaCorto, diaNumero } from '../../core/date.util';
import { AuthService } from '../../core/auth/auth.service';
import { HabitacionesFacade } from '../../core/facades/habitaciones.facade';
import { ReportesFacade } from '../../core/facades/reportes.facade';
import { ReservasFacade } from '../../core/facades/reservas.facade';

type SeveridadTag = 'success' | 'warn' | 'info' | 'secondary' | 'danger';

/**
 * Panel del Administrador con datos reales del sistema: ocupación e ingresos
 * del mes en curso (ReportesFacade), reservas y habitaciones (facades).
 */
@Component({
  selector: 'app-dashboard-admin',
  imports: [RouterLink, Button, Card, ProgressBar, ProgressSpinner, Tag],
  templateUrl: './dashboard-admin.html',
  styleUrl: './dashboard-admin.scss',
})
export class DashboardAdminComponent implements OnInit {
  private readonly reportesFacade = inject(ReportesFacade);
  private readonly reservasFacade = inject(ReservasFacade);
  private readonly habitacionesFacade = inject(HabitacionesFacade);
  readonly auth = inject(AuthService);

  readonly etiquetaTipo = etiquetaTipo;
  readonly etiquetaEstadoReserva = etiquetaEstadoReserva;
  readonly formatFecha = formatFecha;

  readonly hoy = todayIso();
  readonly fechaHoy = `${diaCorto(this.hoy)} ${diaNumero(this.hoy)} · ${formatFecha(this.hoy)}`;

  readonly reporte = this.reportesFacade.reporte;
  readonly reservas = this.reservasFacade.reservas;
  readonly habitaciones = this.habitacionesFacade.habitaciones;

  readonly cargando = computed(
    () =>
      this.reportesFacade.cargando() ||
      this.reservasFacade.cargando() ||
      this.habitacionesFacade.cargando(),
  );

  readonly ocupacionMes = computed(() => this.reporte()?.porcentajeOcupacion ?? 0);
  readonly ingresosMes = computed(() => this.reporte()?.ingresosTotales ?? 0);

  readonly habitacionesDisponibles = computed(
    () => this.habitaciones().filter((h) => h.estado === 'DISPONIBLE').length,
  );

  readonly enCasa = computed(
    () => this.reservas().filter((r) => r.estado === 'CHECK_IN').length,
  );

  readonly llegadasHoy = computed(
    () =>
      this.reservas().filter((r) => r.fechaInicio === this.hoy && r.estado !== 'CANCELADA')
        .length,
  );

  readonly salidasHoy = computed(
    () =>
      this.reservas().filter(
        (r) => r.fechaFin === this.hoy && (r.estado === 'CHECK_IN' || r.estado === 'CONFIRMADA'),
      ).length,
  );

  readonly proximasLlegadas = computed(() =>
    [...this.reservas()]
      .filter(
        (r) =>
          r.fechaInicio >= this.hoy &&
          (r.estado === 'CONFIRMADA' || r.estado === 'PENDIENTE_PAGO'),
      )
      .sort((a, b) => a.fechaInicio.localeCompare(b.fechaInicio) || a.id - b.id)
      .slice(0, 6),
  );

  readonly conteoPorEstado = computed(() =>
    ESTADOS_HABITACION.map((e) => ({
      etiqueta: e.etiqueta,
      valor: e.valor,
      cantidad: this.habitaciones().filter((h) => h.estado === e.valor).length,
    })),
  );

  ngOnInit(): void {
    this.actualizar();
  }

  actualizar(): void {
    this.reportesFacade.calcular();
    this.reservasFacade.cargar();
    this.habitacionesFacade.cargar();
  }

  severidadReserva(estado: EstadoReserva): SeveridadTag {
    switch (estado) {
      case 'CONFIRMADA':
        return 'success';
      case 'PENDIENTE_PAGO':
        return 'warn';
      case 'CHECK_IN':
        return 'info';
      case 'CHECK_OUT':
        return 'secondary';
      default:
        return 'danger';
    }
  }

  severidadHabitacion(estado: EstadoHabitacion): SeveridadTag {
    switch (estado) {
      case 'DISPONIBLE':
        return 'success';
      case 'OCUPADA':
        return 'danger';
      case 'LIMPIEZA':
        return 'info';
      default:
        return 'warn';
    }
  }
}
