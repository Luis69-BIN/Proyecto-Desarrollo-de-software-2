import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

/**
 * Interceptor de errores: deja pasar el `HttpErrorResponse` para que las
 * facades muestren el `ProblemDetail` (RFC 7807) y evita reintentos silenciosos
 * en errores de cliente.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(
    catchError((error: HttpErrorResponse) => throwError(() => error)),
  );
