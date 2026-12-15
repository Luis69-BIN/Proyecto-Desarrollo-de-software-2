import { Component, OnInit, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from 'primeng/button';
import { Card } from 'primeng/card';
import { DatePicker } from 'primeng/datepicker';
import { Message } from 'primeng/message';
import { ProgressBar } from 'primeng/progressbar';
import { ProgressSpinner } from 'primeng/progressspinner';
import { TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { EstadoReserva, etiquetaEstadoReserva } from '../../core/models';
import { formatFecha, formatFechaHora, parseIso, toIso } from '../../core/date.util';
import { ReportesFacade } from '../../core/facades/reportes.facade';

type SeveridadTag = 'success' | 'warn' | 'info' | 'secondary' | 'danger';

@Component({
  selector: 'app-reportes',
  imports: [
    FormsModule,
    Button,
    Card,
    DatePicker,
    Message,
    ProgressBar,
    ProgressSpinner,
    TableModule,
    Tag,
  ],
  templateUrl: './reportes.html',
  styleUrl: './reportes.scss',
})
export class ReportesComponent implements OnInit {
  private readonly facade = inject(ReportesFacade);

  readonly etiquetaEstadoReserva = etiquetaEstadoReserva;
  readonly formatFecha = formatFecha;
  readonly formatFechaHora = formatFechaHora;

  readonly fechaInicio = this.facade.fechaInicio;
  readonly fechaFin = this.facade.fechaFin;
  readonly reporte = this.facade.reporte;
  readonly cargando = this.facade.cargando;
  readonly descargando = this.facade.descargando;
  readonly error = this.facade.error;

  /** Fechas Date para PrimeNG DatePicker (la facade conserva strings ISO). */
  readonly inicioDate = computed(() => {
    const valor = this.fechaInicio();
    return valor ? parseIso(valor) : null;
  });

  readonly finDate = computed(() => {
    const valor = this.fechaFin();
    return valor ? parseIso(valor) : null;
  });

  ngOnInit(): void {
    this.facade.calcular();
  }

  cambiarInicio(valor: string): void {
    this.facade.cambiarInicio(valor);
  }

  cambiarFin(valor: string): void {
    this.facade.cambiarFin(valor);
  }

  alCambiarInicio(fecha: Date | null): void {
    this.cambiarInicio(fecha ? toIso(fecha) : '');
  }

  alCambiarFin(fecha: Date | null): void {
    this.cambiarFin(fecha ? toIso(fecha) : '');
  }

  diasPeriodo(): number {
    return this.facade.diasPeriodo();
  }

  calcular(): void {
    this.facade.calcular();
  }

  descargar(): void {
    this.facade.descargar();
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
}
