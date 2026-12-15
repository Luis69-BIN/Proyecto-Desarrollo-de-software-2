import { Component, OnInit, inject, signal } from '@angular/core';
import { Button } from 'primeng/button';
import { Card } from 'primeng/card';
import { Message } from 'primeng/message';
import { ProgressSpinner } from 'primeng/progressspinner';
import { Tag } from 'primeng/tag';
import {
  EstadoHabitacion,
  EstadoReserva,
  ReservaResponse,
  etiquetaEstadoHabitacion,
  etiquetaEstadoReserva,
  etiquetaTipo,
} from '../../core/models';
import {
  diaCorto,
  diaNumero,
  esFinDeSemana,
  esHoy,
  formatFecha,
} from '../../core/date.util';
import { CalendarioFacade } from '../../core/facades/calendario.facade';
import { ToastService } from '../../core/services/toast.service';
import { ModalComponent } from '../../shared/modal';
import { ReservaFormComponent } from '../reservas/reserva-form';

type SeveridadTag = 'success' | 'warn' | 'info' | 'secondary' | 'danger';

@Component({
  selector: 'app-calendario',
  imports: [Button, Card, Message, ProgressSpinner, Tag, ModalComponent, ReservaFormComponent],
  templateUrl: './calendario.html',
  styleUrl: './calendario.scss',
})
export class CalendarioComponent implements OnInit {
  private readonly facade = inject(CalendarioFacade);
  private readonly toast = inject(ToastService);

  readonly diaCorto = diaCorto;
  readonly diaNumero = diaNumero;
  readonly esFinDeSemana = esFinDeSemana;
  readonly esHoy = esHoy;
  readonly formatFecha = formatFecha;
  readonly etiquetaTipo = etiquetaTipo;
  readonly etiquetaEstadoHabitacion = etiquetaEstadoHabitacion;
  readonly etiquetaEstadoReserva = etiquetaEstadoReserva;

  readonly desde = this.facade.desde;
  readonly hasta = this.facade.hasta;
  readonly dias = this.facade.dias;
  readonly habitaciones = this.facade.habitaciones;
  readonly reservas = this.facade.reservas;
  readonly cargando = this.facade.cargando;
  readonly error = this.facade.error;
  readonly accionando = this.facade.accionando;
  readonly ocupadasHoy = this.facade.ocupadasHoy;

  readonly detalle = signal<ReservaResponse | null>(null);

  readonly formAbierto = signal(false);
  readonly formReserva = signal<ReservaResponse | null>(null);
  readonly formHabitacion = signal<number | null>(null);
  readonly formFecha = signal<string | null>(null);

  ngOnInit(): void {
    this.facade.cargar();
  }

  rangoTexto(): string {
    return this.facade.rangoTexto();
  }

  cargar(): void {
    this.facade.cargar();
  }

  moverRango(dias: number): void {
    this.facade.moverRango(dias);
  }

  irHoy(): void {
    this.facade.irHoy();
  }

  segmentos(habitacionId: number) {
    return this.facade.segmentos(habitacionId);
  }

  nuevaReserva(habitacionId: number, fecha: string): void {
    this.formReserva.set(null);
    this.formHabitacion.set(habitacionId);
    this.formFecha.set(fecha);
    this.formAbierto.set(true);
  }

  nuevaReservaLibre(): void {
    this.formReserva.set(null);
    this.formHabitacion.set(null);
    this.formFecha.set(null);
    this.formAbierto.set(true);
  }

  abrirDetalle(reserva: ReservaResponse): void {
    this.detalle.set(reserva);
  }

  editarReserva(reserva: ReservaResponse): void {
    this.detalle.set(null);
    this.formReserva.set(reserva);
    this.formHabitacion.set(null);
    this.formFecha.set(null);
    this.formAbierto.set(true);
  }

  cerrarFormulario(): void {
    this.formAbierto.set(false);
    this.formReserva.set(null);
    this.formHabitacion.set(null);
    this.formFecha.set(null);
  }

  alGuardarReserva(reserva: ReservaResponse): void {
    const editando = this.formReserva() !== null;
    this.cerrarFormulario();
    this.toast.exito(editando ? 'Reserva actualizada.' : `Reserva #${reserva.id} registrada.`);
    this.facade.cargar();
  }

  confirmar(reserva: ReservaResponse): void {
    this.detalle.set(null);
    this.facade.confirmar(reserva);
  }

  checkIn(reserva: ReservaResponse): void {
    this.detalle.set(null);
    this.facade.checkIn(reserva);
  }

  checkOut(reserva: ReservaResponse): void {
    if (!window.confirm('¿Registrar el check-out? La habitación pasará a limpieza.')) {
      return;
    }
    this.detalle.set(null);
    this.facade.checkOut(reserva);
  }

  cancelar(reserva: ReservaResponse): void {
    if (!window.confirm('¿Cancelar esta reserva? Esta acción no se puede deshacer.')) {
      return;
    }
    this.detalle.set(null);
    this.facade.cancelar(reserva);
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
