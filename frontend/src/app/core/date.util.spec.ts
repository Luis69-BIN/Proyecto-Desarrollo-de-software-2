import { describe, expect, it } from 'vitest';
import {
  addDays,
  diffDays,
  eachDay,
  finDeMes,
  formatFecha,
  inicioDeMes,
  parseIso,
  toIso,
} from './date.util';

describe('date.util', () => {
  it('convierte ISO a Date y de vuelta sin desfase de zona horaria', () => {
    expect(toIso(parseIso('2026-12-05'))).toBe('2026-12-05');
  });

  it('suma días cruzando de año', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('calcula la cantidad de noches', () => {
    expect(diffDays('2026-12-05', '2026-12-08')).toBe(3);
    expect(diffDays('2026-12-05', '2026-12-05')).toBe(0);
  });

  it('genera los días del rango sin incluir la fecha final', () => {
    expect(eachDay('2026-12-05', '2026-12-08')).toEqual([
      '2026-12-05',
      '2026-12-06',
      '2026-12-07',
    ]);
  });

  it('formatea fechas para mostrar en pantalla', () => {
    expect(formatFecha('2026-12-05')).toBe('05/12/2026');
    expect(formatFecha('')).toBe('—');
  });

  it('calcula el inicio y el fin del mes actual', () => {
    expect(inicioDeMes().endsWith('-01')).toBe(true);
    expect(finDeMes() >= inicioDeMes()).toBe(true);
  });
});
