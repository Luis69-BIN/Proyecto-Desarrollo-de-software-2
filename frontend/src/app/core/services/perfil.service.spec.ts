import { HttpBackend, HttpEvent, HttpRequest, HttpResponse } from '@angular/common/http';
import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { of, type Observable } from 'rxjs';
import { PerfilService } from './perfil.service';
import { ApiConfiguration } from '../api-generated/api/api-configuration';
import { PerfilResponse } from '../models';

const PERFIL: PerfilResponse = {
  username: 'admin',
  nombre: 'Administrador',
  roles: ['ADMIN'],
};

class FakeBackend implements HttpBackend {
  responder: (req: HttpRequest<unknown>) => HttpResponse<unknown> = () =>
    new HttpResponse({ body: null });

  handle(req: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    return of(this.responder(req));
  }
}

describe('PerfilService', () => {
  let backend: FakeBackend;
  let service: PerfilService;

  beforeEach(() => {
    backend = new FakeBackend();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        { provide: HttpBackend, useValue: backend },
        { provide: ApiConfiguration, useValue: { rootUrl: '' } },
      ],
    });
    service = TestBed.inject(PerfilService);
  });

  it('obtiene el perfil del usuario', () => {
    backend.responder = () => new HttpResponse({ body: PERFIL });

    service.obtener().subscribe((perfil) => expect(perfil.username).toBe('admin'));
  });

  it('tolera un perfil nulo', () => {
    backend.responder = () => new HttpResponse({ body: null });

    service.obtener().subscribe((perfil) => expect(perfil.roles).toEqual([]));
  });
});
