import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from 'primeng/button';
import { Card } from 'primeng/card';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { IconField } from 'primeng/iconfield';
import { Message } from 'primeng/message';
import { ProgressSpinner } from 'primeng/progressspinner';
import { TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { HuespedResponse } from '../../core/models';
import { HuespedesFacade } from '../../core/facades/huespedes.facade';
import { ToastService } from '../../core/services/toast.service';
import { HuespedFormComponent } from './huesped-form';

@Component({
  selector: 'app-huespedes',
  imports: [
    FormsModule,
    Button,
    Card,
    IconField,
    InputIcon,
    InputText,
    Message,
    ProgressSpinner,
    TableModule,
    Tag,
    TooltipModule,
    HuespedFormComponent,
  ],
  templateUrl: './huespedes.html',
  styleUrl: './huespedes.scss',
})
export class HuespedesComponent implements OnInit {
  private readonly facade = inject(HuespedesFacade);
  private readonly toast = inject(ToastService);

  readonly huespedes = this.facade.huespedes;
  readonly cargando = this.facade.cargando;
  readonly error = this.facade.error;
  readonly busqueda = this.facade.busqueda;
  readonly accionando = this.facade.accionando;

  readonly formAbierto = signal(false);
  readonly formHuesped = signal<HuespedResponse | null>(null);

  ngOnInit(): void {
    this.facade.cargar();
  }

  cargar(): void {
    this.facade.cargar();
  }

  buscar(valor: string): void {
    this.facade.buscar(valor);
  }

  limpiarBusqueda(): void {
    this.facade.limpiarBusqueda();
  }

  crear(): void {
    this.formHuesped.set(null);
    this.formAbierto.set(true);
  }

  editar(huesped: HuespedResponse): void {
    this.formHuesped.set(huesped);
    this.formAbierto.set(true);
  }

  cerrarFormulario(): void {
    this.formAbierto.set(false);
    this.formHuesped.set(null);
  }

  alGuardar(huesped: HuespedResponse): void {
    const editando = this.formHuesped() !== null;
    this.cerrarFormulario();
    this.toast.exito(editando ? 'Huésped actualizado.' : `${huesped.nombreCompleto} registrado.`);
    this.facade.cargar();
  }

  eliminar(huesped: HuespedResponse): void {
    if (
      !window.confirm(
        `¿Eliminar a ${huesped.nombreCompleto}? Solo es posible si no tiene reservas asociadas.`,
      )
    ) {
      return;
    }
    this.facade.eliminar(huesped);
  }

  inicialDe(nombre: string): string {
    return nombre.trim().charAt(0).toUpperCase() || '?';
  }
}
