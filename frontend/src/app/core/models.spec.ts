import { describe, expect, it } from 'vitest';
import {
  ESTADOS_HABITACION,
  ESTADOS_RESERVA,
  ESTADOS_RESERVA_INICIAL,
  TIPOS_HABITACION,
  etiquetaEstadoHabitacion,
  etiquetaEstadoReserva,
  etiquetaTipo,
} from './models';

describe('models', () => {
  it('expone los catálogos de opciones', () => {
    expect(TIPOS_HABITACION).toHaveLength(3);
    expect(ESTADOS_HABITACION).toHaveLength(4);
    expect(ESTADOS_RESERVA).toHaveLength(5);
    expect(ESTADOS_RESERVA_INICIAL).toHaveLength(2);
  });

  it('traduce los tipos de habitación', () => {
    expect(etiquetaTipo('DOBLE')).toBe('Doble');
    expect(etiquetaTipo('DESCONOCIDO' as never)).toBe('DESCONOCIDO');
  });

  it('traduce los estados de habitación', () => {
    expect(etiquetaEstadoHabitacion('MANTENIMIENTO')).toBe('Mantenimiento');
    expect(etiquetaEstadoHabitacion('OTRO' as never)).toBe('OTRO');
  });

  it('traduce los estados de reserva', () => {
    expect(etiquetaEstadoReserva('PENDIENTE_PAGO')).toBe('Pendiente de pago');
    expect(etiquetaEstadoReserva('OTRO' as never)).toBe('OTRO');
  });
});
