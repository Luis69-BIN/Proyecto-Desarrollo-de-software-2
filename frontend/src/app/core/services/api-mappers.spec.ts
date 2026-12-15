import { describe, expect, it } from 'vitest';
import { firstValueFrom } from 'rxjs';
import {
  cuerpoJson,
  mapCalendario,
  mapHabitacion,
  mapHabitacionResumen,
  mapHuesped,
  mapHuespedResumen,
  mapPerfil,
  mapReporte,
  mapReserva,
} from './api-mappers';

describe('api-mappers', () => {
  it('cuerpoJson parsea un Blob con JSON (cliente generado)', async () => {
    const blob = new Blob(['[{"id":1,"numero":"201"}]'], { type: 'application/json' });

    const resultado = await firstValueFrom(cuerpoJson<unknown[]>(blob));

    expect(resultado).toEqual([{ id: 1, numero: '201' }]);
  });

  it('cuerpoJson deja pasar valores ya parseados', async () => {
    const datos = [{ id: 2 }];

    await expect(firstValueFrom(cuerpoJson(datos))).resolves.toBe(datos);
    await expect(firstValueFrom(cuerpoJson(null))).resolves.toBeNull();
  });

  it('mapea una habitación completa', () => {
    const resultado = mapHabitacion({
      id: 1,
      numero: '101',
      tipo: 'DOBLE',
      precioPorNoche: 120.5,
      estado: 'DISPONIBLE',
      creadoEn: '2026-01-01T00:00:00',
      actualizadoEn: '2026-01-02T00:00:00',
    });

    expect(resultado).toMatchObject({
      id: 1,
      numero: '101',
      tipo: 'DOBLE',
      precioPorNoche: 120.5,
      estado: 'DISPONIBLE',
    });
  });

  it('rellena valores por defecto en habitaciones', () => {
    expect(mapHabitacion({})).toEqual({
      id: 0,
      numero: '',
      tipo: 'PERSONAL',
      precioPorNoche: 0,
      estado: 'DISPONIBLE',
      creadoEn: undefined,
      actualizadoEn: undefined,
    });
  });

  it('mapea el resumen de habitación y tolera undefined', () => {
    expect(mapHabitacionResumen({ id: 3, numero: '303', tipo: 'MATRIMONIAL', precioPorNoche: 99 }))
      .toEqual({ id: 3, numero: '303', tipo: 'MATRIMONIAL', precioPorNoche: 99 });
    expect(mapHabitacionResumen(undefined)).toEqual({
      id: 0,
      numero: '',
      tipo: 'PERSONAL',
      precioPorNoche: 0,
    });
  });

  it('mapea un huésped completo y con valores por defecto', () => {
    expect(
      mapHuesped({ id: 2, nombreCompleto: 'Ana', dni: '12345678', telefono: '9', lugarProcedencia: 'Cusco' }),
    ).toMatchObject({ id: 2, nombreCompleto: 'Ana', dni: '12345678' });
    expect(mapHuesped({})).toMatchObject({ id: 0, nombreCompleto: '', dni: '' });
  });

  it('mapea el resumen de huésped', () => {
    expect(mapHuespedResumen({ id: 2, nombreCompleto: 'Ana', dni: '12345678' }))
      .toEqual({ id: 2, nombreCompleto: 'Ana', dni: '12345678' });
    expect(mapHuespedResumen(undefined)).toEqual({ id: 0, nombreCompleto: '', dni: '' });
  });

  it('mapea una reserva completa', () => {
    const resultado = mapReserva({
      id: 10,
      habitacion: { id: 1, numero: '101', tipo: 'DOBLE', precioPorNoche: 120.5 },
      huesped: { id: 2, nombreCompleto: 'Ana', dni: '12345678' },
      fechaInicio: '2026-06-01',
      fechaFin: '2026-06-04',
      noches: 3,
      estado: 'CONFIRMADA',
      precioPorNoche: 120.5,
      total: 361.5,
      observaciones: 'ok',
    });

    expect(resultado.id).toBe(10);
    expect(resultado.habitacion.numero).toBe('101');
    expect(resultado.huesped.dni).toBe('12345678');
    expect(resultado.estado).toBe('CONFIRMADA');
    expect(resultado.observaciones).toBe('ok');
  });

  it('rellena valores por defecto en reservas', () => {
    const resultado = mapReserva({});

    expect(resultado).toMatchObject({
      id: 0,
      fechaInicio: '',
      fechaFin: '',
      noches: 0,
      estado: 'CONFIRMADA',
      total: 0,
    });
    expect(resultado.habitacion.id).toBe(0);
    expect(resultado.huesped.id).toBe(0);
  });

  it('mapea el calendario y sus listas', () => {
    const resultado = mapCalendario({
      desde: '2026-06-01',
      hasta: '2026-06-15',
      habitaciones: [{ id: 1, numero: '101', tipo: 'DOBLE', precioPorNoche: 120.5 }],
      reservas: [{ id: 10, estado: 'CONFIRMADA' }],
    });

    expect(resultado.desde).toBe('2026-06-01');
    expect(resultado.habitaciones).toHaveLength(1);
    expect(resultado.reservas).toHaveLength(1);
  });

  it('mapea un calendario vacío con listas vacías', () => {
    const resultado = mapCalendario({});

    expect(resultado.desde).toBe('');
    expect(resultado.habitaciones).toEqual([]);
    expect(resultado.reservas).toEqual([]);
  });

  it('mapea un reporte completo', () => {
    const resultado = mapReporte({
      fechaInicio: '2026-01-01',
      fechaFin: '2026-01-31',
      totalHabitaciones: 3,
      nochesDisponibles: 90,
      nochesOcupadas: 30,
      porcentajeOcupacion: 33.33,
      ingresosTotales: 1500,
      generadoEn: '2026-02-01T10:00:00',
      generadoPor: 'admin',
      detalles: [
        {
          reservaId: 10,
          huesped: 'Ana',
          dni: '12345678',
          habitacion: '101',
          fechaInicio: '2026-01-01',
          fechaFin: '2026-01-03',
          nochesEnPeriodo: 2,
          estado: 'CONFIRMADA',
          importe: 200,
        },
      ],
    });

    expect(resultado.detalles).toHaveLength(1);
    expect(resultado.detalles[0].importe).toBe(200);
    expect(resultado.generadoPor).toBe('admin');
  });

  it('rellena valores por defecto en reportes y detalles', () => {
    const resultado = mapReporte({ detalles: [{}] });

    expect(resultado).toMatchObject({
      fechaInicio: '',
      totalHabitaciones: 0,
      porcentajeOcupacion: 0,
      generadoEn: '',
    });
    expect(resultado.detalles[0]).toMatchObject({ reservaId: 0, estado: 'CONFIRMADA', importe: 0 });
  });

  it('mapea el perfil y tolera campos vacíos', () => {
    expect(mapPerfil({ username: 'admin', nombre: 'Admin', roles: ['ADMIN'] }))
      .toEqual({ username: 'admin', nombre: 'Admin', roles: ['ADMIN'] });
    expect(mapPerfil({})).toEqual({ username: '', nombre: '', roles: [] });
  });
});
