import { Injectable, computed, inject, signal } from '@angular/core';
import { HabitacionResponse, ReservaResponse } from '../models';
import {
  addDays,
  diffDays,
  eachDay,
  nombreMes,
  rangoPorDefecto,
  todayIso,
} from '../date.util';
import { mensajeDeError } from '../error.util';
import { ReservaService } from '../services/reserva.service';
import { ToastService } from '../services/toast.service';

export interface Segmento {
  reserva: ReservaResponse;
  izquierda: number;
  ancho: number;
}

@Injectable({ providedIn: 'root' })
export class CalendarioFacade {
  private readonly api = inject(ReservaService);
  private readonly toast = inject(ToastService);

  private readonly inicial = rangoPorDefecto(14);

  readonly desde = signal(this.inicial.desde);
  readonly hasta = signal(this.inicial.hasta);
  readonly dias = computed(() => eachDay(this.desde(), this.hasta()));

  readonly habitaciones = signal<HabitacionResponse[]>([]);
  readonly reservas = signal<ReservaResponse[]>([]);
  readonly cargando = signal(true);
  readonly error = signal('');
  readonly accionando = signal(false);

  readonly ocupadasHoy = computed(() => {
    const hoy = todayIso();
    return this.reservas().filter(
      (reserva) =>
        (reserva.estado === 'CONFIRMADA' ||
          reserva.estado === 'PENDIENTE_PAGO' ||
          reserva.estado === 'CHECK_IN') &&
        reserva.fechaInicio <= hoy &&
        reserva.fechaFin > hoy,
    ).length;
  });

  rangoTexto(): string {
    const inicio = nombreMes(this.desde());
    const fin = nombreMes(addDays(this.hasta(), -1));
    return inicio === fin ? inicio : `${inicio} — ${fin}`;
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.api.calendario(this.desde(), this.hasta()).subscribe({
      next: (calendario) => {
        this.habitaciones.set(calendario.habitaciones);
        this.reservas.set(calendario.reservas);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(mensajeDeError(err, 'No se pudo cargar el calendario.'));
      },
    });
  }

  moverRango(dias: number): void {
    const totalDias = this.dias().length;
    const nuevoDesde = addDays(this.desde(), dias);
    this.desde.set(nuevoDesde);
    this.hasta.set(addDays(nuevoDesde, totalDias));
    this.cargar();
  }

  irHoy(): void {
    const rango = rangoPorDefecto(this.dias().length || 14);
    this.desde.set(rango.desde);
    this.hasta.set(rango.hasta);
    this.cargar();
  }

  segmentos(habitacionId: number): Segmento[] {
    const desde = this.desde();
    const hasta = this.hasta();
    const totalDias = this.dias().length;
    if (totalDias === 0) {
      return [];
    }

    return this.reservas()
      .filter(
        (reserva) =>
          reserva.habitacion.id === habitacionId &&
          reserva.estado !== 'CANCELADA' &&
          reserva.fechaInicio < hasta &&
          reserva.fechaFin > desde,
      )
      .map((reserva) => {
        const inicio = reserva.fechaInicio < desde ? desde : reserva.fechaInicio;
        const fin = reserva.fechaFin > hasta ? hasta : reserva.fechaFin;
        const indice = diffDays(desde, inicio);
        const span = diffDays(inicio, fin);
        return {
          reserva,
          izquierda: (indice / totalDias) * 100,
          ancho: (span / totalDias) * 100,
        };
      });
  }

  confirmar(reserva: ReservaResponse): void {
    this.ejecutar(this.api.confirmar(reserva.id), 'Reserva confirmada.');
  }

  checkIn(reserva: ReservaResponse): void {
    this.ejecutar(this.api.checkIn(reserva.id), 'Check-in registrado.');
  }

  checkOut(reserva: ReservaResponse): void {
    this.ejecutar(this.api.checkOut(reserva.id), 'Check-out registrado. Habitación en limpieza.');
  }

  cancelar(reserva: ReservaResponse): void {
    this.ejecutar(this.api.cancelar(reserva.id), 'Reserva cancelada.');
  }

  private ejecutar(peticion: ReturnType<ReservaService['confirmar']>, mensaje: string): void {
    this.accionando.set(true);
    peticion.subscribe({
      next: () => {
        this.accionando.set(false);
        this.toast.exito(mensaje);
        this.cargar();
      },
      error: (err) => {
        this.accionando.set(false);
        this.toast.error(mensajeDeError(err));
      },
    });
  }
}
