import { TestBed } from '@angular/core/testing';
import { MessageService } from 'primeng/api';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [MessageService] });
    service = TestBed.inject(ToastService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('registra avisos de éxito, error e info', () => {
    service.exito('ok');
    service.error('mal');
    service.info('dato');

    expect(service.toasts().map((t) => t.tipo)).toEqual(['exito', 'error', 'info']);
    expect(service.toasts()).toHaveLength(3);
  });

  it('cierra un aviso por id', () => {
    service.exito('ok');
    const id = service.toasts()[0].id;

    service.cerrar(id);

    expect(service.toasts()).toHaveLength(0);
  });

  it('cierra el aviso automáticamente a los 5.2 segundos', () => {
    vi.useFakeTimers();
    service.exito('temporal');
    expect(service.toasts()).toHaveLength(1);

    vi.advanceTimersByTime(5200);

    expect(service.toasts()).toHaveLength(0);
  });
});
