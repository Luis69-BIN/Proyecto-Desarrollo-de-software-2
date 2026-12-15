import { Injectable, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ActualizarReservaRequest,
  CrearReservaRequest,
  EstadoReserva,
  HabitacionResponse,
  HuespedResponse,
  ReservaResponse,
} from '../models';
import { mensajeDeError } from '../error.util';
import { HabitacionService } from '../services/habitacion.service';
import { HuespedService } from '../services/huesped.service';
import { ReservaService } from '../services/reserva.service';
import { ToastService } from '../services/toast.service';

@Injectable({ providedIn: 'root' })
export class ReservasFacade {
  private readonly reservaApi = inject(ReservaService);
  private readonly habitacionApi = inject(HabitacionService);
  private readonly huespedApi = inject(HuespedService);
  private readonly toast = inject(ToastService);

  readonly reservas = signal<ReservaResponse[]>([]);
  readonly habitaciones = signal<HabitacionResponse[]>([]);
  readonly cargando = signal(true);
  readonly error = signal('');
  readonly accionando = signal<number | null>(null);

  readonly filtroEstado = signal<EstadoReserva | ''>('');
  readonly filtroHabitacion = signal<number | 0>(0);

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.reservaApi
      .listar({
        estado: this.filtroEstado() || undefined,
        habitacionId: this.filtroHabitacion() || null,
      })
      .subscribe({
        next: (reservas) => {
          this.reservas.set(reservas);
          this.cargando.set(false);
        },
        error: (err) => {
          this.cargando.set(false);
          this.error.set(mensajeDeError(err, 'No se pudieron cargar las reservas.'));
        },
      });
  }

  cargarHabitaciones(): void {
    this.habitacionApi.listar().subscribe({
      next: (habitaciones) => this.habitaciones.set(habitaciones),
      error: () => this.habitaciones.set([]),
    });
  }

  /** Catálogo completo de habitaciones (formulario de reservas). */
  listarHabitaciones(): Observable<HabitacionResponse[]> {
    return this.habitacionApi.listar();
  }

  /** Habitaciones libres para un rango [inicio, fin). */
  habitacionesDisponibles(inicio: string, fin: string): Observable<HabitacionResponse[]> {
    return this.habitacionApi.disponibles(inicio, fin);
  }

  listarHuespedes(): Observable<HuespedResponse[]> {
    return this.huespedApi.listar();
  }

  crear(request: CrearReservaRequest): Observable<ReservaResponse> {
    return this.reservaApi.crear(request);
  }

  actualizar(id: number, request: ActualizarReservaRequest): Observable<ReservaResponse> {
    return this.reservaApi.actualizar(id, request);
  }

  cambiarFiltroEstado(valor: string): void {
    this.filtroEstado.set(valor as EstadoReserva | '');
    this.cargar();
  }

  cambiarFiltroHabitacion(valor: string): void {
    this.filtroHabitacion.set(Number(valor) || 0);
    this.cargar();
  }

  limpiarFiltros(): void {
    this.filtroEstado.set('');
    this.filtroHabitacion.set(0);
    this.cargar();
  }

  editable(reserva: ReservaResponse): boolean {
    return reserva.estado === 'CONFIRMADA' || reserva.estado === 'PENDIENTE_PAGO';
  }

  confirmar(reserva: ReservaResponse): void {
    this.ejecutar(reserva.id, this.reservaApi.confirmar(reserva.id), 'Reserva confirmada.');
  }

  checkIn(reserva: ReservaResponse): void {
    this.ejecutar(reserva.id, this.reservaApi.checkIn(reserva.id), 'Check-in registrado.');
  }

  checkOut(reserva: ReservaResponse): void {
    this.ejecutar(
      reserva.id,
      this.reservaApi.checkOut(reserva.id),
      'Check-out registrado. Habitación en limpieza.',
    );
  }

  cancelar(reserva: ReservaResponse): void {
    this.ejecutar(reserva.id, this.reservaApi.cancelar(reserva.id), 'Reserva cancelada.');
  }

  private ejecutar(id: number, peticion: Observable<ReservaResponse>, mensaje: string): void {
    this.accionando.set(id);
    peticion.subscribe({
      next: () => {
        this.accionando.set(null);
        this.toast.exito(mensaje);
        this.cargar();
      },
      error: (err) => {
        this.accionando.set(null);
        this.toast.error(mensajeDeError(err));
      },
    });
  }
}
