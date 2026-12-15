import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { LoadingService } from './loading.service';

describe('LoadingService', () => {
  it('cuenta peticiones concurrentes y se mantiene en cero', () => {
    TestBed.configureTestingModule({});
    const service = TestBed.inject(LoadingService);

    expect(service.cargando()).toBe(false);
    service.iniciar();
    service.iniciar();
    expect(service.cargando()).toBe(true);

    service.terminar();
    expect(service.cargando()).toBe(true);

    service.terminar();
    expect(service.cargando()).toBe(false);

    service.terminar();
    expect(service.cargando()).toBe(false);
  });
});
