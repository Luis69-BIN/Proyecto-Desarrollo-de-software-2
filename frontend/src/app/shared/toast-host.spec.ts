import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { MessageService } from 'primeng/api';
import { ToastService } from '../core/services/toast.service';
import { ToastHostComponent } from './toast-host';

describe('ToastHostComponent (PrimeNG Toast)', () => {
  it('delega los avisos del ToastService al MessageService de PrimeNG', () => {
    TestBed.configureTestingModule({ providers: [MessageService] });
    const fixture = TestBed.createComponent(ToastHostComponent);
    const mensajes = TestBed.inject(MessageService);
    const add = vi.spyOn(mensajes, 'add');
    const service = TestBed.inject(ToastService);

    service.exito('Guardado');
    service.error('Falló');
    fixture.detectChanges();

    expect(add).toHaveBeenCalledTimes(2);
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'success', detail: 'Guardado' }),
    );
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'error', detail: 'Falló' }),
    );
    expect(service.toasts()).toHaveLength(2);
  });

  it('cerrar elimina el aviso del servicio', () => {
    TestBed.configureTestingModule({ providers: [MessageService] });
    const fixture = TestBed.createComponent(ToastHostComponent);
    const service = TestBed.inject(ToastService);
    service.info('Hola');
    fixture.detectChanges();

    service.cerrar(service.toasts()[0].id);

    expect(service.toasts()).toHaveLength(0);
  });
});
