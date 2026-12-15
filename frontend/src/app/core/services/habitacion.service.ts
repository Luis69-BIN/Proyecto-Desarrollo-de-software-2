import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, switchMap } from 'rxjs';
import { ApiConfiguration } from '../api-generated/api/api-configuration';
import * as api from '../api-generated/api/functions';
import { EstadoHabitacion, HabitacionRequest, HabitacionResponse } from '../models';
import type { HabitacionResponse as ApiHabitacion } from '../api-generated/api/models/habitacion-response';
import { cuerpoJson, mapHabitacion } from './api-mappers';

@Injectable({ providedIn: 'root' })
export class HabitacionService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);

  listar(estado?: EstadoHabitacion): Observable<HabitacionResponse[]> {
    return api
      .listar2(this.http, this.config.rootUrl, { estado })
      .pipe(
        switchMap((r) =>
          cuerpoJson<ApiHabitacion[]>(r.body).pipe(
            map((body) => (body ?? []).map(mapHabitacion)),
          ),
        ),
      );
  }

  disponibles(fechaInicio: string, fechaFin: string): Observable<HabitacionResponse[]> {
    return api
      .disponibles(this.http, this.config.rootUrl, { fechaInicio, fechaFin })
      .pipe(
        switchMap((r) =>
          cuerpoJson<ApiHabitacion[]>(r.body).pipe(
            map((body) => (body ?? []).map(mapHabitacion)),
          ),
        ),
      );
  }

  obtener(id: number): Observable<HabitacionResponse> {
    return api
      .obtener2(this.http, this.config.rootUrl, { id })
      .pipe(
        switchMap((r) =>
          cuerpoJson<ApiHabitacion>(r.body).pipe(map((body) => mapHabitacion(body ?? {}))),
        ),
      );
  }

  crear(request: HabitacionRequest): Observable<HabitacionResponse> {
    return api
      .crear2(this.http, this.config.rootUrl, { body: request })
      .pipe(
        switchMap((r) =>
          cuerpoJson<ApiHabitacion>(r.body).pipe(map((body) => mapHabitacion(body ?? {}))),
        ),
      );
  }

  actualizar(id: number, request: HabitacionRequest): Observable<HabitacionResponse> {
    return api
      .actualizar2(this.http, this.config.rootUrl, { id, body: request })
      .pipe(
        switchMap((r) =>
          cuerpoJson<ApiHabitacion>(r.body).pipe(map((body) => mapHabitacion(body ?? {}))),
        ),
      );
  }

  cambiarEstado(id: number, estado: EstadoHabitacion): Observable<HabitacionResponse> {
    return api
      .cambiarEstado(this.http, this.config.rootUrl, { id, body: { estado } })
      .pipe(
        switchMap((r) =>
          cuerpoJson<ApiHabitacion>(r.body).pipe(map((body) => mapHabitacion(body ?? {}))),
        ),
      );
  }

  eliminar(id: number): Observable<void> {
    return api.eliminar1(this.http, this.config.rootUrl, { id }).pipe(map(() => undefined));
  }
}
