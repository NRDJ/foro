import { TestBed } from '@angular/core/testing';
import { ADMIN, API, CAMILA, esperar, http, iniciarSesion, proveedores } from '../../testing/apoyo';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let auth: AuthService;

  function crear(): void {
    TestBed.configureTestingModule({ providers: proveedores() });
    auth = TestBed.inject(AuthService);
  }

  afterEach(() => iniciarSesion(null));

  it('inicia sesión, guarda el token y expone el rol', () => {
    iniciarSesion(null);
    crear();
    let usuario: unknown;
    auth.login(' admin ', 'Foro2026!').subscribe((u) => (usuario = u));
    const req = esperar('POST', `${API.apiUsuarios}/auth/login`);
    expect(req.request.body).toEqual({ username: 'admin', password: 'Foro2026!' });
    req.flush({ token: 'abc', tipo: 'Bearer', expiraEnSegundos: 3600, usuario: ADMIN });

    expect(usuario).toEqual(ADMIN);
    expect(auth.actual()).toEqual(ADMIN);
    expect(auth.esAdmin()).toBeTrue();
    expect(auth.token()).toBe('abc');
    expect(JSON.parse(localStorage.getItem('agora.sesion')!).token).toBe('abc');
  });

  it('recupera la sesión guardada y la cierra', () => {
    iniciarSesion(CAMILA);
    crear();
    expect(auth.actual()?.username).toBe('camila.rojas');
    expect(auth.esAdmin()).toBeFalse();
    auth.logout();
    expect(auth.actual()).toBeNull();
    expect(localStorage.getItem('agora.sesion')).toBeNull();
  });

  it('descarta una sesión vencida o dañada', () => {
    localStorage.setItem('agora.sesion', JSON.stringify({ token: 'x', expira: Date.now() - 1, usuario: CAMILA }));
    crear();
    expect(auth.actual()).toBeNull();
    expect(auth.token()).toBeNull();

    TestBed.resetTestingModule();
    localStorage.setItem('agora.sesion', '{no es json');
    crear();
    expect(auth.actual()).toBeNull();
  });

  it('cierra la sesión si el token vence mientras se usa', () => {
    localStorage.setItem('agora.sesion', JSON.stringify({ token: 'x', expira: Date.now() + 50, usuario: CAMILA }));
    crear();
    const ahora = Date.now();
    spyOn(Date, 'now').and.returnValue(ahora + 1000);
    expect(auth.token()).toBeNull();
    expect(auth.actual()).toBeNull();
  });

  it('registra, pide el código y restablece la contraseña', () => {
    iniciarSesion(null);
    crear();
    const datos = { username: 'nuevo', email: 'n@foro.cl', nombre: 'Nuevo', password: 'Foro2026!' };
    auth.registrar(datos).subscribe();
    expect(esperar('POST', `${API.apiUsuarios}/auth/registro`).request.body).toEqual(datos);

    auth.solicitarRecuperacion(' n@foro.cl ').subscribe();
    expect(esperar('POST', `${API.apiUsuarios}/auth/recuperar`).request.body).toEqual({ email: 'n@foro.cl' });

    auth.restablecer('n@foro.cl', ' 123456 ', 'Nueva2026!').subscribe();
    expect(esperar('POST', `${API.apiUsuarios}/auth/restablecer`).request.body)
      .toEqual({ email: 'n@foro.cl', codigo: '123456', nueva: 'Nueva2026!' });
    http().verify();
  });

  it('actualiza los datos del usuario conectado y no los de otro', () => {
    iniciarSesion(CAMILA);
    crear();
    auth.actualizarUsuario({ ...ADMIN });
    expect(auth.actual()?.nombre).toBe(CAMILA.nombre);
    auth.actualizarUsuario({ ...CAMILA, nombre: 'Camila R.' });
    expect(auth.actual()?.nombre).toBe('Camila R.');
  });
});
