import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import {
  EstadoHabitacion,
  HabitacionRequest,
  HabitacionResponse,
  etiquetaEstadoHabitacion,
} from '../models';
import { mensajeDeError } from '../error.util';
import { HabitacionService } from '../services/habitacion.service';
import { ToastService } from '../services/toast.service';

/**
 * Lógica de negocio de habitaciones: estado, filtros y acciones.
 * La vista solo lee señales y dispara métodos.
 */
@Injectable({ providedIn: 'root' })
export class HabitacionesFacade {
  private readonly api = inject(HabitacionService);
  private readonly toast = inject(ToastService);

  readonly habitaciones = signal<HabitacionResponse[]>([]);
  readonly cargando = signal(true);
  readonly error = signal('');
  readonly accionando = signal<number | null>(null);
  readonly filtroEstado = signal<EstadoHabitacion | ''>('');

  readonly disponibles = computed(
    () => this.habitaciones().filter((h) => h.estado === 'DISPONIBLE').length,
  );

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.api.listar(this.filtroEstado() || undefined).subscribe({
      next: (habitaciones) => {
        this.habitaciones.set(habitaciones);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(mensajeDeError(err, 'No se pudieron cargar las habitaciones.'));
      },
    });
  }

  crear(request: HabitacionRequest): Observable<HabitacionResponse> {
    return this.api.crear(request);
  }

  actualizar(id: number, request: HabitacionRequest): Observable<HabitacionResponse> {
    return this.api.actualizar(id, request);
  }

  cambiarFiltro(valor: string): void {
    this.filtroEstado.set(valor as EstadoHabitacion | '');
    this.cargar();
  }

  cambiarEstado(habitacion: HabitacionResponse, valor: string): void {
    const estado = valor as EstadoHabitacion;
    if (estado === habitacion.estado) {
      return;
    }

    this.accionando.set(habitacion.id);
    this.api.cambiarEstado(habitacion.id, estado).subscribe({
      next: (actualizada) => {
        this.accionando.set(null);
        this.habitaciones.update((lista) =>
          lista.map((item) => (item.id === actualizada.id ? actualizada : item)),
        );
        this.toast.exito(
          `Habitación ${actualizada.numero}: ${etiquetaEstadoHabitacion(actualizada.estado).toLowerCase()}.`,
        );
      },
      error: (err) => {
        this.accionando.set(null);
        this.toast.error(mensajeDeError(err));
        this.cargar();
      },
    });
  }

  eliminar(habitacion: HabitacionResponse): void {
    this.accionando.set(habitacion.id);
    this.api.eliminar(habitacion.id).subscribe({
      next: () => {
        this.accionando.set(null);
        this.habitaciones.update((lista) => lista.filter((item) => item.id !== habitacion.id));
        this.toast.exito(`Habitación ${habitacion.numero} eliminada.`);
      },
      error: (err) => {
        this.accionando.set(null);
        this.toast.error(mensajeDeError(err));
      },
    });
  }
}
