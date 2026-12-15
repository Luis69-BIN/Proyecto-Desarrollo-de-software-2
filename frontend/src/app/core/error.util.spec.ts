import { HttpErrorResponse } from '@angular/common/http';
import { describe, expect, it } from 'vitest';
import { extraerProblema, mensajeDeError } from './error.util';

describe('error.util', () => {
  it('extrae el ProblemDetail cuando el cuerpo es un objeto', () => {
    const error = new HttpErrorResponse({
      status: 409,
      error: { status: 409, title: 'Conflicto', detail: 'Ya existe' },
    });

    expect(extraerProblema(error)).toEqual({ status: 409, title: 'Conflicto', detail: 'Ya existe' });
  });

  it('convierte un cuerpo de texto en ProblemDetail', () => {
    const error = new HttpErrorResponse({ status: 500, error: 'Fallo interno' });

    expect(extraerProblema(error)).toEqual({ title: 'Error 500', detail: 'Fallo interno' });
  });

  it('ignora un cuerpo de texto vacío', () => {
    const error = new HttpErrorResponse({ status: 400, error: '   ' });

    expect(extraerProblema(error)).toBeNull();
  });

  it('detecta la falta de conexión (status 0)', () => {
    const error = new HttpErrorResponse({ status: 0, error: null });

    expect(extraerProblema(error)?.title).toBe('Sin conexión');
  });

  it('devuelve null para errores que no son HTTP', () => {
    expect(extraerProblema(new Error('x'))).toBeNull();
    expect(extraerProblema(null)).toBeNull();
  });

  it('prioriza los errores por campo al construir el mensaje', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: { errores: { numero: 'obligatorio', tipo: 'requerido' } },
    });

    expect(mensajeDeError(error)).toBe('obligatorio · requerido');
  });

  it('usa detail y luego title, o el mensaje por defecto', () => {
    expect(
      mensajeDeError(new HttpErrorResponse({ status: 400, error: { detail: 'Detalle' } })),
    ).toBe('Detalle');
    expect(
      mensajeDeError(new HttpErrorResponse({ status: 400, error: { title: 'Título' } })),
    ).toBe('Título');
    expect(mensajeDeError(new Error('x'), 'respaldo')).toBe('respaldo');
  });

  it('ignora un arreglo de errores vacío y cae al detail', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: { errores: {}, detail: 'Detalle directo' },
    });

    expect(mensajeDeError(error)).toBe('Detalle directo');
  });
});
