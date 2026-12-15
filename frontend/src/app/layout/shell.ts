import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Avatar } from 'primeng/avatar';
import { Button } from 'primeng/button';
import { Tag } from 'primeng/tag';
import { AuthService } from '../core/auth/auth.service';
import { formatFecha, todayIso, diaCorto, diaNumero } from '../core/date.util';

interface NavItem {
  ruta: string;
  etiqueta: string;
  icono: string;
  roles?: string[];
}

@Component({
  selector: 'app-shell',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, Avatar, Button, Tag],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class ShellComponent {
  readonly auth = inject(AuthService);

  readonly sidebarAbierto = signal(false);
  readonly hoy = todayIso();

  private readonly items: NavItem[] = [
    { ruta: '/dashboard-admin', etiqueta: 'Dashboard', icono: 'pi pi-chart-line', roles: ['ADMIN'] },
    { ruta: '/calendario', etiqueta: 'Calendario', icono: 'pi pi-calendar' },
    { ruta: '/reservas', etiqueta: 'Reservas', icono: 'pi pi-book' },
    { ruta: '/habitaciones', etiqueta: 'Habitaciones', icono: 'pi pi-home' },
    { ruta: '/huespedes', etiqueta: 'Huéspedes', icono: 'pi pi-users' },
    { ruta: '/reportes', etiqueta: 'Reportes', icono: 'pi pi-file-pdf', roles: ['ADMIN'] },
  ];

  readonly visibles = computed(() =>
    this.items.filter(
      (item) => !item.roles || item.roles.some((rol) => this.auth.tieneRol(rol)),
    ),
  );

  readonly rolPrincipal = computed(() =>
    this.auth.esAdmin ? 'Administrador' : 'Recepcionista',
  );

  readonly inicial = computed(() => {
    const nombre = this.auth.nombre.trim();
    return nombre.length > 0 ? nombre.charAt(0).toUpperCase() : '?';
  });

  readonly severidadRol = computed(() => (this.auth.esAdmin ? 'warn' : 'success'));

  readonly fechaHoy = `${diaCorto(this.hoy)} ${diaNumero(this.hoy)} · ${formatFecha(this.hoy)}`;

  alternarSidebar(): void {
    this.sidebarAbierto.update((abierto) => !abierto);
  }

  cerrarSidebar(): void {
    this.sidebarAbierto.set(false);
  }

  salir(): void {
    this.auth.logout();
  }
}
