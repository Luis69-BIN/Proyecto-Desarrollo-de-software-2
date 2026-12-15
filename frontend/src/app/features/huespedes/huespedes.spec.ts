import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HuespedesFacade } from '../../core/facades/huespedes.facade';
import { ToastService } from '../../core/services/toast.service';
import { HuespedResponse } from '../../core/models';
import { HuespedesComponent } from './huespedes';

const HUESPED: HuespedResponse = {
  id: 2,
  nombreCompleto: 'Ana Pérez',
  dni: '12345678',
  telefono: '987654321',
  lugarProcedencia: 'Cusco',
};

function facadeMock() {
  return {
    huespedes: signal<HuespedResponse[]>([HUESPED]),
    cargando: signal(false),
    error: signal(''),
    busqueda: signal(''),
    accionando: signal<number | null>(null),
    cargar: vi.fn(),
    buscar: vi.fn(),
    limpiarBusqueda: vi.fn(),
    eliminar: vi.fn(),
  };
}

describe('HuespedesComponent', () => {
  let facade: ReturnType<typeof facadeMock>;
  let toast: { exito: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    facade = facadeMock();
    toast = { exito: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: HuespedesFacade, useValue: facade },
        { provide: ToastService, useValue: toast },
      ],
    });
  });

  function crear() {
    const fixture = TestBed.createComponent(HuespedesComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('carga los huéspedes al iniciar', () => {
    crear();

    expect(facade.cargar).toHaveBeenCalled();
  });

  it('delega la búsqueda y la recarga', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    componente.cargar();
    componente.buscar('ana');
    componente.limpiarBusqueda();

    expect(facade.cargar).toHaveBeenCalledTimes(2);
    expect(facade.buscar).toHaveBeenCalledWith('ana');
    expect(facade.limpiarBusqueda).toHaveBeenCalled();
  });

  it('abre y cierra el formulario', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    componente.crear();
    expect(componente.formAbierto()).toBe(true);

    componente.editar(HUESPED);
    expect(componente.formHuesped()).toEqual(HUESPED);

    componente.cerrarFormulario();
    expect(componente.formAbierto()).toBe(false);
  });

  it('notifica al guardar un huésped nuevo o editado', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    componente.alGuardar(HUESPED);
    expect(toast.exito).toHaveBeenCalledWith('Ana Pérez registrado.');

    componente.editar(HUESPED);
    componente.alGuardar(HUESPED);
    expect(toast.exito).toHaveBeenCalledWith('Huésped actualizado.');
  });

  it('pide confirmación antes de eliminar', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true);

    componente.eliminar(HUESPED);
    expect(facade.eliminar).toHaveBeenCalledWith(HUESPED);

    confirmar.mockReturnValue(false);
    componente.eliminar(HUESPED);
    expect(facade.eliminar).toHaveBeenCalledTimes(1);
  });

  it('calcula la inicial del avatar del huésped', () => {
    const componente = crear().componentInstance;

    expect(componente.inicialDe('Ana Pérez')).toBe('A');
    expect(componente.inicialDe('  luis vega')).toBe('L');
    expect(componente.inicialDe('')).toBe('?');
    expect(componente.inicialDe('   ')).toBe('?');
  });
});
