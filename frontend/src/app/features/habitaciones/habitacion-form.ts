import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Button } from 'primeng/button';
import { InputNumber } from 'primeng/inputnumber';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { Select } from 'primeng/select';
import {
  ESTADOS_HABITACION,
  EstadoHabitacion,
  HabitacionResponse,
  TIPOS_HABITACION,
  TipoHabitacion,
} from '../../core/models';
import { mensajeDeError } from '../../core/error.util';
import { HabitacionesFacade } from '../../core/facades/habitaciones.facade';
import { ModalComponent } from '../../shared/modal';

@Component({
  selector: 'app-habitacion-form',
  imports: [ReactiveFormsModule, Button, InputNumber, InputText, Message, Select, ModalComponent],
  template: `
    <app-modal
      [titulo]="habitacion() ? 'Editar habitación' : 'Nueva habitación'"
      (cerrar)="cerrar.emit()"
    >
      <form [formGroup]="form" (ngSubmit)="enviar()" novalidate>
        @if (error()) {
          <p-message severity="error" styleClass="w-full mb-2">
            <span><strong>No se pudo guardar.</strong> {{ error() }}</span>
          </p-message>
        }

        <div class="form-grid">
          <div class="campo">
            <label for="habitacion-numero">Número / código *</label>
            <input
              pInputText
              id="habitacion-numero"
              type="text"
              formControlName="numero"
              maxlength="10"
              placeholder="Ej. 101"
            />
            @if (invalido('numero')) {
              <span class="error">Ingresa un número de hasta 10 caracteres.</span>
            }
          </div>

          <div class="campo">
            <label for="habitacion-tipo">Tipo *</label>
            <p-select
              inputId="habitacion-tipo"
              formControlName="tipo"
              [options]="tipoOpciones"
              styleClass="w-full"
              appendTo="body"
            />
          </div>

          <div class="campo">
            <label for="habitacion-precio">Tarifa por noche (S/) *</label>
            <p-inputnumber
              inputId="habitacion-precio"
              formControlName="precioPorNoche"
              mode="currency"
              currency="PEN"
              locale="es-PE"
              [min]="0.01"
              [minFractionDigits]="2"
              [maxFractionDigits]="2"
              placeholder="S/ 0.00"
              styleClass="w-full"
            />
            @if (invalido('precioPorNoche')) {
              <span class="error">Ingresa una tarifa mayor a cero.</span>
            }
          </div>

          @if (habitacion()) {
            <div class="campo">
              <label for="habitacion-estado">Estado</label>
              <p-select
                inputId="habitacion-estado"
                formControlName="estado"
                [options]="estadoOpciones"
                styleClass="w-full"
                appendTo="body"
              />
            </div>
          }
        </div>

        <p-message severity="info" styleClass="w-full ayuda-form">
          <span>
            Solo un administrador puede crear habitaciones y modificar tarifas. El personal de
            recepción puede actualizar el estado operativo.
          </span>
        </p-message>

        <div class="form-acciones">
          <p-button label="Cancelar" icon="pi pi-times" severity="secondary" [text]="true" (click)="cerrar.emit()" />
          <p-button
            type="submit"
            [label]="habitacion() ? 'Guardar cambios' : 'Crear habitación'"
            icon="pi pi-check"
            [loading]="guardando()"
          />
        </div>
      </form>
    </app-modal>
  `,
  styles: [
    `
      .ayuda-form {
        margin-top: 16px;
      }
    `,
  ],
})
export class HabitacionFormComponent implements OnInit {
  readonly habitacion = input<HabitacionResponse | null>(null);
  readonly guardado = output<HabitacionResponse>();
  readonly cerrar = output<void>();

  private readonly fb = inject(FormBuilder);
  private readonly facade = inject(HabitacionesFacade);

  readonly tipos = TIPOS_HABITACION;
  readonly tipoOpciones = TIPOS_HABITACION.map((t) => ({ label: t.etiqueta, value: t.valor }));
  readonly estados = ESTADOS_HABITACION;
  readonly estadoOpciones = ESTADOS_HABITACION.map((e) => ({
    label: e.etiqueta,
    value: e.valor,
  }));
  readonly guardando = signal(false);
  readonly error = signal('');

  readonly form = this.fb.nonNullable.group({
    numero: ['', [Validators.required, Validators.maxLength(10)]],
    tipo: ['PERSONAL' as TipoHabitacion, Validators.required],
    precioPorNoche: [0, [Validators.required, Validators.min(0.01)]],
    estado: ['DISPONIBLE' as EstadoHabitacion, Validators.required],
  });

  ngOnInit(): void {
    const actual = this.habitacion();
    if (actual) {
      this.form.patchValue({
        numero: actual.numero,
        tipo: actual.tipo,
        precioPorNoche: actual.precioPorNoche,
        estado: actual.estado,
      });
    }
  }

  invalido(campo: string): boolean {
    const control = this.form.get(campo);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  enviar(): void {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Revisa los campos obligatorios.');
      return;
    }

    const valores = this.form.getRawValue();
    const request = {
      numero: valores.numero.trim(),
      tipo: valores.tipo,
      precioPorNoche: valores.precioPorNoche,
      estado: valores.estado,
    };

    this.guardando.set(true);
    const actual = this.habitacion();
    const peticion = actual
      ? this.facade.actualizar(actual.id, request)
      : this.facade.crear(request);

    peticion.subscribe({
      next: (habitacion) => {
        this.guardando.set(false);
        this.guardado.emit(habitacion);
      },
      error: (err) => {
        this.guardando.set(false);
        this.error.set(mensajeDeError(err));
      },
    });
  }
}
