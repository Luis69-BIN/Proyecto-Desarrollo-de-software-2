import { check, sleep } from 'k6';
import http from 'k6/http';
import { BASE_URL, obtenerToken, cabeceras } from '../helpers/auth.js';

/**
 * Prueba de carga (K6) — perfil LOAD.
 * Ramp-up gradual: 5 usuarios virtuales durante 5 min, sostén 3 min, ramp-down 2 min.
 * Escenario: listado de reservas con filtro de estado (operación de lectura crítica).
 */
export const options = {
  stages: [
    { duration: '2m', target: 5 },
    { duration: '3m', target: 5 },
    { duration: '2m', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.05'], // <5% de errores HTTP
    http_req_duration: ['p(95)<2000'], // p95 < 2s
    checks: ['rate>0.95'],
  },
};

export default function () {
  const token = obtenerToken();
  const res = http.get(
    `${BASE_URL}/api/reservas?estado=CONFIRMADA&desde=2026-01-01&hasta=2026-12-31`,
    { headers: cabeceras(token) },
  );

  check(res, {
    'GET /api/reservas responde 200': (r) => r.status === 200,
  });

  sleep(2);
}
