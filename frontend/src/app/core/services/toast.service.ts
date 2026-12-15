import { Injectable, inject, signal } from '@angular/core';
import { MessageService } from 'primeng/api';

export type ToastTipo = 'exito' | 'error' | 'info';

export interface Toast {
  id: number;
  tipo: ToastTipo;
  texto: string;
}

const RESUMEN: Record<ToastTipo, string> = {
  exito: 'Listo',
  error: 'Algo salió mal',
  info: 'Información',
};

const SEVERIDAD: Record<ToastTipo, string> = {
  exito: 'success',
  error: 'error',
  info: 'info',
};

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly mensajes = inject(MessageService);
  private secuencia = 0;
  private readonly _toasts = signal<Toast[]>([]);

  readonly toasts = this._toasts.asReadonly();

  exito(texto: string): void {
    this.mostrar(texto, 'exito');
  }

  error(texto: string): void {
    this.mostrar(texto, 'error');
  }

  info(texto: string): void {
    this.mostrar(texto, 'info');
  }

  mostrar(texto: string, tipo: ToastTipo = 'info'): void {
    const id = ++this.secuencia;
    this._toasts.update((actuales) => [...actuales, { id, tipo, texto }]);
    this.mensajes.add({
      severity: SEVERIDAD[tipo],
      summary: RESUMEN[tipo],
      detail: texto,
      life: 5200,
      key: `cq-toast-${id}`,
    });
    window.setTimeout(() => this.cerrar(id), 5200);
  }

  cerrar(id: number): void {
    this._toasts.update((actuales) => actuales.filter((toast) => toast.id !== id));
    this.mensajes.clear(`cq-toast-${id}`);
  }
}
