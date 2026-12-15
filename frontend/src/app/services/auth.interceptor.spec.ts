import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { API, CAMILA, esperar, iniciarSesion, proveedores, responderError } from '../../testing/apoyo';
import { AuthService } from './auth.service';

describe('authInterceptor', () => {
  let cliente: HttpClient;
  let router: Router;

  function crear(): void {
    TestBed.configureTestingModule({ providers: proveedores() });
    cliente = TestBed.inject(HttpClient);
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
  }

  afterEach(() => iniciarSesion(null));

  it('envía el token solo a los microservicios', () => {
    iniciarSesion(CAMILA);
    crear();
    cliente.get(`${API.apiForos}/temas`).subscribe();
    expect(esperar('GET', `${API.apiForos}/temas`).request.headers.get('Authorization')).toBe('Bearer token-camila.rojas');
    cliente.get('https://otro-sitio.cl/datos').subscribe();
    expect(esperar('GET', 'https://otro-sitio.cl/datos').request.headers.has('Authorization')).toBeFalse();
  });

  it('no envía token sin sesión y no redirige ante un 401', () => {
    iniciarSesion(null);
    crear();
    let error: unknown;
    cliente.post(`${API.apiUsuarios}/auth/login`, {}).subscribe({ error: (e) => (error = e) });
    const req = esperar('POST', `${API.apiUsuarios}/auth/login`);
    expect(req.request.headers.has('Authorization')).toBeFalse();
    responderError(req, 401);
    expect(error).toBeTruthy();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('cierra la sesión vencida y lleva al login', () => {
    iniciarSesion(CAMILA);
    crear();
    cliente.get(`${API.apiForos}/temas`).subscribe({ error: () => undefined });
    responderError(esperar('GET', `${API.apiForos}/temas`), 401);
    expect(TestBed.inject(AuthService).actual()).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/login'], jasmine.objectContaining({ queryParams: jasmine.any(Object) }));
  });

  it('deja pasar los otros errores sin cerrar la sesión', () => {
    iniciarSesion(CAMILA);
    crear();
    cliente.get(`${API.apiForos}/temas`).subscribe({ error: () => undefined });
    responderError(esperar('GET', `${API.apiForos}/temas`), 403);
    expect(TestBed.inject(AuthService).actual()).not.toBeNull();
  });
});
