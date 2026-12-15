const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

const DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

const dos = (valor: number): string => String(valor).padStart(2, '0');

/** Fecha local en formato ISO (yyyy-MM-dd), sin desfase por zona horaria. */
export function toIso(fecha: Date): string {
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}

/** Interpreta yyyy-MM-dd como fecha local a mediodía (evita problemas de DST). */
export function parseIso(iso: string): Date {
  const [anio, mes, dia] = iso.split('-').map(Number);
  return new Date(anio, (mes ?? 1) - 1, dia ?? 1, 12, 0, 0, 0);
}

export function todayIso(): string {
  return toIso(new Date());
}

export function addDays(iso: string, dias: number): string {
  const fecha = parseIso(iso);
  fecha.setDate(fecha.getDate() + dias);
  return toIso(fecha);
}

export function diffDays(desde: string, hasta: string): number {
  const milisegundos = parseIso(hasta).getTime() - parseIso(desde).getTime();
  return Math.round(milisegundos / 86_400_000);
}

export function eachDay(desde: string, hasta: string): string[] {
  const dias: string[] = [];
  let actual = desde;
  let guardia = 0;
  while (actual < hasta && guardia < 400) {
    dias.push(actual);
    actual = addDays(actual, 1);
    guardia += 1;
  }
  return dias;
}

/** dd/MM/yyyy para mostrar en pantalla. */
export function formatFecha(iso: string): string {
  if (!iso) {
    return '—';
  }
  const [anio, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${anio}`;
}

export function formatFechaHora(valor?: string): string {
  if (!valor) {
    return '—';
  }
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) {
    return valor;
  }
  return `${fecha.toLocaleDateString('es-PE')} ${fecha.toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}

export function diaCorto(iso: string): string {
  return DIAS_CORTOS[parseIso(iso).getDay()];
}

export function diaNumero(iso: string): string {
  return String(parseIso(iso).getDate());
}

export function nombreMes(iso: string): string {
  const fecha = parseIso(iso);
  return `${MESES[fecha.getMonth()]} ${fecha.getFullYear()}`;
}

export function esFinDeSemana(iso: string): boolean {
  const dia = parseIso(iso).getDay();
  return dia === 0 || dia === 6;
}

export function esHoy(iso: string): boolean {
  return iso === todayIso();
}

export function rangoPorDefecto(dias = 14): { desde: string; hasta: string } {
  const desde = todayIso();
  return { desde, hasta: addDays(desde, dias) };
}

/** Primer día del mes actual, útil para reportes. */
export function inicioDeMes(): string {
  const hoy = new Date();
  return toIso(new Date(hoy.getFullYear(), hoy.getMonth(), 1));
}

/** Último día del mes actual. */
export function finDeMes(): string {
  const hoy = new Date();
  return toIso(new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0));
}
