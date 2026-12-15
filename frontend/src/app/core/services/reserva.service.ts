import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, switchMap } from 'rxjs';
import { ApiConfiguration } from '../api-generated/api/api-configuration';
import * as api from '../api-generated/api/functions';
import {
  ActualizarReservaRequest,
  CalendarioResponse,
  CrearReservaRequest,
  EstadoReserva,
  ReservaResponse,
} from '../models';
import type { CalendarioResponse as ApiCalendario } from '../api-generated/api/models/calendario-response';
import type { ReservaResponse as ApiReserva } from '../api-generated/api/models/reserva-response';
import { cuerpoJson, mapCalendario, mapReserva } from './api-mappers';

export interface FiltroReservas {
  estado?: EstadoReserva | '';
  habitacionId?: number | null;
  desde?: string;
  hasta?: string;
}

@Injectable({ providedIn: 'root' })
export class ReservaService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);

  listar(filtro: FiltroReservas = {}): Observable<ReservaResponse[]> {
    return api
      .listar(this.http, this.config.rootUrl, {
        estado: filtro.estado || undefined,
        habitacionId: filtro.habitacionId ?? undefined,
        desde: filtro.desde,
        hasta: filtro.hasta,
      })
      .pipe(
        switchMap((r) =>
          cuerpoJson<ApiReserva[]>(r.body).pipe(
            map((body) => (body ?? []).map(mapReserva)),
          ),
        ),
      );
  }

  calendario(desde: string, hasta: string): Observable<CalendarioResponse> {
    return api
      .calendario(this.http, this.config.rootUrl, { desde, hasta })
      .pipe(
        switchMap((r) =>
          cuerpoJson<ApiCalendario>(r.body).pipe(
            map((body) => mapCalendario(body ?? {})),
          ),
        ),
      );
  }

  obtener(id: number): Observable<ReservaResponse> {
    return api
      .obtener(this.http, this.config.rootUrl, { id })
      .pipe(
        switchMap((r) =>
          cuerpoJson<ApiReserva>(r.body).pipe(map((body) => mapReserva(body ?? {}))),
        ),
      );
  }

  crear(request: CrearReservaRequest): Observable<ReservaResponse> {
    return api
      .crear(this.http, this.config.rootUrl, { body: request })
      .pipe(
        switchMap((r) =>
          cuerpoJson<ApiReserva>(r.body).pipe(map((body) => mapReserva(body ?? {}))),
        ),
      );
  }

  actualizar(id: number, request: ActualizarReservaRequest): Observable<ReservaResponse> {
    return api
      .actualizar(this.http, this.config.rootUrl, { id, body: request })
      .pipe(
        switchMap((r) =>
          cuerpoJson<ApiReserva>(r.body).pipe(map((body) => mapReserva(body ?? {}))),
        ),
      );
  }

  confirmar(id: number): Observable<ReservaResponse> {
    return api
      .confirmar(this.http, this.config.rootUrl, { id })
      .pipe(
        switchMap((r) =>
          cuerpoJson<ApiReserva>(r.body).pipe(map((body) => mapReserva(body ?? {}))),
        ),
      );
  }

  checkIn(id: number): Observable<ReservaResponse> {
    return api
      .checkIn(this.http, this.config.rootUrl, { id })
      .pipe(
        switchMap((r) =>
          cuerpoJson<ApiReserva>(r.body).pipe(map((body) => mapReserva(body ?? {}))),
        ),
      );
  }

  checkOut(id: number): Observable<ReservaResponse> {
    return api
      .checkOut(this.http, this.config.rootUrl, { id })
      .pipe(
        switchMap((r) =>
          cuerpoJson<ApiReserva>(r.body).pipe(map((body) => mapReserva(body ?? {}))),
        ),
      );
  }

  cancelar(id: number): Observable<ReservaResponse> {
    return api
      .cancelar(this.http, this.config.rootUrl, { id })
      .pipe(
        switchMap((r) =>
          cuerpoJson<ApiReserva>(r.body).pipe(map((body) => mapReserva(body ?? {}))),
        ),
      );
  }
}
