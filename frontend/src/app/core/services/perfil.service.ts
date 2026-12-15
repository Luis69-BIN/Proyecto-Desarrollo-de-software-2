import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, switchMap } from 'rxjs';
import { ApiConfiguration } from '../api-generated/api/api-configuration';
import * as api from '../api-generated/api/functions';
import { PerfilResponse } from '../models';
import type { PerfilResponse as ApiPerfil } from '../api-generated/api/models/perfil-response';
import { cuerpoJson, mapPerfil } from './api-mappers';

@Injectable({ providedIn: 'root' })
export class PerfilService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);

  obtener(): Observable<PerfilResponse> {
    return api
      .perfil(this.http, this.config.rootUrl)
      .pipe(
        switchMap((r) =>
          cuerpoJson<ApiPerfil>(r.body).pipe(map((body) => mapPerfil(body ?? {}))),
        ),
      );
  }
}
