import { check, sleep } from 'k6';
import http from 'k6/http';
import { BASE_URL, obtenerToken, cabeceras } from '../helpers/auth.js';

/**
 * Smoke test (K6) — sanoamiento post-despliegue / verificación rápida.
 * 1 usuario virtual, 1 iteración por escenario.
 * Objetivo: confirmar que el flujo crítico (auth -> listado de habitaciones)
 * responde correctamente antes de pasar a pruebas de carga.
 */
export const options = {
  stages: [{ duration: '15s', target: 1 }],
  thresholds: {
    http_req_failed: ['rate<0.01'], // <1% de errores HTTP permitidos
    http_req_duration: ['p(95)<800'], // p95 < 800ms
    checks: ['rate>0.95'], // >95% de checks exitosos
  },
};

export default function () {
  const token = obtenerToken();
  const res = http.get(`${BASE_URL}/api/habitaciones`, { headers: cabeceras(token) });

  check(res, {
    'GET /api/habitaciones responde 200': (r) => r.status === 200,
  });

  sleep(1);
}
