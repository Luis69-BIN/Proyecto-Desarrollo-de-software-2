import { HttpBackend, HttpEvent, HttpRequest, HttpResponse } from '@angular/common/http';
import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { of, type Observable } from 'rxjs';
import { HuespedService } from './huesped.service';
import { ApiConfiguration } from '../api-generated/api/api-configuration';
import { HuespedResponse } from '../models';

const HUESPED: HuespedResponse = {
  id: 2,
  nombreCompleto: 'Ana Pérez',
  dni: '12345678',
  telefono: '987654321',
  lugarProcedencia: 'Cusco',
};

class FakeBackend implements HttpBackend {
  responder: (req: HttpRequest<unknown>) => HttpResponse<unknown> = () =>
    new HttpResponse({ body: null });

  handle(req: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    return of(this.responder(req));
  }
}

describe('HuespedService', () => {
  let backend: FakeBackend;
  let service: HuespedService;

  beforeEach(() => {
    backend = new FakeBackend();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        { provide: HttpBackend, useValue: backend },
        { provide: ApiConfiguration, useValue: { rootUrl: '' } },
      ],
    });
    service = TestBed.inject(HuespedService);
  });

  it('lista huéspedes y filtra por término', () => {
    backend.responder = () => new HttpResponse({ body: [HUESPED] });

    service.listar('ana').subscribe((lista) => expect(lista).toHaveLength(1));
  });

  it('tolera un cuerpo nulo al listar', () => {
    backend.responder = () => new HttpResponse({ body: null });

    service.listar().subscribe((lista) => expect(lista).toEqual([]));
  });

  it('obtiene un huésped', () => {
    backend.responder = () => new HttpResponse({ body: HUESPED });

    service.obtener(2).subscribe((h) => expect(h.dni).toBe('12345678'));
  });

  it('crea un huésped', () => {
    backend.responder = () => new HttpResponse({ body: HUESPED });

    service
      .crear({
        nombreCompleto: 'Ana Pérez',
        dni: '12345678',
        telefono: '987654321',
        lugarProcedencia: 'Cusco',
      })
      .subscribe((h) => expect(h.id).toBe(2));
  });

  it('actualiza un huésped', () => {
    backend.responder = () => new HttpResponse({ body: HUESPED });

    service
      .actualizar(2, {
        nombreCompleto: 'Ana',
        dni: '12345678',
        telefono: '987654321',
        lugarProcedencia: 'Cusco',
      })
      .subscribe((h) => expect(h.id).toBe(2));
  });

  it('elimina un huésped', () => {
    backend.responder = () => new HttpResponse({ body: null });

    service.eliminar(2).subscribe((v) => expect(v).toBeUndefined());
  });
});
