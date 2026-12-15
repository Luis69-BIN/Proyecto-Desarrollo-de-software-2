import { HttpBackend, HttpEvent, HttpRequest, HttpResponse } from '@angular/common/http';
import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { of, type Observable } from 'rxjs';
import { ReporteService } from './reporte.service';
import { ApiConfiguration } from '../api-generated/api/api-configuration';
import { ReporteOcupacionResponse } from '../models';

const REPORTE: ReporteOcupacionResponse = {
  fechaInicio: '2026-01-01',
  fechaFin: '2026-01-31',
  totalHabitaciones: 3,
  nochesDisponibles: 90,
  nochesOcupadas: 30,
  porcentajeOcupacion: 33.33,
  ingresosTotales: 1500,
  detalles: [],
  generadoEn: '2026-02-01T10:00:00',
  generadoPor: 'admin',
};

class FakeBackend implements HttpBackend {
  responder: (req: HttpRequest<unknown>) => HttpResponse<unknown> = () =>
    new HttpResponse({ body: null });

  handle(req: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    return of(this.responder(req));
  }
}

describe('ReporteService', () => {
  let backend: FakeBackend;
  let service: ReporteService;

  beforeEach(() => {
    backend = new FakeBackend();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        { provide: HttpBackend, useValue: backend },
        { provide: ApiConfiguration, useValue: { rootUrl: '' } },
      ],
    });
    service = TestBed.inject(ReporteService);
  });

  it('calcula el reporte de ocupación', () => {
    backend.responder = () => new HttpResponse({ body: REPORTE });

    service.calcular('2026-01-01', '2026-01-31').subscribe((r) => {
      expect(r.porcentajeOcupacion).toBe(33.33);
      expect(r.detalles).toEqual([]);
    });
  });

  it('tolera un reporte nulo', () => {
    backend.responder = () => new HttpResponse({ body: null });

    service.calcular('2026-01-01', '2026-01-31').subscribe((r) => expect(r.detalles).toEqual([]));
  });

  it('descarga el PDF con el nombre del Content-Disposition', () => {
    backend.responder = () => new HttpResponse({ body: new Blob(['x']) });

    service.descargarPdf('2026-01-01', '2026-01-31').subscribe((pdf) => {
      expect(pdf.nombre).toBe('reporte-ocupacion-2026-01-01-2026-01-31.pdf');
    });
  });
});
