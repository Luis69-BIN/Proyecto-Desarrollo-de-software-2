import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, switchMap } from 'rxjs';
import { ApiConfiguration } from '../api-generated/api/api-configuration';
import * as api from '../api-generated/api/functions';
import { ReporteOcupacionResponse } from '../models';
import type { ReporteOcupacionData as ApiReporte } from '../api-generated/api/models/reporte-ocupacion-data';
import { cuerpoJson, mapReporte } from './api-mappers';

export interface ReportePdf {
  blob: Blob;
  nombre: string;
}

@Injectable({ providedIn: 'root' })
export class ReporteService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);

  calcular(fechaInicio: string, fechaFin: string): Observable<ReporteOcupacionResponse> {
    return api
      .ocupacion(this.http, this.config.rootUrl, { fechaInicio, fechaFin })
      .pipe(
        switchMap((r) =>
          cuerpoJson<ApiReporte>(r.body).pipe(map((body) => mapReporte(body ?? {}))),
        ),
      );
  }

  descargarPdf(fechaInicio: string, fechaFin: string): Observable<ReportePdf> {
    return api
      .ocupacionPdf(this.http, this.config.rootUrl, { fechaInicio, fechaFin })
      .pipe(
        map((r) => ({
          blob: r.body as unknown as Blob,
          nombre: this.nombreArchivo(
            r.headers.get('Content-Disposition'),
            fechaInicio,
            fechaFin,
          ),
        })),
      );
  }

  private nombreArchivo(contentDisposition: string | null, desde: string, hasta: string): string {
    if (contentDisposition) {
      const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(contentDisposition);
      if (utf8?.[1]) {
        return decodeURIComponent(utf8[1]);
      }
      const simple = /filename="?([^";]+)"?/i.exec(contentDisposition);
      if (simple?.[1]) {
        return simple[1];
      }
    }
    return `reporte-ocupacion-${desde}-${hasta}.pdf`;
  }
}
