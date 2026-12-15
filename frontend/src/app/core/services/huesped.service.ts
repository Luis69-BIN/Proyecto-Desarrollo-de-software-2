import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, switchMap } from 'rxjs';
import { ApiConfiguration } from '../api-generated/api/api-configuration';
import * as api from '../api-generated/api/functions';
import { HuespedRequest, HuespedResponse } from '../models';
import type { HuespedResponse as ApiHuesped } from '../api-generated/api/models/huesped-response';
import { cuerpoJson, mapHuesped } from './api-mappers';

@Injectable({ providedIn: 'root' })
export class HuespedService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);

  listar(q?: string): Observable<HuespedResponse[]> {
    const filtro = (q ?? '').trim().toLowerCase();
    return api
      .listar1(this.http, this.config.rootUrl)
      .pipe(
        switchMap((r) =>
          cuerpoJson<ApiHuesped[]>(r.body).pipe(
            map((body) =>
              (body ?? [])
                .map(mapHuesped)
                .filter(
                  (g) =>
                    !filtro ||
                    g.nombreCompleto.toLowerCase().includes(filtro) ||
                    g.dni.toLowerCase().includes(filtro),
                ),
            ),
          ),
        ),
      );
  }

  obtener(id: number): Observable<HuespedResponse> {
    return api
      .obtener1(this.http, this.config.rootUrl, { id })
      .pipe(
        switchMap((r) =>
          cuerpoJson<ApiHuesped>(r.body).pipe(map((body) => mapHuesped(body ?? {}))),
        ),
      );
  }

  crear(request: HuespedRequest): Observable<HuespedResponse> {
    return api
      .crear1(this.http, this.config.rootUrl, { body: request })
      .pipe(
        switchMap((r) =>
          cuerpoJson<ApiHuesped>(r.body).pipe(map((body) => mapHuesped(body ?? {}))),
        ),
      );
  }

  actualizar(id: number, request: HuespedRequest): Observable<HuespedResponse> {
    return api
      .actualizar1(this.http, this.config.rootUrl, { id, body: request })
      .pipe(
        switchMap((r) =>
          cuerpoJson<ApiHuesped>(r.body).pipe(map((body) => mapHuesped(body ?? {}))),
        ),
      );
  }

  eliminar(id: number): Observable<void> {
    return api.eliminar(this.http, this.config.rootUrl, { id }).pipe(map(() => undefined));
  }
}
