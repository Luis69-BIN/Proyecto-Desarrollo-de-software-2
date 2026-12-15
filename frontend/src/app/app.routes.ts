import { Routes } from '@angular/router';
import { authGuard, rolesGuard } from './core/auth/auth.guards';
import { ShellComponent } from './layout/shell';

export const routes: Routes = [
  // Dashboard de Administrador (capa visual). Standalone, sin tocar el shell.
  // No borra nada; solo añade una ruta. Sin backend/BD; botones sin lógica.
  {
    path: 'dashboard-admin',
    title: 'Dashboard Administrador',
    canActivate: [authGuard, rolesGuard],
    data: { roles: ['ADMIN'] },
    loadComponent: () =>
      import('./features/dashboard-admin/dashboard-admin').then((m) => m.DashboardAdminComponent),
  },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'calendario' },
      {
        path: 'calendario',
        title: 'Calendario · Reservas Choquequirao',
        loadComponent: () =>
          import('./features/calendario/calendario').then((m) => m.CalendarioComponent),
      },
      {
        path: 'reservas',
        title: 'Reservas · Reservas Choquequirao',
        loadComponent: () => import('./features/reservas/reservas').then((m) => m.ReservasComponent),
      },
      {
        path: 'habitaciones',
        title: 'Habitaciones · Reservas Choquequirao',
        loadComponent: () =>
          import('./features/habitaciones/habitaciones').then((m) => m.HabitacionesComponent),
      },
      {
        path: 'huespedes',
        title: 'Huéspedes · Reservas Choquequirao',
        loadComponent: () => import('./features/huespedes/huespedes').then((m) => m.HuespedesComponent),
      },
      {
        path: 'reportes',
        title: 'Reportes · Reservas Choquequirao',
        canActivate: [rolesGuard],
        data: { roles: ['ADMIN'] },
        loadComponent: () => import('./features/reportes/reportes').then((m) => m.ReportesComponent),
      },
      {
        path: 'no-autorizado',
        title: 'Sin acceso · Reservas Choquequirao',
        loadComponent: () =>
          import('./features/no-autorizado/no-autorizado').then((m) => m.NoAutorizadoComponent),
      },
      { path: '**', redirectTo: 'calendario' },
    ],
  },
];
