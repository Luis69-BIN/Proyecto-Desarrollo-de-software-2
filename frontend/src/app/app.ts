import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastHostComponent } from './shared/toast-host';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ToastHostComponent],
  styleUrl: './app.scss',
  template: `
    <router-outlet />
    <app-toasts />
  `,
})
export class App {}
