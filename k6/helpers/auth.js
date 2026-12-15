import http from 'k6/http';

export const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';
export const KEYCLOAK_URL = __ENV.KEYCLOAK_URL || 'http://localhost:8081';
export const REALM = __ENV.REALM || 'choquequirao';
export const CLIENT_ID = __ENV.CLIENT_ID || 'choquequirao-frontend';
export const USERNAME = __ENV.KC_USERNAME || 'admin';
export const PASSWORD = __ENV.KC_PASSWORD || 'Admin123*';

/**
 * Obtiene un token Bearer vía flujo "password" (Resource Owner Password Credentials)
 * habilitado en el realm `choquequirao` para las pruebas locales (K6).
 * La SPA usa Authorization Code + PKCE; este helper es exclusivo para tests de
 * rendimiento/estrés contra la API.
 */
export function obtenerToken() {
  const res = http.post(
    `${KEYCLOAK_URL}/realms/${REALM}/protocol/openid-connect/token`,
    `grant_type=password&client_id=${CLIENT_ID}&username=${USERNAME}&password=${PASSWORD}&scope=openid`,
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
  );
  const body = res.json();
  if (res.status !== 200 || !body.access_token) {
    throw new Error(
      `[k6-auth] No se pudo obtener el token de acceso: status=${res.status} body=${JSON.stringify(body)}`,
    );
  }
  return body.access_token;
}

export function cabeceras(token) {
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
}
