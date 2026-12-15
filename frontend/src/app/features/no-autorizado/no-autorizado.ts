import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Avatar } from 'primeng/avatar';
import { Button } from 'primeng/button';
import { Card } from 'primeng/card';
import { Tag } from 'primeng/tag';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-no-autorizado',
  imports: [RouterLink, Avatar, Button, Card, Tag],
  template: `
    <p-card class="sin-acceso">
      <div class="icono">
        <p-avatar icon="pi pi-shield" shape="circle" size="xlarge" styleClass="avatar-bloqueo" />
      </div>
      <h1>Acceso restringido</h1>
      <p>
        Tu cuenta <strong>{{ auth.username }}</strong> no tiene el rol necesario para ver esta
        sección. Si crees que es un error, contacta al administrador del sistema.
      </p>

      <div class="roles">
        <span class="texto-muted texto-pequeno">Roles actuales:</span>
        @for (rol of auth.roles; track rol) {
          <p-tag severity="warn" icon="pi pi-key" [value]="rol" />
        } @empty {
          <p-tag severity="danger" value="SIN ROLES" />
        }
      </div>

      <div class="acciones">
        <p-button label="Ir al calendario" icon="pi pi-calendar" routerLink="/calendario" />
        <p-button
          label="Cerrar sesión"
          icon="pi pi-sign-out"
          severity="secondary"
          [outlined]="true"
          (click)="auth.logout()"
        />
      </div>
    </p-card>
  `,
  styles: [
    `
      :host ::ng-deep .sin-acceso {
        max-width: 560px;
        margin: 8vh auto 0;
        text-align: center;
        padding: 12px 8px;
      }

      :host ::ng-deep .sin-acceso .p-card-body {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
      }

      .icono {
        margin-bottom: 14px;
      }

      :host ::ng-deep .avatar-bloqueo {
        background: var(--danger-soft);
        color: var(--danger);
        width: 76px;
        height: 76px;
      }

      :host ::ng-deep .avatar-bloqueo .p-avatar-icon {
        font-size: 2rem;
      }

      h1 {
        font-size: 1.45rem;
        margin-bottom: 10px;
      }

      p {
        color: var(--muted);
        font-size: 0.92rem;
        line-height: 1.55;
        max-width: 440px;
      }

      .roles {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        align-items: center;
        gap: 8px;
        margin: 22px 0;
      }

      .acciones {
        display: flex;
        justify-content: center;
        flex-wrap: wrap;
        gap: 10px;
      }
    `,
  ],
})
export class NoAutorizadoComponent {
  readonly auth = inject(AuthService);
}
