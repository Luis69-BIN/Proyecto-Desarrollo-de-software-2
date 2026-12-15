import { Injectable, inject } from '@angular/core';
import Keycloak from 'keycloak-js';

/**
 * Envoltorio tipado sobre la instancia de keycloak-js provista por `provideKeycloak`.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly keycloak = inject(Keycloak);

  get autenticado(): boolean {
    return this.keycloak.authenticated === true;
  }

  get username(): string {
    const token = this.keycloak.tokenParsed;
    return (token?.['preferred_username'] as string | undefined) ?? 'usuario';
  }

  get nombre(): string {
    const token = this.keycloak.tokenParsed;
    if (!token) {
      return this.username;
    }
    const nombreCompleto = token['name'] as string | undefined;
    if (nombreCompleto) {
      return nombreCompleto;
    }
    const nombres = [token['given_name'], token['family_name']].filter(Boolean).join(' ');
    return nombres || this.username;
  }

  get email(): string {
    return (this.keycloak.tokenParsed?.['email'] as string | undefined) ?? '';
  }

  get roles(): string[] {
    const realmAccess = this.keycloak.tokenParsed?.['realm_access'] as
      | { roles?: string[] }
      | undefined;
    return (realmAccess?.roles ?? []).map((rol) => rol.toUpperCase());
  }

  tieneRol(rol: string): boolean {
    return this.roles.includes(rol.toUpperCase());
  }

  get esAdmin(): boolean {
    return this.tieneRol('ADMIN');
  }

  login(): Promise<void> {
    return this.keycloak.login({ redirectUri: `${window.location.origin}/` });
  }

  logout(): Promise<void> {
    return this.keycloak.logout({ redirectUri: window.location.origin });
  }

  /** Renueva el token si está por expirar. */
  async asegurarToken(): Promise<void> {
    try {
      await this.keycloak.updateToken(30);
    } catch {
      await this.login();
    }
  }
}
