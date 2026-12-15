import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { errorInterceptor } from './error.interceptor';

describe('errorInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('deja pasar la respuesta correcta', () => {
    let cuerpo: unknown;
    http.get('/api/datos').subscribe((r) => (cuerpo = r));

    httpMock.expectOne('/api/datos').flush({ ok: true });

    expect(cuerpo).toEqual({ ok: true });
  });

  it('propaga el HttpErrorResponse sin transformarlo', () => {
    let estado = 0;
    http.get('/api/datos').subscribe({
      error: (error) => (estado = error.status),
    });

    httpMock.expectOne('/api/datos').flush({ title: 'Error' }, { status: 409, statusText: 'Conflict' });

    expect(estado).toBe(409);
  });
});
