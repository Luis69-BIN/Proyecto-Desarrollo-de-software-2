import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { HuespedesFacade } from '../../core/facades/huespedes.facade';
import { HuespedResponse } from '../../core/models';
import { HuespedFormComponent } from './huesped-form';

const HUESPED: HuespedResponse = {
  id: 2,
  nombreCompleto: 'Ana Pérez',
  dni: '12345678',
  telefono: '987654321',
  lugarProcedencia: 'Cusco',
};

function facadeMock() {
  return {
    crear: vi.fn().mockReturnValue(of(HUESPED)),
    actualizar: vi.fn().mockReturnValue(of(HUESPED)),
  };
}

describe('HuespedFormComponent', () => {
  let facade: ReturnType<typeof facadeMock>;

  beforeEach(() => {
    facade = facadeMock();
    TestBed.configureTestingModule({
      providers: [{ provide: HuespedesFacade, useValue: facade }],
    });
  });

  function crear(huesped: HuespedResponse | null = null) {
    const fixture = TestBed.createComponent(HuespedFormComponent);
    fixture.componentRef.setInput('huesped', huesped);
    fixture.detectChanges();
    return fixture;
  }

  it('crea un huésped con los datos normalizados', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    componente.form.setValue({
      nombreCompleto: ' Ana Pérez ',
      dni: '12345678',
      telefono: ' 987654321 ',
      lugarProcedencia: ' Cusco ',
    });
    componente.enviar();

    expect(facade.crear).toHaveBeenCalledWith({
      nombreCompleto: 'Ana Pérez',
      dni: '12345678',
      telefono: '987654321',
      lugarProcedencia: 'Cusco',
    });
    expect(componente.guardando()).toBe(false);
  });

  it('actualiza un huésped existente sin normalizar', () => {
    const fixture = crear(HUESPED);
    const componente = fixture.componentInstance;

    expect(componente.form.value.nombreCompleto).toBe('Ana Pérez');
    componente.enviar();

    expect(facade.actualizar).toHaveBeenCalledWith(2, {
      nombreCompleto: 'Ana Pérez',
      dni: '12345678',
      telefono: '987654321',
      lugarProcedencia: 'Cusco',
    });
  });

  it('envía sin errores cuando el formulario es válido', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    componente.form.setValue({
      nombreCompleto: 'Ana',
      dni: '12345678',
      telefono: '987654321',
      lugarProcedencia: 'Cusco',
    });
    componente.enviar();

    expect(componente.error()).toBe('');
    expect(componente.guardando()).toBe(false);
  });

  it('muestra el error cuando falla la persistencia', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;
    facade.crear.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500, error: { title: 'Error' } })),
    );

    componente.form.setValue({
      nombreCompleto: 'Ana',
      dni: '12345678',
      telefono: '987654321',
      lugarProcedencia: 'Cusco',
    });
    componente.enviar();

    expect(componente.guardando()).toBe(false);
    expect(componente.error()).toContain('Error');
  });

  it('marca como inválido un DNI con formato incorrecto', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    expect(componente.invalido('dni')).toBe(false);
    componente.form.controls.dni.setValue('123');
    componente.form.controls.dni.markAsTouched();
    expect(componente.invalido('dni')).toBe(true);
  });
});
