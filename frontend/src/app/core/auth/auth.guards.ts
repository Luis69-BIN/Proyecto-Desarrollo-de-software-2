import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { createAuthGuard } from 'keycloak-angular';

/** Exige sesión iniciada; si no la hay, inicia el flujo de login de Keycloak. */
export const authGuard: CanActivateFn = createAuthGuard(async (_route, state, data) => {
  if (data.authenticated) {
    return true;
  }
  await data.keycloak.login({
    redirectUri: `${window.location.origin}${state.url}`,
  });
  return false;
});

/**
 * Exige que el usuario tenga al menos uno de los roles indicados en
 * `route.data['roles']`. Si no los tiene, redirige a /no-autorizado.
 */
export const rolesGuard: CanActivateFn = createAuthGuard(async (route, _state, data) => {
  if (!data.authenticated) {
    return false;
  }

  const requeridos = (route.data['roles'] as string[] | undefined) ?? [];
  if (requeridos.length === 0) {
    return true;
  }

  const roles = data.grantedRoles.realmRoles.map((rol) => rol.toUpperCase());
  const permitido = requeridos.some((rol) => roles.includes(rol.toUpperCase()));
  return permitido ? true : inject(Router).createUrlTree(['/no-autorizado']);
});
