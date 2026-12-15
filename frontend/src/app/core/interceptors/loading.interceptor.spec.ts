import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LoadingService } from '../services/loading.service';
import { loadingInterceptor } from './loading.interceptor';

describe('loadingInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let loading: LoadingService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([loadingInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    loading = TestBed.inject(LoadingService);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('activa el indicador durante la petición y lo apaga al terminar', () => {
    http.get('/api/datos').subscribe();

    expect(loading.cargando()).toBe(true);

    httpMock.expectOne('/api/datos').flush({});

    expect(loading.cargando()).toBe(false);
  });

  it('apaga el indicador también cuando la petición falla', () => {
    let errorRecibido = false;
    http.get('/api/datos').subscribe({ error: () => (errorRecibido = true) });

    httpMock.expectOne('/api/datos').flush('boom', { status: 500, statusText: 'Error' });

    expect(errorRecibido).toBe(true);
    expect(loading.cargando()).toBe(false);
  });
});
