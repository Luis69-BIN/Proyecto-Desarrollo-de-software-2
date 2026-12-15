import { Injectable, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { HuespedRequest, HuespedResponse } from '../models';
import { mensajeDeError } from '../error.util';
import { HuespedService } from '../services/huesped.service';
import { ToastService } from '../services/toast.service';

@Injectable({ providedIn: 'root' })
export class HuespedesFacade {
  private readonly api = inject(HuespedService);
  private readonly toast = inject(ToastService);

  readonly huespedes = signal<HuespedResponse[]>([]);
  readonly cargando = signal(true);
  readonly error = signal('');
  readonly busqueda = signal('');
  readonly accionando = signal<number | null>(null);

  private temporizador: number | undefined;

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.api.listar(this.busqueda()).subscribe({
      next: (huespedes) => {
        this.huespedes.set(huespedes);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(mensajeDeError(err, 'No se pudieron cargar los huéspedes.'));
      },
    });
  }

  crear(request: HuespedRequest): Observable<HuespedResponse> {
    return this.api.crear(request);
  }

  actualizar(id: number, request: HuespedRequest): Observable<HuespedResponse> {
    return this.api.actualizar(id, request);
  }

  buscar(valor: string): void {
    this.busqueda.set(valor);
    window.clearTimeout(this.temporizador);
    this.temporizador = window.setTimeout(() => this.cargar(), 320);
  }

  limpiarBusqueda(): void {
    this.busqueda.set('');
    window.clearTimeout(this.temporizador);
    this.cargar();
  }

  eliminar(huesped: HuespedResponse): void {
    this.accionando.set(huesped.id);
    this.api.eliminar(huesped.id).subscribe({
      next: () => {
        this.accionando.set(null);
        this.huespedes.update((lista) => lista.filter((item) => item.id !== huesped.id));
        this.toast.exito('Huésped eliminado.');
      },
      error: (err) => {
        this.accionando.set(null);
        this.toast.error(mensajeDeError(err));
      },
    });
  }
}
