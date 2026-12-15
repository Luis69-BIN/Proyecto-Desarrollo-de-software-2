import { check, sleep } from 'k6';
import http from 'k6/http';
import { BASE_URL, obtenerToken, cabeceras } from '../helpers/auth.js';

/**
 * Prueba de estrés (K6) — perfil STRESS.
 * Ramp-up progresivo para buscar el punto de quiebre: 10 -> 30 -> 50 usuarios virtuales.
 * Escenario: disponibilidad de habitaciones (lectura con query param).
 */
export const options = {
  stages: [
    { duration: '2m', target: 10 },
    { duration: '2m', target: 30 },
    { duration: '2m', target: 50 },
    { duration: '2m', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.10'], // <10% de errores HTTP bajo estrés
    http_req_duration: ['p(95)<5000'], // p95 < 5s
    checks: ['rate>0.90'],
  },
};

export default function () {
  const token = obtenerToken();
  const res = http.get(
    `${BASE_URL}/api/habitaciones/disponibles?fechaInicio=2026-12-01&fechaFin=2026-12-31`,
    { headers: cabeceras(token) },
  );

  check(res, {
    'GET /api/habitaciones/disponibles responde 200': (r) => r.status === 200,
  });

  sleep(1);
}
