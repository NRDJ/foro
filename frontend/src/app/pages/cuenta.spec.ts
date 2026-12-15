import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { ADMIN, API, CAMILA, esperar, iniciarSesion, pagina, proveedores, responderError, tema } from '../../testing/apoyo';
import { AuthService } from '../services/auth.service';
import { Login } from './login/login';
import { Perfil } from './perfil/perfil';
import { Recuperar } from './recuperar/recuperar';
import { Registro } from './registro/registro';

/** Páginas de cuenta: inicio de sesión, registro, recuperar contraseña y perfil. */
describe('Páginas de cuenta', () => {
  let router: Router;

  function configurar(volver?: string): void {
    const extra = volver ? [{ provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({ volver }) } } }] : [];
    TestBed.configureTestingModule({ providers: [...proveedores(), ...extra] });
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    spyOn(router, 'navigateByUrl').and.resolveTo(true);
  }

  const respuestaLogin = (usuario = CAMILA) => ({ token: 't', tipo: 'Bearer', expiraEnSegundos: 3600, usuario });

  afterEach(() => iniciarSesion(null));

  describe('Login', () => {
    beforeEach(() => iniciarSesion(null));

    it('no envía el formulario vacío', () => {
      configurar();
      const f = TestBed.createComponent(Login);
      f.detectChanges();
      f.componentInstance.entrar();
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain('obligatorio');
    });

    it('inicia sesión y vuelve al inicio', () => {
      configurar();
      const f = TestBed.createComponent(Login);
      f.componentInstance.usar('camila.rojas');
      f.componentInstance.entrar();
      esperar('POST', `${API.apiUsuarios}/auth/login`).flush(respuestaLogin());
      expect(router.navigateByUrl).toHaveBeenCalledWith('/');
    });

    it('vuelve a la página pedida y no a otro sitio', () => {
      configurar('/perfil');
      const f = TestBed.createComponent(Login);
      f.componentInstance.usar('camila.rojas');
      f.componentInstance.entrar();
      esperar('POST', `${API.apiUsuarios}/auth/login`).flush(respuestaLogin());
      expect(router.navigateByUrl).toHaveBeenCalledWith('/perfil');

      TestBed.resetTestingModule();
      configurar('//sitio-malicioso.cl');
      const g = TestBed.createComponent(Login);
      g.componentInstance.usar('camila.rojas');
      g.componentInstance.entrar();
      esperar('POST', `${API.apiUsuarios}/auth/login`).flush(respuestaLogin());
      expect(router.navigateByUrl).toHaveBeenCalledWith('/');
    });

    it('muestra el error de credenciales y permite ver la clave', () => {
      configurar();
      const f = TestBed.createComponent(Login);
      f.detectChanges();
      f.componentInstance.usar('admin');
      f.componentInstance.entrar();
      responderError(esperar('POST', `${API.apiUsuarios}/auth/login`), 401, 'Usuario o contraseña incorrectos');
      f.nativeElement.querySelector('button[aria-label="Mostrar contraseña"]').click();
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain('Usuario o contraseña incorrectos');
      expect(f.nativeElement.querySelector('#password').type).toBe('text');
    });
  });

  describe('Registro', () => {
    beforeEach(() => {
      iniciarSesion(null);
      configurar();
    });

    function completar(f: ReturnType<typeof TestBed.createComponent<Registro>>): void {
      (f.componentInstance as any).form.setValue({
        nombre: 'Pedro Prueba', username: 'pedro', email: 'pedro@foro.cl', password: 'Foro2026!', confirmar: 'Foro2026!', terminos: true,
      });
    }

    it('valida antes de enviar', () => {
      const f = TestBed.createComponent(Registro);
      f.detectChanges();
      f.componentInstance.registrar();
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain('Debes aceptar las normas');
    });

    it('crea la cuenta, inicia sesión y da la bienvenida', () => {
      const f = TestBed.createComponent(Registro);
      completar(f);
      f.componentInstance.registrar();
      const registro = esperar('POST', `${API.apiUsuarios}/auth/registro`);
      expect(registro.request.body.username).toBe('pedro');
      registro.flush({ ...CAMILA, username: 'pedro' });
      esperar('POST', `${API.apiUsuarios}/auth/login`).flush(respuestaLogin());
      expect(router.navigate).toHaveBeenCalledWith(['/'], { queryParams: { bienvenida: 1 } });
    });

    it('muestra el error del microservicio', () => {
      const f = TestBed.createComponent(Registro);
      f.detectChanges();
      completar(f);
      f.componentInstance.registrar();
      responderError(esperar('POST', `${API.apiUsuarios}/auth/registro`), 409, 'El nombre de usuario ya está registrado');
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain('ya está registrado');
    });
  });

  describe('Recuperar contraseña', () => {
    beforeEach(() => {
      iniciarSesion(null);
      configurar();
    });

    it('completa los dos pasos con el código simulado', () => {
      const f = TestBed.createComponent(Recuperar);
      const c = f.componentInstance as any;
      f.detectChanges();
      c.enviarCodigo();
      expect(c.paso()).toBe(1);

      c.formCorreo.setValue({ email: 'camila.rojas@foro.cl' });
      c.enviarCodigo();
      esperar('POST', `${API.apiUsuarios}/auth/recuperar`).flush({ mensaje: 'Se envió un código', codigoSimulado: '123456' });
      f.detectChanges();
      expect(c.paso()).toBe(2);
      expect(f.nativeElement.textContent).toContain('123456');

      c.cambiarClave();
      expect(c.paso()).toBe(2);
      c.formClave.setValue({ codigo: '123456', password: 'Nueva2026!', confirmar: 'Nueva2026!' });
      c.cambiarClave();
      const req = esperar('POST', `${API.apiUsuarios}/auth/restablecer`);
      expect(req.request.body).toEqual({ email: 'camila.rojas@foro.cl', codigo: '123456', nueva: 'Nueva2026!' });
      req.flush(null);
      f.detectChanges();
      expect(c.paso()).toBe(3);
      expect(f.nativeElement.textContent).toContain('se cambió correctamente');
    });

    it('funciona sin código visible y muestra los errores', () => {
      const f = TestBed.createComponent(Recuperar);
      const c = f.componentInstance as any;
      c.formCorreo.setValue({ email: 'nadie@foro.cl' });
      c.enviarCodigo();
      esperar('POST', `${API.apiUsuarios}/auth/recuperar`).flush({ mensaje: 'Si el correo está registrado...' });
      expect(c.codigoSimulado()).toBe('');

      c.formClave.setValue({ codigo: '000000', password: 'Nueva2026!', confirmar: 'Nueva2026!' });
      c.cambiarClave();
      responderError(esperar('POST', `${API.apiUsuarios}/auth/restablecer`), 400, 'El código no es válido o ya expiró');
      expect(c.error()).toContain('no es válido');

      c.enviarCodigo();
      responderError(esperar('POST', `${API.apiUsuarios}/auth/recuperar`), 500);
      expect(c.error()).toBe('Error de prueba');
      expect(c.enviando()).toBeFalse();
    });
  });

  describe('Perfil', () => {
    beforeEach(() => {
      iniciarSesion(CAMILA);
      configurar();
    });

    function crear() {
      const f = TestBed.createComponent(Perfil);
      f.detectChanges();
      return f;
    }

    it('carga mis publicaciones y actualiza mis datos', () => {
      const f = crear();
      const c = f.componentInstance as any;
      const temas = esperar('GET', `${API.apiForos}/temas`);
      expect(temas.request.params.get('autorId')).toBe('2');
      temas.flush(pagina([tema()]));
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain('Mis publicaciones (1)');

      c.formDatos.controls.nombre.setValue('');
      c.guardarDatos();
      expect(c.avisoDatos()).toBeNull();
      c.formDatos.setValue({ nombre: 'Camila Rojas', email: 'camila@foro.cl' });
      c.guardarDatos();
      esperar('PUT', `${API.apiUsuarios}/usuarios/2`).flush({ ...CAMILA, email: 'camila@foro.cl' });
      expect(c.avisoDatos().tipo).toBe('success');
      expect(TestBed.inject(AuthService).actual()?.email).toBe('camila@foro.cl');

      c.guardarDatos();
      responderError(esperar('PUT', `${API.apiUsuarios}/usuarios/2`), 409, 'El correo ya está registrado');
      expect(c.avisoDatos().texto).toContain('correo');
    });

    it('cambia la contraseña verificando la actual', () => {
      const f = crear();
      const c = f.componentInstance as any;
      esperar('GET', `${API.apiForos}/temas`).flush(pagina([]));
      c.cambiarClave();
      expect(c.avisoClave()).toBeNull();
      c.formClave.setValue({ actual: 'Foro2026!', password: 'Nueva2026!', confirmar: 'Nueva2026!' });
      c.cambiarClave();
      esperar('PUT', `${API.apiUsuarios}/usuarios/2/password`).flush(null);
      expect(c.avisoClave().tipo).toBe('success');

      c.formClave.setValue({ actual: 'Mala2026!', password: 'Nueva2026!', confirmar: 'Nueva2026!' });
      c.cambiarClave();
      responderError(esperar('PUT', `${API.apiUsuarios}/usuarios/2/password`), 400, 'La contraseña actual no es correcta');
      expect(c.avisoClave().tipo).toBe('danger');
    });

    it('elimina la cuenta solo si se confirma', () => {
      const f = crear();
      const c = f.componentInstance as any;
      responderError(esperar('GET', `${API.apiForos}/temas`), 500);
      expect(c.avisoDatos().tipo).toBe('danger');

      const confirmar = spyOn(window, 'confirm').and.returnValue(false);
      c.eliminarCuenta();
      confirmar.and.returnValue(true);
      c.eliminarCuenta();
      responderError(esperar('DELETE', `${API.apiUsuarios}/usuarios/2`), 409, 'No se puede');
      expect(c.avisoDatos().texto).toBe('No se puede');
      c.eliminarCuenta();
      esperar('DELETE', `${API.apiUsuarios}/usuarios/2`).flush(null);
      expect(router.navigateByUrl).toHaveBeenCalledWith('/');
    });
  });

  it('Perfil sin sesión no pide publicaciones', () => {
    iniciarSesion(null);
    configurar();
    const f = TestBed.createComponent(Perfil);
    f.detectChanges();
    expect(f.nativeElement.textContent.trim()).toBe('');
  });

  it('Login de un administrador también navega', () => {
    iniciarSesion(null);
    configurar();
    const f = TestBed.createComponent(Login);
    f.componentInstance.usar('admin');
    f.componentInstance.entrar();
    esperar('POST', `${API.apiUsuarios}/auth/login`).flush(respuestaLogin(ADMIN));
    expect(TestBed.inject(AuthService).esAdmin()).toBeTrue();
  });
});
