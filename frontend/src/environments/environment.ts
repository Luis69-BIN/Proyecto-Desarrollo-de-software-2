export const environment = {
  production: false,
  apiUrl: '/api',
  // Llave PrimeUI (PrimeNG v22). Para uso académico la Community License es
  // gratuita: regístrala en https://primeui.dev/licenses/community y pega la
  // llave aquí. Mientras esté vacía, PrimeNG muestra el aviso "Invalid
  // PrimeUI License" en la esquina inferior derecha.
  primeLicense: '',
  keycloak: {
    url: 'http://localhost:8081',
    realm: 'choquequirao',
    clientId: 'choquequirao-frontend',
  },
};
