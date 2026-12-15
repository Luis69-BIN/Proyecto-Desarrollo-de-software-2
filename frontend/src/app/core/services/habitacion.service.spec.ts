import { HttpBackend, HttpEvent, HttpRequest, HttpResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { of, type Observable } from 'rxjs';
import { HabitacionService } from './habitacion.service';
import { ApiConfiguration } from '../api-generated/api/api-configuration';
import { HabitacionResponse } from '../models';

const HABITACION: HabitacionResponse = {
  id: 1,
  numero: '101',
  tipo: 'DOBLE',
  precioPorNoche: 120.5,
  estado: 'DISPONIBLE',
};

class FakeBackend implements HttpBackend {
  responder: (req: HttpRequest<unknown>) => HttpResponse<unknown> = () =>
    new HttpResponse({ body: null });

  handle(req: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    return of(this.responder(req));
  }
}

describe('HabitacionService', () => {
  let backend: FakeBackend;
  let service: HabitacionService;

  beforeEach(() => {
    backend = new FakeBackend();
    TestBed.configureTestingModule({
      providers: [
        { provide: HttpBackend, useValue: backend },
        { provide: ApiConfiguration, useValue: { rootUrl: '' } },
      ],
    });
    TestBed.inject(HabitacionService);
    service = TestBed.inject(HabitacionService);
  });

  it('lista habitaciones con el filtro de estado', () => {
    backend.responder = () =>
      new HttpResponse({ body: [HABITACION] });

    service.listar('DISPONIBLE').subscribe((lista) => {
      expect(lista).toHaveLength(1);
      expect(lista[0].numero).toBe('101');
    });
  });

  it('tolera un cuerpo nulo al listar', () => {
    backend.responder = () => new HttpResponse({ body: null });

    service.listar().subscribe((lista) => expect(lista).toEqual([]));
  });

  it('consulta las habitaciones disponibles para un rango', () => {
    backend.responder = () => new HttpResponse({ body: [HABITACION] });

    service.disponibles('2026-01-01', '2026-01-03').subscribe((lista) => {
      expect(lista).toHaveLength(1);
    });
  });

  it('obtiene una habitación', () => {
    backend.responder = () => new HttpResponse({ body: HABITACION });

    service.obtener(1).subscribe((h) => expect(h.numero).toBe('101'));
  });

  it('crea una habitación', () => {
    backend.responder = () => new HttpResponse({ body: HABITACION });

    service
      .crear({ numero: '101', tipo: 'DOBLE', precioPorNoche: 120.5, estado: 'DISPONIBLE' })
      .subscribe((h) => expect(h.numero).toBe('101'));
  });

  it('actualiza una habitación', () => {
    backend.responder = () => new HttpResponse({ body: HABITACION });

    service
      .actualizar(1, { numero: '101', tipo: 'DOBLE', precioPorNoche: 120.5, estado: 'DISPONIBLE' })
      .subscribe((h) => expect(h.id).toBe(1));
  });

  it('cambia el estado de una habitación', () => {
    backend.responder = () => new HttpResponse({ body: HABITACION });

    service.cambiarEstado(1, 'MANTENIMIENTO').subscribe((h) => expect(h.id).toBe(1));
  });

  it('elimina una habitación', () => {
    backend.responder = () => new HttpResponse({ body: null });

    service.eliminar(1).subscribe((v) => expect(v).toBeUndefined());
  });
});
