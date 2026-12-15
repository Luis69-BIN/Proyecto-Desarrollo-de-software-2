import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { ReservasFacade } from '../../core/facades/reservas.facade';
import { HabitacionResponse, HuespedResponse, ReservaResponse } from '../../core/models';
import { ReservaFormComponent } from './reserva-form';

const HABITACION: HabitacionResponse = {
  id: 1,
  numero: '101',
  tipo: 'DOBLE',
  precioPorNoche: 120.5,
  estado: 'DISPONIBLE',
};

const RESERVA: ReservaResponse = {
  id: 10,
  habitacion: { id: 1, numero: '101', tipo: 'DOBLE', precioPorNoche: 120.5 },
  huesped: { id: 2, nombreCompleto: 'Ana', dni: '12345678' },
  fechaInicio: '2026-06-01',
  fechaFin: '2026-06-04',
  noches: 3,
  estado: 'CONFIRMADA',
  precioPorNoche: 120.5,
  total: 361.5,
};

const HUESPED: HuespedResponse = {
  id: 2,
  nombreCompleto: 'Ana Pérez',
  dni: '12345678',
  telefono: '987654321',
  lugarProcedencia: 'Cusco',
};

describe('ReservaFormComponent', () => {
  let facade: {
    listarHabitaciones: ReturnType<typeof vi.fn>;
    habitacionesDisponibles: ReturnType<typeof vi.fn>;
    listarHuespedes: ReturnType<typeof vi.fn>;
    crear: ReturnType<typeof vi.fn>;
    actualizar: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    facade = {
      listarHabitaciones: vi.fn().mockReturnValue(of([])),
      habitacionesDisponibles: vi.fn().mockReturnValue(of([])),
      listarHuespedes: vi.fn().mockReturnValue(of([])),
      crear: vi.fn().mockReturnValue(of(RESERVA)),
      actualizar: vi.fn().mockReturnValue(of(RESERVA)),
    };
    TestBed.configureTestingModule({
      providers: [{ provide: ReservasFacade, useValue: facade }],
    });
  });

  function crear(
    reserva: ReservaResponse | null = null,
    habitacionInicial: number | null = null,
    fechaInicial: string | null = null,
  ) {
    const fixture = TestBed.createComponent(ReservaFormComponent);
    fixture.componentRef.setInput('reserva', reserva);
    fixture.componentRef.setInput('habitacionInicial', habitacionInicial);
    fixture.componentRef.setInput('fechaInicial', fechaInicial);
    fixture.detectChanges();
    return fixture;
  }

  function formularioValido(form: { patchValue: (value: Record<string, unknown>) => void }) {
    form.patchValue({
      habitacionId: 1,
      huespedId: 2,
      fechaInicio: '2026-06-01',
      fechaFin: '2026-06-04',
      estadoInicial: 'CONFIRMADA',
      observaciones: '',
    });
  }

  it('crea una reserva nueva cargando el catálogo y las libres', () => {
    const fixture = crear(null, 5, '2026-06-01');
    const componente = fixture.componentInstance;

    expect(facade.listarHabitaciones).toHaveBeenCalled();
    expect(facade.habitacionesDisponibles).toHaveBeenCalledWith('2026-06-01', '2026-06-02');
    expect(componente.cargando()).toBe(false);
    expect(componente.habitaciones().length).toBe(0);
  });

  it('carga las habitaciones disponibles sin rango', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    expect(facade.habitacionesDisponibles).not.toHaveBeenCalled();
    expect(facade.listarHabitaciones).toHaveBeenCalled();
  });

  it('al editar conserva la propia habitación aunque no esté disponible', () => {
    facade.listarHabitaciones.mockReturnValue(of([HABITACION]));
    facade.habitacionesDisponibles.mockReturnValue(of([]));

    const fixture = crear(RESERVA, null, null);
    const componente = fixture.componentInstance;

    expect(facade.habitacionesDisponibles).toHaveBeenCalledWith('2026-06-01', '2026-06-04');
    expect(facade.listarHabitaciones).toHaveBeenCalled();
    expect(componente.habitaciones()).toHaveLength(1);
    expect(componente.habitaciones()[0].id).toBe(1);
  });

  it('actualiza el resumen de noches, tarifa y total', () => {
    facade.listarHabitaciones.mockReturnValue(of([HABITACION]));
    facade.habitacionesDisponibles.mockReturnValue(of([HABITACION]));
    facade.listarHuespedes.mockReturnValue(of([HUESPED]));

    const fixture = crear(null, 1, '2026-06-01');
    const componente = fixture.componentInstance;

    expect(componente.noches()).toBe(1);
    expect(componente.tarifa()).toBe(120.5);
    expect(componente.total()).toBe(120.5);
  });

  it('limita la fecha de salida al día siguiente del ingreso', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    expect(componente.minimoSalida()).toBe('');

    componente.form.patchValue({ fechaInicio: '2026-06-01', fechaFin: '2026-06-05' });
    expect(componente.minimoSalida()).toBe('2026-06-02');
  });

  it('propaga una sugerencia de habitación libre', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    expect(componente.conflicto()).toBeNull();
    componente.usarSugerencia(2);
    expect(componente.conflicto()).toBeNull();
    expect(componente.form.value.habitacionId).toBe(2);
  });

  it('valida la creación de la reserva y emite guardado', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;
    let emitida: ReservaResponse | undefined;
    componente.guardado.subscribe((r) => (emitida = r));

    componente.enviar();
    expect(componente.errorValidacion()).toContain('Selecciona la habitación');

    formularioValido(componente.form);
    componente.enviar();

    expect(componente.errorValidacion()).toBe('');
    expect(facade.crear).toHaveBeenCalledWith({
      habitacionId: 1,
      huespedId: 2,
      fechaInicio: '2026-06-01',
      fechaFin: '2026-06-04',
      estadoInicial: 'CONFIRMADA',
      observaciones: undefined,
    });
    expect(emitida).toEqual(RESERVA);
    expect(componente.guardando()).toBe(false);
  });

  it('valida que la salida sea posterior al ingreso', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    formularioValido(componente.form);
    componente.form.patchValue({ fechaFin: '2026-06-01' });

    componente.enviar();

    expect(componente.errorValidacion()).toContain('posterior');
    expect(facade.crear).not.toHaveBeenCalled();
  });

  it('actualiza una reserva existente', () => {
    const fixture = crear(RESERVA, null, null);
    const componente = fixture.componentInstance;
    let emitida: ReservaResponse | undefined;
    componente.guardado.subscribe((r) => (emitida = r));

    formularioValido(componente.form);
    componente.enviar();

    expect(facade.actualizar).toHaveBeenCalledWith(10, {
      habitacionId: 1,
      huespedId: 2,
      fechaInicio: '2026-06-01',
      fechaFin: '2026-06-04',
      observaciones: undefined,
    });
    expect(emitida).toEqual(RESERVA);
  });

  it('detecta el conflicto de solapamiento y habilita alternativas', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;
    facade.crear.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: {
              status: 409,
              title: 'Conflicto',
              detail: 'Ocupada',
              habitacionesLibres: [HABITACION],
            },
          }),
      ),
    );
    formularioValido(componente.form);

    componente.enviar();

    expect(componente.guardando()).toBe(false);
    expect(componente.conflicto()).not.toBeNull();
    expect(componente.error()).toBe('');
  });

  it('no activa el conflicto cuando no hay alternativas', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;
    facade.crear.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { status: 409, title: 'Conflicto', detail: 'Ocupada' },
          }),
      ),
    );
    formularioValido(componente.form);

    componente.enviar();

    expect(componente.conflicto()).toBeNull();
    expect(componente.error()).toContain('Ocupada');
  });

  it('registra el error cuando falla la persistencia', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;
    facade.crear.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 500,
            error: { status: 500, title: 'Error', detail: 'Fallo' },
          }),
      ),
    );
    formularioValido(componente.form);

    componente.enviar();

    expect(componente.guardando()).toBe(false);
    expect(componente.error()).toContain('Fallo');
  });

  it('maneja el error al cargar el catálogo de habitaciones', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;
    facade.habitacionesDisponibles.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500, error: { title: 'Error' } })),
    );
    componente.form.patchValue({
      habitacionId: 1,
      huespedId: 2,
      fechaInicio: '2026-06-01',
      fechaFin: '2026-06-04',
      estadoInicial: 'CONFIRMADA',
      observaciones: '',
    });
    componente.cargarHabitaciones('2026-06-01', '2026-06-04');

    expect(componente.cargandoHabitaciones()).toBe(false);
  });

  it('sincroniza las fechas del DatePicker con el formulario', () => {
    const fixture = crear(null, null, '2026-06-01');
    const componente = fixture.componentInstance;

    expect(componente.inicioDate()?.getDate()).toBe(1);
    expect(componente.finDate()?.getDate()).toBe(2);
    expect(componente.finMinima()?.getDate()).toBe(2);

    componente.alCambiarInicio(new Date(2026, 5, 10, 12));
    expect(componente.form.controls.fechaInicio.value).toBe('2026-06-10');

    componente.alCambiarFin(null);
    expect(componente.form.controls.fechaFin.value).toBe('');

    componente.form.patchValue({ fechaInicio: '2026-07-01', fechaFin: '2026-07-03' });
    componente.sincronizarFechas();
    expect(componente.inicioDate()?.getDate()).toBe(1);
    expect(componente.finDate()?.getDate()).toBe(3);
    expect(componente.finMinima()?.getDate()).toBe(2);
  });
});
