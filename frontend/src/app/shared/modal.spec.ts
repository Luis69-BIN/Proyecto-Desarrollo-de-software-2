import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from 'primeng/dialog';
import { ModalComponent } from './modal';

describe('ModalComponent (PrimeNG Dialog)', () => {
  it('monta un p-dialog con el título indicado y ancho amplio', () => {
    const fixture = TestBed.createComponent(ModalComponent);
    fixture.componentRef.setInput('titulo', 'Nueva reserva');
    fixture.componentRef.setInput('amplio', true);
    fixture.detectChanges();

    const dialogo = fixture.debugElement.query(By.directive(Dialog))
      ?.componentInstance as Dialog;

    expect(dialogo).toBeTruthy();
    expect(dialogo.header()).toBe('Nueva reserva');
    expect(fixture.componentInstance.ancho()).toBe('780px');
  });

  it('usa el ancho estándar cuando no es amplio', () => {
    const fixture = TestBed.createComponent(ModalComponent);
    fixture.componentRef.setInput('titulo', 'Detalle');

    expect(fixture.componentInstance.ancho()).toBe('580px');
    expect(fixture.componentInstance.visible()).toBe(true);
  });

  it('emite cerrar al ocultarse el diálogo', () => {
    const fixture = TestBed.createComponent(ModalComponent);
    fixture.componentRef.setInput('titulo', 'Detalle');
    let cerrado = false;
    fixture.componentInstance.cerrar.subscribe(() => (cerrado = true));

    fixture.componentInstance.alOcultar();

    expect(cerrado).toBe(true);
  });

  it('respeta el handler de cierre inyectado por la vista', () => {
    const fixture = TestBed.createComponent(ModalComponent);
    fixture.componentRef.setInput('titulo', 'Detalle');
    const espia = vi.fn();
    fixture.componentInstance.cerrar.subscribe(espia);

    fixture.componentInstance.visible.set(false);
    fixture.componentInstance.alOcultar();

    expect(espia).toHaveBeenCalledTimes(1);
  });
});
