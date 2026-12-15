import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { HabitacionesFacade } from '../../core/facades/habitaciones.facade';
import { HabitacionResponse } from '../../core/models';
import { HabitacionFormComponent } from './habitacion-form';

const HABITACION: HabitacionResponse = {
  id: 1,
  numero: '101',
  tipo: 'DOBLE',
  precioPorNoche: 120.5,
  estado: 'DISPONIBLE',
};

function facadeMock() {
  return {
    crear: vi.fn().mockReturnValue(of(HABITACION)),
    actualizar: vi.fn().mockReturnValue(of(HABITACION)),
  };
}

describe('HabitacionFormComponent', () => {
  let facade: ReturnType<typeof facadeMock>;

  beforeEach(() => {
    facade = facadeMock();
    TestBed.configureTestingModule({
      providers: [{ provide: HabitacionesFacade, useValue: facade }],
    });
  });

  function crear(habitacion: HabitacionResponse | null = null) {
    const fixture = TestBed.createComponent(HabitacionFormComponent);
    fixture.componentRef.setInput('habitacion', habitacion);
    fixture.detectChanges();
    return fixture;
  }

  it('valida los campos obligatorios antes de enviar', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    componente.enviar();

    expect(componente.form.invalid).toBe(true);
    expect(componente.error()).toContain('Revisa los campos obligatorios');
    expect(facade.crear).not.toHaveBeenCalled();
  });

  it('crea una habitación con los datos normalizados', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;
    let guardada: HabitacionResponse | undefined;
    componente.guardado.subscribe((h) => (guardada = h));

    componente.form.setValue({
      numero: ' 101 ',
      tipo: 'DOBLE',
      precioPorNoche: 120.5,
      estado: 'DISPONIBLE',
    });
    componente.enviar();

    expect(facade.crear).toHaveBeenCalledWith({
      numero: '101',
      tipo: 'DOBLE',
      precioPorNoche: 120.5,
      estado: 'DISPONIBLE',
    });
    expect(guardada).toEqual(HABITACION);
    expect(componente.guardando()).toBe(false);
  });

  it('actualiza una habitación existente', () => {
    const fixture = crear(HABITACION);
    const componente = fixture.componentInstance;

    expect(componente.form.controls.numero.value).toBe('101');
    componente.enviar();

    expect(facade.actualizar).toHaveBeenCalledWith(1, {
      numero: '101',
      tipo: 'DOBLE',
      precioPorNoche: 120.5,
      estado: 'DISPONIBLE',
    });
  });

  it('muestra el mensaje de error del backend', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;
    facade.crear.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { title: 'Conflicto', detail: 'Número duplicado' },
          }),
      ),
    );

    componente.form.setValue({
      numero: '101',
      tipo: 'DOBLE',
      precioPorNoche: 120.5,
      estado: 'DISPONIBLE',
    });
    componente.enviar();

    expect(componente.guardando()).toBe(false);
    expect(componente.error()).toBe('Número duplicado');
  });

  it('marca un control inválido solo cuando fue tocado', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    expect(componente.invalido('numero')).toBe(false);
    componente.form.controls.numero.markAsTouched();
    expect(componente.invalido('numero')).toBe(true);
    expect(componente.invalido('no-existe')).toBe(false);
  });
});
