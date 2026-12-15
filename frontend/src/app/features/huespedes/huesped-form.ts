import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Message } from 'primeng/message';
import { HuespedResponse } from '../../core/models';
import { mensajeDeError } from '../../core/error.util';
import { HuespedesFacade } from '../../core/facades/huespedes.facade';
import { ModalComponent } from '../../shared/modal';

@Component({
  selector: 'app-huesped-form',
  imports: [ReactiveFormsModule, Button, InputText, Message, ModalComponent],
  template: `
    <app-modal [titulo]="huesped() ? 'Editar huésped' : 'Nuevo huésped'" (cerrar)="cerrar.emit()">
      <form [formGroup]="form" (ngSubmit)="enviar()" novalidate>
        @if (error()) {
          <p-message severity="error" styleClass="w-full mb-2">
            <span><strong>No se pudo guardar.</strong> {{ error() }}</span>
          </p-message>
        }

        <div class="form-grid">
          <div class="campo ancho-completo">
            <label for="huesped-nombre">Nombre completo *</label>
            <input
              pInputText
              id="huesped-nombre"
              type="text"
              formControlName="nombreCompleto"
              maxlength="120"
              placeholder="Nombres y apellidos"
            />
            @if (invalido('nombreCompleto')) {
              <span class="error">Ingresa el nombre completo (máximo 120 caracteres).</span>
            }
          </div>

          <div class="campo">
            <label for="huesped-dni">DNI *</label>
            <input
              pInputText
              id="huesped-dni"
              type="text"
              formControlName="dni"
              maxlength="8"
              inputmode="numeric"
              placeholder="8 dígitos"
            />
            @if (invalido('dni')) {
              <span class="error">El DNI debe tener exactamente 8 dígitos.</span>
            } @else {
              <span class="ayuda">Documento único de 8 dígitos.</span>
            }
          </div>

          <div class="campo">
            <label for="huesped-telefono">Teléfono *</label>
            <input
              pInputText
              id="huesped-telefono"
              type="text"
              formControlName="telefono"
              maxlength="20"
              placeholder="Ej. 987654321"
            />
            @if (invalido('telefono')) {
              <span class="error">Ingresa un teléfono de contacto.</span>
            }
          </div>

          <div class="campo ancho-completo">
            <label for="huesped-procedencia">Lugar de procedencia *</label>
            <input
              pInputText
              id="huesped-procedencia"
              type="text"
              formControlName="lugarProcedencia"
              maxlength="100"
              placeholder="Ciudad o región de origen"
            />
            @if (invalido('lugarProcedencia')) {
              <span class="error">Indica el lugar de procedencia.</span>
            }
          </div>
        </div>

        <div class="form-acciones">
          <p-button label="Cancelar" icon="pi pi-times" severity="secondary" [text]="true" (click)="cerrar.emit()" />
          <p-button
            type="submit"
            [label]="huesped() ? 'Guardar cambios' : 'Registrar huésped'"
            icon="pi pi-check"
            [loading]="guardando()"
          />
        </div>
      </form>
    </app-modal>
  `,
})
export class HuespedFormComponent implements OnInit {
  readonly huesped = input<HuespedResponse | null>(null);
  readonly guardado = output<HuespedResponse>();
  readonly cerrar = output<void>();

  private readonly fb = inject(FormBuilder);
  private readonly facade = inject(HuespedesFacade);

  readonly guardando = signal(false);
  readonly error = signal('');

  readonly form = this.fb.nonNullable.group({
    nombreCompleto: ['', [Validators.required, Validators.maxLength(120)]],
    dni: ['', [Validators.required, Validators.pattern(/^\d{8}$/)]],
    telefono: ['', [Validators.required, Validators.maxLength(20)]],
    lugarProcedencia: ['', [Validators.required, Validators.maxLength(100)]],
  });

  ngOnInit(): void {
    const actual = this.huesped();
    if (actual) {
      this.form.patchValue({
        nombreCompleto: actual.nombreCompleto,
        dni: actual.dni,
        telefono: actual.telefono,
        lugarProcedencia: actual.lugarProcedencia,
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
      return;
    }

    const valores = this.form.getRawValue();
    const request = {
      nombreCompleto: valores.nombreCompleto.trim(),
      dni: valores.dni.trim(),
      telefono: valores.telefono.trim(),
      lugarProcedencia: valores.lugarProcedencia.trim(),
    };

    this.guardando.set(true);
    const actual = this.huesped();
    const peticion = actual
      ? this.facade.actualizar(actual.id, request)
      : this.facade.crear(request);

    peticion.subscribe({
      next: (huesped) => {
        this.guardando.set(false);
        this.guardado.emit(huesped);
      },
      error: (err) => {
        this.guardando.set(false);
        this.error.set(mensajeDeError(err));
      },
    });
  }
}
