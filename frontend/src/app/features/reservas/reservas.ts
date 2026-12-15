import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from 'primeng/button';
import { Card } from 'primeng/card';
import { Message } from 'primeng/message';
import { ProgressSpinner } from 'primeng/progressspinner';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import {
  ESTADOS_RESERVA,
  EstadoReserva,
  ReservaResponse,
  etiquetaEstadoReserva,
  etiquetaTipo,
} from '../../core/models';
import { formatFecha } from '../../core/date.util';
import { ReservasFacade } from '../../core/facades/reservas.facade';
import { ToastService } from '../../core/services/toast.service';
import { ReservaFormComponent } from './reserva-form';

type SeveridadTag = 'success' | 'warn' | 'info' | 'secondary' | 'danger';

interface OpcionFiltro {
  label: string;
  value: string | number;
}

@Component({
  selector: 'app-reservas',
  imports: [
    FormsModule,
    Button,
    Card,
    Message,
    ProgressSpinner,
    Select,
    TableModule,
    Tag,
    TooltipModule,
    ReservaFormComponent,
  ],
  templateUrl: './reservas.html',
  styleUrl: './reservas.scss',
})
export class ReservasComponent implements OnInit {
  private readonly facade = inject(ReservasFacade);
  private readonly toast = inject(ToastService);

  readonly estados = ESTADOS_RESERVA;
  readonly etiquetaEstadoReserva = etiquetaEstadoReserva;
  readonly etiquetaTipo = etiquetaTipo;
  readonly formatFecha = formatFecha;

  readonly reservas = this.facade.reservas;
  readonly habitaciones = this.facade.habitaciones;
  readonly cargando = this.facade.cargando;
  readonly error = this.facade.error;
  readonly accionando = this.facade.accionando;
  readonly filtroEstado = this.facade.filtroEstado;
  readonly filtroHabitacion = this.facade.filtroHabitacion;

  readonly estadoOpciones: OpcionFiltro[] = [
    { label: 'Todos los estados', value: '' },
    ...ESTADOS_RESERVA.map((e) => ({ label: e.etiqueta, value: e.valor })),
  ];

  readonly habitacionOpciones = computed<OpcionFiltro[]>(() => [
    { label: 'Todas las habitaciones', value: 0 },
    ...this.habitaciones().map((h) => ({
      label: `N.º ${h.numero} · ${etiquetaTipo(h.tipo)}`,
      value: h.id,
    })),
  ]);

  readonly formAbierto = signal(false);
  readonly formReserva = signal<ReservaResponse | null>(null);

  ngOnInit(): void {
    this.facade.cargarHabitaciones();
    this.facade.cargar();
  }

  cargar(): void {
    this.facade.cargar();
  }

  cambiarEstado(valor: string | number | null): void {
    this.facade.cambiarFiltroEstado(valor == null ? '' : String(valor));
  }

  cambiarHabitacion(valor: string | number | null): void {
    this.facade.cambiarFiltroHabitacion(valor == null ? '0' : String(valor));
  }

  limpiarFiltros(): void {
    this.facade.limpiarFiltros();
  }

  editable(reserva: ReservaResponse): boolean {
    return this.facade.editable(reserva);
  }

  nuevaReserva(): void {
    this.formReserva.set(null);
    this.formAbierto.set(true);
  }

  editar(reserva: ReservaResponse): void {
    this.formReserva.set(reserva);
    this.formAbierto.set(true);
  }

  cerrarFormulario(): void {
    this.formAbierto.set(false);
    this.formReserva.set(null);
  }

  alGuardar(reserva: ReservaResponse): void {
    const editando = this.formReserva() !== null;
    this.cerrarFormulario();
    this.toast.exito(editando ? 'Reserva actualizada.' : `Reserva #${reserva.id} registrada.`);
    this.facade.cargar();
  }

  confirmar(reserva: ReservaResponse): void {
    this.facade.confirmar(reserva);
  }

  checkIn(reserva: ReservaResponse): void {
    this.facade.checkIn(reserva);
  }

  checkOut(reserva: ReservaResponse): void {
    if (!window.confirm('¿Registrar el check-out? La habitación pasará a limpieza.')) {
      return;
    }
    this.facade.checkOut(reserva);
  }

  cancelar(reserva: ReservaResponse): void {
    if (!window.confirm('¿Cancelar esta reserva? Esta acción no se puede deshacer.')) {
      return;
    }
    this.facade.cancelar(reserva);
  }

  severidadReserva(estado: EstadoReserva): SeveridadTag {
    switch (estado) {
      case 'CONFIRMADA':
        return 'success';
      case 'PENDIENTE_PAGO':
        return 'warn';
      case 'CHECK_IN':
        return 'info';
      case 'CHECK_OUT':
        return 'secondary';
      default:
        return 'danger';
    }
  }
}
