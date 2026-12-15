import { Component } from '@angular/core';
import { Toast } from 'primeng/toast';

/**
 * Host global de avisos PrimeNG. Las facades siguen usando ToastService;
 * este componente solo monta el <p-toast> que escucha al MessageService.
 */
@Component({
  selector: 'app-toasts',
  imports: [Toast],
  template: `
    <p-toast position="top-right" [breakpoints]="{ '920px': { width: '92vw' } }" />
  `,
})
export class ToastHostComponent {}
