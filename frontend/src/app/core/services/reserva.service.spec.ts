import { HttpBackend, HttpEvent, HttpRequest, HttpResponse } from '@angular/common/http';
import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { of, type Observable } from 'rxjs';
import { ReservaService } from './reserva.service';
import { ApiConfiguration } from '../api-generated/api/api-configuration';
import { ReservaResponse } from '../models';

const RESERVA: ReservaResponse = {
  id: 10,
  habitacion: { id: 1, numero: '101', tipo: 'DOBLE', precioPorNoche: 120.5 },
  huesped: { id: 2, nombreCompleto: 'Ana', dni: '12345678' },
  fechaInicio: '2026-06-01',
  fechaFin: '2026-06-04',
  noches: 3,
  estado: 'CONFIRMADA',
  precioPorNoche: 120.5,
  total: 361.5,
};

class FakeBackend implements HttpBackend {
  responder: (req: HttpRequest<unknown>) => HttpResponse<unknown> = () =>
    new HttpResponse({ body: null });

  handle(req: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    return of(this.responder(req));
  }
}

describe('ReservaService', () => {
  let backend: FakeBackend;
  let service: ReservaService;

  beforeEach(() => {
    backend = new FakeBackend();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        { provide: HttpBackend, useValue: backend },
        { provide: ApiConfiguration, useValue: { rootUrl: '' } },
      ],
    });
    service = TestBed.inject(ReservaService);
  });

  it('lista reservas con filtros', () => {
    backend.responder = () => new HttpResponse({ body: [RESERVA] });

    service.listar({ estado: 'CONFIRMADA' }).subscribe((lista) => {
      expect(lista).toHaveLength(1);
      expect(lista[0].habitacion.numero).toBe('101');
    });
  });

  it('tolera un cuerpo nulo al listar', () => {
    backend.responder = () => new HttpResponse({ body: null });

    service.listar().subscribe((lista) => expect(lista).toEqual([]));
  });

  it('obtiene el calendario mapeado', () => {
    backend.responder = () =>
      new HttpResponse({
        body: { desde: '2026-06-01', hasta: '2026-06-15', habitaciones: [], reservas: [] },
      });

    service.calendario('2026-06-01', '2026-06-15').subscribe((cal) => expect(cal.habitaciones).toEqual([]));
  });

  it('obtiene una reserva', () => {
    backend.responder = () => new HttpResponse({ body: RESERVA });

    service.obtener(10).subscribe((r) => expect(r.id).toBe(10));
  });

  it('crea una reserva', () => {
    backend.responder = () => new HttpResponse({ body: RESERVA });

    service
      .crear({
        habitacionId: 1,
        huespedId: 2,
        fechaInicio: '2026-06-01',
        fechaFin: '2026-06-04',
        estadoInicial: 'CONFIRMADA',
      })
      .subscribe((r) => expect(r.estado).toBe('CONFIRMADA'));
  });

  it('actualiza una reserva', () => {
    backend.responder = () => new HttpResponse({ body: RESERVA });

    service
      .actualizar(10, {
        habitacionId: 1,
        huespedId: 2,
        fechaInicio: '2026-06-01',
        fechaFin: '2026-06-04',
      })
      .subscribe((r) => expect(r.noches).toBe(3));
  });

  it('confirma, hace check-in, check-out y cancela', () => {
    backend.responder = () => new HttpResponse({ body: RESERVA });

    service.confirmar(10).subscribe((r) => expect(r.id).toBe(10));
    service.checkIn(10).subscribe((r) => expect(r.id).toBe(10));
    service.checkOut(10).subscribe((r) => expect(r.id).toBe(10));
    service.cancelar(10).subscribe((r) => expect(r.id).toBe(10));
  });
});
