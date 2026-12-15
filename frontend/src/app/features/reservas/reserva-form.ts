import { Component, DestroyRef, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Button } from 'primeng/button';
import { DatePicker } from 'primeng/datepicker';
import { Message } from 'primeng/message';
import { ProgressSpinner } from 'primeng/progressspinner';
import { Select } from 'primeng/select';
import { Textarea } from 'primeng/textarea';
import { debounceTime, distinctUntilChanged, forkJoin, map } from 'rxjs';
import {
  ESTADOS_RESERVA_INICIAL,
  HabitacionResponse,
  HuespedResponse,
  ProblemDetail,
  ReservaResponse,
  etiquetaTipo,
} from '../../core/models';
import { addDays, diffDays, parseIso, toIso } from '../../core/date.util';
import { extraerProblema, mensajeDeError } from '../../core/error.util';
import { ReservasFacade } from '../../core/facades/reservas.facade';
import { ModalComponent } from '../../shared/modal';

type EstadoInicial = 'CONFIRMADA' | 'PENDIENTE_PAGO';

@Component({
  selector: 'app-reserva-form',
  imports: [
    FormsModule,
    ReactiveFormsModule,
    Button,
    DatePicker,
    Message,
    ProgressSpinner,
    Select,
    Textarea,
    ModalComponent,
  ],
  template: `
    <app-modal
      [titulo]="esEdicion ? 'Editar reserva' : 'Nueva reserva'"
      [amplio]="true"
      (cerrar)="cerrar.emit()"
    >
      @if (cargando()) {
        <div class="cargando-prime">
          <p-progressspinner strokeWidth="4" [style]="{ width: '40px', height: '40px' }" />
          <span>Cargando datos…</span>
        </div>
      } @else {
        <form [formGroup]="form" (ngSubmit)="enviar()" novalidate>
          @if (error()) {
            <p-message severity="error" styleClass="w-full mb-2">
              <span><strong>No se pudo guardar.</strong> {{ error() }}</span>
            </p-message>
          }

          @if (conflicto(); as problema) {
            <p-message severity="warn" styleClass="w-full mb-2">
              <div>
                <strong>La habitación ya está ocupada en esas fechas.</strong>
                <div>{{ problema.detail }}</div>
                @if (problema.habitacionesLibres?.length) {
                  <div class="texto-pequeno mt-1">Habitaciones libres para el mismo periodo:</div>
                  <div class="sugerencias">
                    @for (libre of problema.habitacionesLibres; track libre.id) {
                      <p-button
                        [label]="'N.º ' + libre.numero + ' · ' + etiquetaTipo(libre.tipo)"
                        icon="pi pi-home"
                        size="small"
                        severity="secondary"
                        [outlined]="true"
                        (click)="usarSugerencia(libre.id)"
                      />
                    }
                  </div>
                }
              </div>
            </p-message>
          }

          <div class="form-grid">
            <div class="campo">
              <label for="reserva-habitacion">Habitación *</label>
              <p-select
                inputId="reserva-habitacion"
                formControlName="habitacionId"
                [options]="habitacionOpciones()"
                placeholder="Selecciona una habitación"
                [filter]="true"
                filterPlaceholder="Buscar habitación…"
                styleClass="w-full"
                appendTo="body"
              />
              @if (invalido('habitacionId')) {
                <span class="error">Selecciona la habitación.</span>
              } @else if (cargandoHabitaciones()) {
                <span class="ayuda">Buscando habitaciones libres…</span>
              } @else if (habitaciones().length === 0) {
                <span class="error">No hay habitaciones libres para esas fechas.</span>
              } @else {
                <span class="ayuda">Solo se muestran habitaciones libres para el rango elegido.</span>
              }
            </div>

            <div class="campo">
              <label for="reserva-huesped">Huésped *</label>
              <p-select
                inputId="reserva-huesped"
                formControlName="huespedId"
                [options]="huespedOpciones()"
                placeholder="Selecciona un huésped"
                [filter]="true"
                filterPlaceholder="Buscar huésped…"
                styleClass="w-full"
                appendTo="body"
              />
              @if (invalido('huespedId')) {
                <span class="error">Selecciona el huésped.</span>
              } @else if (huespedes().length === 0) {
                <span class="ayuda">
                  No hay huéspedes registrados. Créalo primero en el módulo Huéspedes.
                </span>
              }
            </div>

            <div class="campo">
              <label for="reserva-inicio">Fecha de entrada *</label>
              <p-datepicker
                inputId="reserva-inicio"
                [ngModel]="inicioDate()"
                (ngModelChange)="alCambiarInicio($event)"
                [ngModelOptions]="{ standalone: true }"
                dateFormat="dd/mm/yy"
                [showIcon]="true"
                placeholder="Selecciona la entrada"
                appendTo="body"
                styleClass="w-full"
              />
              @if (invalido('fechaInicio')) {
                <span class="error">Indica la fecha de entrada.</span>
              }
            </div>

            <div class="campo">
              <label for="reserva-fin">Fecha de salida *</label>
              <p-datepicker
                inputId="reserva-fin"
                [ngModel]="finDate()"
                (ngModelChange)="alCambiarFin($event)"
                [ngModelOptions]="{ standalone: true }"
                [minDate]="finMinima()"
                dateFormat="dd/mm/yy"
                [showIcon]="true"
                placeholder="Selecciona la salida"
                appendTo="body"
                styleClass="w-full"
              />
              @if (invalido('fechaFin')) {
                <span class="error">Indica la fecha de salida.</span>
              }
            </div>

            @if (!esEdicion) {
              <div class="campo">
                <label for="reserva-estado">Estado inicial</label>
                <p-select
                  inputId="reserva-estado"
                  formControlName="estadoInicial"
                  [options]="estadoOpciones"
                  styleClass="w-full"
                  appendTo="body"
                />
                <span class="ayuda">Las reservas confirmadas se consideran pagadas.</span>
              </div>
            }

            <div class="campo" [class.ancho-completo]="esEdicion">
              <label for="reserva-observaciones">Observaciones</label>
              <textarea
                pTextarea
                id="reserva-observaciones"
                formControlName="observaciones"
                rows="3"
                maxlength="500"
                placeholder="Detalles adicionales de la reserva (opcional)"
              ></textarea>
            </div>
          </div>

          @if (errorValidacion()) {
            <p-message severity="error" styleClass="w-full mt-2">
              <span>{{ errorValidacion() }}</span>
            </p-message>
          }

          <div class="resumen-reserva">
            <div>
              <span class="texto-muted texto-pequeno">Noches</span>
              <strong class="mono">{{ noches() }}</strong>
            </div>
            <div>
              <span class="texto-muted texto-pequeno">Tarifa por noche</span>
              <strong class="mono">S/ {{ tarifa().toFixed(2) }}</strong>
            </div>
            <div>
              <span class="texto-muted texto-pequeno">Total estimado</span>
              <strong class="mono total">S/ {{ total().toFixed(2) }}</strong>
            </div>
          </div>

          <div class="form-acciones">
            <p-button label="Cancelar" icon="pi pi-times" severity="secondary" [text]="true" (click)="cerrar.emit()" />
            <p-button
              type="submit"
              [label]="esEdicion ? 'Guardar cambios' : 'Registrar reserva'"
              icon="pi pi-check"
              [loading]="guardando()"
            />
          </div>
        </form>
      }
    </app-modal>
  `,
  styles: [
    `
      .cargando-prime {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
        padding: 44px 20px;
        color: var(--muted);
        font-size: 0.9rem;
      }

      .resumen-reserva {
        display: flex;
        flex-wrap: wrap;
        gap: 28px;
        margin-top: 20px;
        padding: 16px 20px;
        border-radius: 14px;
        background: linear-gradient(120deg, #eefaf6, #fdf6e3);
        border: 1px solid var(--border);
      }

      .resumen-reserva > div {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .resumen-reserva strong {
        font-size: 1.08rem;
      }

      .resumen-reserva .total {
        color: var(--brand-dark);
      }

      .sugerencias {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 8px;
      }
    `,
  ],
})
export class ReservaFormComponent implements OnInit {
  readonly reserva = input<ReservaResponse | null>(null);
  readonly habitacionInicial = input<number | null>(null);
  readonly fechaInicial = input<string | null>(null);
  readonly guardado = output<ReservaResponse>();
  readonly cerrar = output<void>();

  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly facade = inject(ReservasFacade);

  /** Catálogo completo; se usa para conservar la habitación propia al editar. */
  private todasLasHabitaciones: HabitacionResponse[] = [];

  readonly estadosIniciales = ESTADOS_RESERVA_INICIAL;
  readonly estadoOpciones = ESTADOS_RESERVA_INICIAL.map((e) => ({
    label: e.etiqueta,
    value: e.valor,
  }));
  readonly habitaciones = signal<HabitacionResponse[]>([]);
  readonly huespedes = signal<HuespedResponse[]>([]);
  readonly cargando = signal(true);
  readonly cargandoHabitaciones = signal(false);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly errorValidacion = signal('');
  readonly conflicto = signal<ProblemDetail | null>(null);
  readonly noches = signal(1);
  readonly tarifa = signal(0);
  readonly total = signal(0);

  /** Fechas para PrimeNG DatePicker (el formulario conserva strings ISO). */
  readonly inicioDate = signal<Date | null>(null);
  readonly finDate = signal<Date | null>(null);
  readonly finMinima = computed(() => {
    const inicio = this.inicioDate();
    return inicio ? parseIso(addDays(toIso(inicio), 1)) : null;
  });

  readonly habitacionOpciones = computed(() =>
    this.habitaciones().map((h) => ({
      label: `N.º ${h.numero} · ${etiquetaTipo(h.tipo)} · S/ ${h.precioPorNoche.toFixed(2)}`,
      value: h.id,
    })),
  );

  readonly huespedOpciones = computed(() =>
    this.huespedes().map((h) => ({
      label: `${h.nombreCompleto} · DNI ${h.dni}`,
      value: h.id,
    })),
  );

  readonly form = this.fb.nonNullable.group({
    habitacionId: [0, [Validators.required, Validators.min(1)]],
    huespedId: [0, [Validators.required, Validators.min(1)]],
    fechaInicio: ['', Validators.required],
    fechaFin: ['', Validators.required],
    estadoInicial: ['CONFIRMADA' as EstadoInicial, Validators.required],
    observaciones: [''],
  });

  readonly etiquetaTipo = etiquetaTipo;

  get esEdicion(): boolean {
    return this.reserva() !== null;
  }

  ngOnInit(): void {
    const enEdicion = this.reserva();

    forkJoin({
      habitaciones: this.facade.listarHabitaciones(),
      huespedes: this.facade.listarHuespedes(),
    }).subscribe({
      next: ({ habitaciones, huespedes }) => {
        this.todasLasHabitaciones = habitaciones;
        this.habitaciones.set(habitaciones);
        this.huespedes.set(huespedes);

        if (enEdicion) {
          this.form.patchValue({
            habitacionId: enEdicion.habitacion.id,
            huespedId: enEdicion.huesped.id,
            fechaInicio: enEdicion.fechaInicio,
            fechaFin: enEdicion.fechaFin,
            observaciones: enEdicion.observaciones ?? '',
          });
        } else {
          const inicio = this.fechaInicial() ?? '';
          this.form.patchValue({
            habitacionId: this.habitacionInicial() ?? 0,
            fechaInicio: inicio,
            fechaFin: inicio ? addDays(inicio, 1) : '',
          });
        }

        this.sincronizarFechas();
        this.cargando.set(false);
        this.actualizarResumen();
        this.cargarHabitaciones(
          this.form.controls.fechaInicio.value,
          this.form.controls.fechaFin.value,
        );
      },
      error: (err) => {
        this.cargando.set(false);
        this.error.set(mensajeDeError(err, 'No se pudieron cargar habitaciones y huéspedes.'));
      },
    });

    // Al cambiar el rango de fechas se refresca la disponibilidad real.
    this.form.valueChanges
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        map(() => `${this.form.controls.fechaInicio.value}|${this.form.controls.fechaFin.value}`),
        distinctUntilChanged(),
        debounceTime(250),
      )
      .subscribe(() => {
        this.actualizarResumen();
        this.cargarHabitaciones(
          this.form.controls.fechaInicio.value,
          this.form.controls.fechaFin.value,
        );
      });
  }

  /** Sincroniza los Date del DatePicker desde los strings ISO del formulario. */
  sincronizarFechas(): void {
    const inicio = this.form.controls.fechaInicio.value;
    const fin = this.form.controls.fechaFin.value;
    this.inicioDate.set(inicio ? parseIso(inicio) : null);
    this.finDate.set(fin ? parseIso(fin) : null);
  }

  alCambiarInicio(fecha: Date | null): void {
    this.inicioDate.set(fecha);
    this.form.controls.fechaInicio.patchValue(fecha ? toIso(fecha) : '');
    this.form.controls.fechaInicio.markAsDirty();
    this.form.controls.fechaInicio.markAsTouched();
  }

  alCambiarFin(fecha: Date | null): void {
    this.finDate.set(fecha);
    this.form.controls.fechaFin.patchValue(fecha ? toIso(fecha) : '');
    this.form.controls.fechaFin.markAsDirty();
    this.form.controls.fechaFin.markAsTouched();
  }

  /**
   * Recarga el selector de habitaciones. Con un rango válido consulta únicamente
   * las habitaciones libres; al editar vuelve a incluir la habitación de la
   * propia reserva, que el backend reporta como ocupada por sí misma.
   */
  cargarHabitaciones(inicio: string, fin: string): void {
    const rangoValido = !!inicio && !!fin && fin > inicio;
    const peticion = rangoValido
      ? this.facade.habitacionesDisponibles(inicio, fin)
      : this.facade.listarHabitaciones();

    this.cargandoHabitaciones.set(true);
    peticion.subscribe({
      next: (libres) => {
        const enEdicion = this.reserva();
        let resultado = libres;
        if (enEdicion) {
          const propia = this.todasLasHabitaciones.find((h) => h.id === enEdicion.habitacion.id);
          if (propia && !resultado.some((h) => h.id === propia.id)) {
            resultado = [propia, ...resultado];
          }
        }
        this.habitaciones.set(resultado);
        this.cargandoHabitaciones.set(false);

        const seleccion = this.form.controls.habitacionId.value;
        if (seleccion && !resultado.some((h) => h.id === seleccion)) {
          this.form.patchValue({ habitacionId: 0 }, { emitEvent: false });
        }
      },
      error: () => this.cargandoHabitaciones.set(false),
    });
  }

  invalido(campo: string): boolean {
    const control = this.form.get(campo);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  minimoSalida(): string {
    const inicio = this.form.controls.fechaInicio.value;
    return inicio ? addDays(inicio, 1) : '';
  }

  usarSugerencia(habitacionId: number): void {
    this.form.patchValue({ habitacionId });
    this.conflicto.set(null);
    this.errorValidacion.set('');
  }

  enviar(): void {
    this.error.set('');
    this.errorValidacion.set('');
    this.conflicto.set(null);

    const valores = this.form.getRawValue();

    if (!valores.habitacionId || !valores.huespedId) {
      this.form.markAllAsTouched();
      this.errorValidacion.set('Selecciona la habitación y el huésped.');
      return;
    }

    if (!valores.fechaInicio || !valores.fechaFin) {
      this.form.markAllAsTouched();
      this.errorValidacion.set('Indica las fechas de entrada y salida.');
      return;
    }

    if (valores.fechaFin <= valores.fechaInicio) {
      this.form.controls.fechaFin.markAsTouched();
      this.errorValidacion.set('La fecha de salida debe ser posterior a la de entrada.');
      return;
    }

    this.guardando.set(true);

    const observaciones = valores.observaciones.trim() || undefined;

    const peticion = this.esEdicion
      ? this.facade.actualizar(this.reserva()!.id, {
          habitacionId: valores.habitacionId,
          huespedId: valores.huespedId,
          fechaInicio: valores.fechaInicio,
          fechaFin: valores.fechaFin,
          observaciones,
        })
      : this.facade.crear({
          habitacionId: valores.habitacionId,
          huespedId: valores.huespedId,
          fechaInicio: valores.fechaInicio,
          fechaFin: valores.fechaFin,
          estadoInicial: valores.estadoInicial,
          observaciones,
        });

    peticion.subscribe({
      next: (reserva) => {
        this.guardando.set(false);
        this.guardado.emit(reserva);
      },
      error: (err) => {
        this.guardando.set(false);
        const problema = extraerProblema(err);
        if (problema?.status === 409 && problema.habitacionesLibres?.length) {
          this.conflicto.set(problema);
          return;
        }
        this.error.set(mensajeDeError(err));
      },
    });
  }

  actualizarResumen(): void {
    const valores = this.form.getRawValue();
    const habitacion = this.habitaciones().find((h) => h.id === valores.habitacionId);
    const tarifa = habitacion?.precioPorNoche ?? 0;
    const noches =
      valores.fechaInicio && valores.fechaFin ? Math.max(diffDays(valores.fechaInicio, valores.fechaFin), 0) : 0;

    this.tarifa.set(tarifa);
    this.noches.set(noches);
    this.total.set(Math.round(noches * tarifa * 100) / 100);
  }
}
