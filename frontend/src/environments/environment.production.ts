// Configuración usada SOLO en el build de producción (angular.json hace el
// fileReplacement de environment.ts -> environment.production.ts).
//
// La URL de Keycloak se reemplaza en tiempo de build por el Dockerfile
// (ARG KEYCLOAK_URL). El valor por defecto permite compilar localmente.
export const environment = {
  production: true,
  apiUrl: '/api',
  primeLicense: '',
  keycloak: {
    url: 'http://localhost:8081',
    realm: 'choquequirao',
    clientId: 'choquequirao-frontend',
  },
};
