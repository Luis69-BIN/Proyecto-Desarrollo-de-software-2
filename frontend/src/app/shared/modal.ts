import { Component, computed, input, output, signal } from '@angular/core';
import { Dialog } from 'primeng/dialog';

/**
 * Modal compartido construido sobre PrimeNG Dialog. Conserva la API previa
 * ([titulo], [amplio], (cerrar)) para no tocar las vistas que lo usan.
 */
@Component({
  selector: 'app-modal',
  imports: [Dialog],
  template: `
    <p-dialog
      [visible]="visible()"
      (visibleChange)="visible.set($event)"
      [header]="titulo()"
      [modal]="true"
      [dismissableMask]="true"
      [closable]="true"
      [resizable]="false"
      [draggable]="false"
      [style]="{ width: ancho() }"
      [breakpoints]="{ '720px': '94vw' }"
      (onHide)="alOcultar()"
    >
      <ng-content />
    </p-dialog>
  `,
  styles: [
    `
      :host ::ng-deep .p-dialog-content {
        padding-top: 16px;
      }
    `,
  ],
})
export class ModalComponent {
  readonly titulo = input.required<string>();
  readonly amplio = input(false);
  readonly cerrar = output<void>();

  readonly visible = signal(true);

  readonly ancho = computed(() => (this.amplio() ? '780px' : '580px'));

  alOcultar(): void {
    this.cerrar.emit();
  }
}
