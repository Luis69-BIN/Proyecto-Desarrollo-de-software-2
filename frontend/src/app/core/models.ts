export type TipoHabitacion = 'PERSONAL' | 'DOBLE' | 'MATRIMONIAL';

export type EstadoHabitacion = 'DISPONIBLE' | 'OCUPADA' | 'LIMPIEZA' | 'MANTENIMIENTO';

export type EstadoReserva =
  | 'CONFIRMADA'
  | 'PENDIENTE_PAGO'
  | 'CHECK_IN'
  | 'CHECK_OUT'
  | 'CANCELADA';

export interface HabitacionResponse {
  id: number;
  numero: string;
  tipo: TipoHabitacion;
  precioPorNoche: number;
  estado: EstadoHabitacion;
  creadoEn?: string;
  actualizadoEn?: string;
}

export interface HabitacionResumen {
  id: number;
  numero: string;
  tipo: TipoHabitacion;
  precioPorNoche: number;
}

export interface HuespedResponse {
  id: number;
  nombreCompleto: string;
  dni: string;
  telefono: string;
  lugarProcedencia: string;
  creadoEn?: string;
  actualizadoEn?: string;
}

export interface HuespedResumen {
  id: number;
  nombreCompleto: string;
  dni: string;
}

export interface ReservaResponse {
  id: number;
  habitacion: HabitacionResumen;
  huesped: HuespedResumen;
  fechaInicio: string;
  fechaFin: string;
  noches: number;
  estado: EstadoReserva;
  precioPorNoche: number;
  total: number;
  observaciones?: string;
  creadoEn?: string;
  actualizadoEn?: string;
}

export interface CalendarioResponse {
  desde: string;
  hasta: string;
  habitaciones: HabitacionResponse[];
  reservas: ReservaResponse[];
}

export interface PerfilResponse {
  username: string;
  nombre: string;
  roles: string[];
}

export interface DetalleReporte {
  reservaId: number;
  huesped: string;
  dni: string;
  habitacion: string;
  fechaInicio: string;
  fechaFin: string;
  nochesEnPeriodo: number;
  estado: EstadoReserva;
  importe: number;
}

export interface ReporteOcupacionResponse {
  fechaInicio: string;
  fechaFin: string;
  totalHabitaciones: number;
  nochesDisponibles: number;
  nochesOcupadas: number;
  porcentajeOcupacion: number;
  ingresosTotales: number;
  detalles: DetalleReporte[];
  generadoEn: string;
  generadoPor: string;
}

export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  habitacionesLibres?: HabitacionResumen[];
  errores?: Record<string, string>;
}

export interface HabitacionRequest {
  numero: string;
  tipo: TipoHabitacion;
  precioPorNoche: number;
  estado?: EstadoHabitacion;
}

export interface HuespedRequest {
  nombreCompleto: string;
  dni: string;
  telefono: string;
  lugarProcedencia: string;
}

export interface CrearReservaRequest {
  habitacionId: number;
  huespedId: number;
  fechaInicio: string;
  fechaFin: string;
  estadoInicial?: Extract<EstadoReserva, 'CONFIRMADA' | 'PENDIENTE_PAGO'>;
  observaciones?: string;
}

export interface ActualizarReservaRequest {
  habitacionId: number;
  huespedId: number;
  fechaInicio: string;
  fechaFin: string;
  observaciones?: string;
}

export interface Opcion<T extends string> {
  valor: T;
  etiqueta: string;
}

export const TIPOS_HABITACION: Opcion<TipoHabitacion>[] = [
  { valor: 'PERSONAL', etiqueta: 'Personal' },
  { valor: 'DOBLE', etiqueta: 'Doble' },
  { valor: 'MATRIMONIAL', etiqueta: 'Matrimonial' },
];

export const ESTADOS_HABITACION: Opcion<EstadoHabitacion>[] = [
  { valor: 'DISPONIBLE', etiqueta: 'Disponible' },
  { valor: 'OCUPADA', etiqueta: 'Ocupada' },
  { valor: 'LIMPIEZA', etiqueta: 'Limpieza' },
  { valor: 'MANTENIMIENTO', etiqueta: 'Mantenimiento' },
];

export const ESTADOS_RESERVA: Opcion<EstadoReserva>[] = [
  { valor: 'CONFIRMADA', etiqueta: 'Confirmada' },
  { valor: 'PENDIENTE_PAGO', etiqueta: 'Pendiente de pago' },
  { valor: 'CHECK_IN', etiqueta: 'Check-in' },
  { valor: 'CHECK_OUT', etiqueta: 'Check-out' },
  { valor: 'CANCELADA', etiqueta: 'Cancelada' },
];

export const ESTADOS_RESERVA_INICIAL: Opcion<'CONFIRMADA' | 'PENDIENTE_PAGO'>[] = [
  { valor: 'CONFIRMADA', etiqueta: 'Confirmada' },
  { valor: 'PENDIENTE_PAGO', etiqueta: 'Pendiente de pago' },
];

export function etiquetaTipo(tipo: TipoHabitacion): string {
  return TIPOS_HABITACION.find((t) => t.valor === tipo)?.etiqueta ?? tipo;
}

export function etiquetaEstadoHabitacion(estado: EstadoHabitacion): string {
  return ESTADOS_HABITACION.find((e) => e.valor === estado)?.etiqueta ?? estado;
}

export function etiquetaEstadoReserva(estado: EstadoReserva): string {
  return ESTADOS_RESERVA.find((e) => e.valor === estado)?.etiqueta ?? estado;
}
