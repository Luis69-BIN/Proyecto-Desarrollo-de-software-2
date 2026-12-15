import type { CalendarioResponse as ApiCalendario } from '../api-generated/api/models/calendario-response';
import type { DetalleReporte as ApiDetalle } from '../api-generated/api/models/detalle-reporte';
import type { HabitacionResponse as ApiHabitacion } from '../api-generated/api/models/habitacion-response';
import type { HuespedResponse as ApiHuesped } from '../api-generated/api/models/huesped-response';
import type { PerfilResponse as ApiPerfil } from '../api-generated/api/models/perfil-response';
import type { ReporteOcupacionData as ApiReporte } from '../api-generated/api/models/reporte-ocupacion-data';
import type { ReservaResponse as ApiReserva } from '../api-generated/api/models/reserva-response';
import { Observable, from, map, of } from 'rxjs';
import {
  CalendarioResponse,
  DetalleReporte,
  EstadoHabitacion,
  EstadoReserva,
  HabitacionResumen,
  HabitacionResponse,
  HuespedResumen,
  HuespedResponse,
  PerfilResponse,
  ReporteOcupacionResponse,
  ReservaResponse,
  TipoHabitacion,
} from '../models';

/**
 * El cliente generado por ng-openapi-gen usa `responseType: 'blob'` para todos
 * los endpoints JSON (el OpenAPI declara un tipo de contenido comodín), así
 * que el cuerpo llega como Blob sin parsear. Este helper lo convierte a JSON
 * tipado y deja pasar tal cual cualquier valor ya parseado (p. ej. en pruebas).
 */
export function cuerpoJson<T>(body: unknown): Observable<T> {
  if (body instanceof Blob) {
    return from(body.text()).pipe(
      map((text) => (text ? (JSON.parse(text) as T) : (null as unknown as T))),
    );
  }
  return of(body as T);
}

/**
 * Adaptadores entre los modelos generados por OpenAPI (campos opcionales) y los
 * modelos de dominio que consumen las facades y las vistas (campos requeridos).
 */
export function mapHabitacion(h: ApiHabitacion): HabitacionResponse {
  return {
    id: h.id ?? 0,
    numero: h.numero ?? '',
    tipo: (h.tipo ?? 'PERSONAL') as TipoHabitacion,
    precioPorNoche: h.precioPorNoche ?? 0,
    estado: (h.estado ?? 'DISPONIBLE') as EstadoHabitacion,
    creadoEn: h.creadoEn,
    actualizadoEn: h.actualizadoEn,
  };
}

export function mapHabitacionResumen(h: ApiHabitacion | undefined): HabitacionResumen {
  return {
    id: h?.id ?? 0,
    numero: h?.numero ?? '',
    tipo: (h?.tipo ?? 'PERSONAL') as TipoHabitacion,
    precioPorNoche: h?.precioPorNoche ?? 0,
  };
}

export function mapHuesped(g: ApiHuesped): HuespedResponse {
  return {
    id: g.id ?? 0,
    nombreCompleto: g.nombreCompleto ?? '',
    dni: g.dni ?? '',
    telefono: g.telefono ?? '',
    lugarProcedencia: g.lugarProcedencia ?? '',
    creadoEn: g.creadoEn,
    actualizadoEn: g.actualizadoEn,
  };
}

export function mapHuespedResumen(g: ApiReserva['huesped']): HuespedResumen {
  return {
    id: g?.id ?? 0,
    nombreCompleto: g?.nombreCompleto ?? '',
    dni: g?.dni ?? '',
  };
}

export function mapReserva(r: ApiReserva): ReservaResponse {
  return {
    id: r.id ?? 0,
    habitacion: mapHabitacionResumen(r.habitacion),
    huesped: mapHuespedResumen(r.huesped),
    fechaInicio: r.fechaInicio ?? '',
    fechaFin: r.fechaFin ?? '',
    noches: r.noches ?? 0,
    estado: (r.estado ?? 'CONFIRMADA') as EstadoReserva,
    precioPorNoche: r.precioPorNoche ?? 0,
    total: r.total ?? 0,
    observaciones: r.observaciones,
    creadoEn: r.creadoEn,
    actualizadoEn: r.actualizadoEn,
  };
}

export function mapCalendario(c: ApiCalendario): CalendarioResponse {
  return {
    desde: c.desde ?? '',
    hasta: c.hasta ?? '',
    habitaciones: (c.habitaciones ?? []).map(mapHabitacion),
    reservas: (c.reservas ?? []).map(mapReserva),
  };
}

function mapDetalle(d: ApiDetalle): DetalleReporte {
  return {
    reservaId: d.reservaId ?? 0,
    huesped: d.huesped ?? '',
    dni: d.dni ?? '',
    habitacion: d.habitacion ?? '',
    fechaInicio: d.fechaInicio ?? '',
    fechaFin: d.fechaFin ?? '',
    nochesEnPeriodo: d.nochesEnPeriodo ?? 0,
    estado: (d.estado ?? 'CONFIRMADA') as EstadoReserva,
    importe: d.importe ?? 0,
  };
}

export function mapReporte(r: ApiReporte): ReporteOcupacionResponse {
  return {
    fechaInicio: r.fechaInicio ?? '',
    fechaFin: r.fechaFin ?? '',
    totalHabitaciones: r.totalHabitaciones ?? 0,
    nochesDisponibles: r.nochesDisponibles ?? 0,
    nochesOcupadas: r.nochesOcupadas ?? 0,
    porcentajeOcupacion: r.porcentajeOcupacion ?? 0,
    ingresosTotales: r.ingresosTotales ?? 0,
    detalles: (r.detalles ?? []).map(mapDetalle),
    generadoEn: r.generadoEn ?? '',
    generadoPor: r.generadoPor ?? '',
  };
}

export function mapPerfil(p: ApiPerfil): PerfilResponse {
  return {
    username: p.username ?? '',
    nombre: p.nombre ?? '',
    roles: p.roles ?? [],
  };
}
