import { HttpErrorResponse } from '@angular/common/http';
import { ProblemDetail } from './models';

/** Extrae el ProblemDetail de una respuesta de error del backend. */
export function extraerProblema(error: unknown): ProblemDetail | null {
  if (error instanceof HttpErrorResponse) {
    const cuerpo = error.error;
    if (cuerpo && typeof cuerpo === 'object') {
      return cuerpo as ProblemDetail;
    }
    if (typeof cuerpo === 'string' && cuerpo.trim().length > 0) {
      return { title: `Error ${error.status}`, detail: cuerpo };
    }
    if (error.status === 0) {
      return {
        title: 'Sin conexión',
        detail: 'No se pudo contactar con el servidor. Verifica que el backend esté disponible.',
      };
    }
  }
  return null;
}

export function mensajeDeError(error: unknown, porDefecto = 'Ocurrió un error inesperado'): string {
  const problema = extraerProblema(error);
  if (!problema) {
    return porDefecto;
  }
  if (problema.errores && Object.keys(problema.errores).length > 0) {
    return Object.values(problema.errores).join(' · ');
  }
  return problema.detail || problema.title || porDefecto;
}
