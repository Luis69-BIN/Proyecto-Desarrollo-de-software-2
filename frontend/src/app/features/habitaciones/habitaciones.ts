import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from 'primeng/button';
import { Card } from 'primeng/card';
import { Message } from 'primeng/message';
import { ProgressSpinner } from 'primeng/progressspinner';
import { Select } from 'primeng/select';
import { Tag } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import {
  ESTADOS_HABITACION,
  EstadoHabitacion,
  HabitacionResponse,
  etiquetaEstadoHabitacion,
  etiquetaTipo,
} from '../../core/models';
import { AuthService } from '../../core/auth/auth.service';
import { HabitacionesFacade } from '../../core/facades/habitaciones.facade';
import { ToastService } from '../../core/services/toast.service';
import { HabitacionFormComponent } from './habitacion-form';

type SeveridadTag = 'success' | 'warn' | 'info' | 'secondary' | 'danger';

@Component({
  selector: 'app-habitaciones',
  imports: [
    FormsModule,
    Button,
    Card,
    Message,
    ProgressSpinner,
    Select,
    Tag,
    TooltipModule,
    HabitacionFormComponent,
  ],
  templateUrl: './habitaciones.html',
  styleUrl: './habitaciones.scss',
})
export class HabitacionesComponent implements OnInit {
  private readonly facade = inject(HabitacionesFacade);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);

  readonly estados = ESTADOS_HABITACION;
  readonly etiquetaTipo = etiquetaTipo;
  readonly etiquetaEstadoHabitacion = etiquetaEstadoHabitacion;

  readonly filtroOpciones = [
    { label: 'Todos los estados', value: '' },
    ...ESTADOS_HABITACION.map((e) => ({ label: e.etiqueta, value: e.valor })),
  ];

  readonly estadoOpciones = ESTADOS_HABITACION.map((e) => ({
    label: e.etiqueta,
    value: e.valor,
  }));

  readonly habitaciones = this.facade.habitaciones;
  readonly cargando = this.facade.cargando;
  readonly error = this.facade.error;
  readonly accionando = this.facade.accionando;
  readonly filtroEstado = this.facade.filtroEstado;
  readonly disponibles = this.facade.disponibles;

  readonly formAbierto = signal(false);
  readonly formHabitacion = signal<HabitacionResponse | null>(null);

  ngOnInit(): void {
    this.facade.cargar();
  }

  cargar(): void {
    this.facade.cargar();
  }

  cambiarFiltro(valor: string | number | null): void {
    this.facade.cambiarFiltro(valor == null ? '' : String(valor));
  }

  crear(): void {
    this.formHabitacion.set(null);
    this.formAbierto.set(true);
  }

  editar(habitacion: HabitacionResponse): void {
    this.formHabitacion.set(habitacion);
    this.formAbierto.set(true);
  }

  cerrarFormulario(): void {
    this.formAbierto.set(false);
    this.formHabitacion.set(null);
  }

  alGuardar(habitacion: HabitacionResponse): void {
    const editando = this.formHabitacion() !== null;
    this.cerrarFormulario();
    this.toast.exito(
      editando ? `Habitación ${habitacion.numero} actualizada.` : `Habitación ${habitacion.numero} creada.`,
    );
    this.facade.cargar();
  }

  cambiarEstado(habitacion: HabitacionResponse, valor: string | number | null): void {
    if (valor == null) {
      return;
    }
    this.facade.cambiarEstado(habitacion, String(valor));
  }

  eliminar(habitacion: HabitacionResponse): void {
    if (
      !window.confirm(
        `¿Eliminar la habitación ${habitacion.numero}? Solo es posible si no tiene reservas asociadas.`,
      )
    ) {
      return;
    }
    this.facade.eliminar(habitacion);
  }

  severidadHabitacion(estado: EstadoHabitacion): SeveridadTag {
    switch (estado) {
      case 'DISPONIBLE':
        return 'success';
      case 'OCUPADA':
        return 'danger';
      case 'LIMPIEZA':
        return 'info';
      default:
        return 'warn';
    }
  }

  iconoTipo(tipo: HabitacionResponse['tipo']): string {
    switch (tipo) {
      case 'PERSONAL':
        return 'pi pi-user';
      case 'DOBLE':
        return 'pi pi-users';
      default:
        return 'pi pi-heart';
    }
  }
}
