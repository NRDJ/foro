import { TestBed } from '@angular/core/testing';
import { ADMIN, API, CAMILA, baneo, comentario, esperar, iniciarSesion, proveedores, responderError, tema, CATEGORIAS } from '../../testing/apoyo';
import { AdminModeracion } from './admin-moderacion/admin-moderacion';
import { AdminUsuarios } from './admin-usuarios/admin-usuarios';

/** Páginas exclusivas del rol ADMIN. */
describe('Páginas de administración', () => {
  beforeEach(() => {
    iniciarSesion(ADMIN);
    TestBed.configureTestingModule({ providers: proveedores() });
  });

  afterEach(() => iniciarSesion(null));

  describe('Moderación', () => {
    function abrir() {
      const f = TestBed.createComponent(AdminModeracion);
      f.detectChanges();
      return { f, c: f.componentInstance as any };
    }

    function responderLista(): void {
      esperar('GET', `${API.apiModeracion}/baneos`).flush([baneo({ id: 1, contenidoId: 7 }), baneo({ id: 2, tipo: 'COMENTARIO', contenidoId: 10 })]);
      esperar('GET', `${API.apiForos}/temas/7`).flush({ tema: tema({ id: 7, titulo: 'Gana dinero fácil' }), comentarios: [] });
      esperar('GET', `${API.apiForos}/comentarios/10`).flush(comentario({ temaId: 2, contenido: 'Ofensivo' }));
    }

    it('lista los baneos con su contenido y los filtra por tipo', () => {
      const { f, c } = abrir();
      responderLista();
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain('Gana dinero fácil');
      expect(c.totalTemas()).toBe(1);
      expect(c.totalComentarios()).toBe(1);

      c.filtrar('COMENTARIO');
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain('Ofensivo');
      expect(f.nativeElement.textContent).not.toContain('Gana dinero fácil');
      // Los indicadores no cambian con el filtro
      expect(c.total()).toBe(2);
      expect(c.totalTemas()).toBe(1);
    });

    it('indica cuando no hay contenido baneado', () => {
      const { f } = abrir();
      esperar('GET', `${API.apiModeracion}/baneos`).flush([]);
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain('No hay contenido baneado');
    });

    it('edita el motivo y revierte un baneo', () => {
      const { f, c } = abrir();
      responderLista();
      const b = c.baneos()[0];

      c.editar(b);
      f.detectChanges();
      c.formMotivo.setValue({ motivo: 'x' });
      c.guardar(b);
      c.formMotivo.setValue({ motivo: 'Publicidad engañosa' });
      c.guardar(b);
      responderError(esperar('PUT', `${API.apiModeracion}/baneos/1`), 500);
      expect(c.aviso().tipo).toBe('danger');
      c.guardar(b);
      esperar('PUT', `${API.apiModeracion}/baneos/1`).flush(baneo());
      responderLista();
      expect(c.aviso().texto).toBe('Motivo actualizado.');
      expect(c.editando()).toBeNull();

      const confirmar = spyOn(window, 'confirm').and.returnValue(false);
      c.revertir(b);
      confirmar.and.returnValue(true);
      c.revertir(b);
      responderError(esperar('DELETE', `${API.apiModeracion}/baneos/1`), 500);
      expect(c.aviso().tipo).toBe('danger');
      c.revertir(b);
      esperar('DELETE', `${API.apiModeracion}/baneos/1`).flush(null);
      esperar('GET', `${API.apiForos}/categorias`).flush(CATEGORIAS);
      responderLista();
      expect(c.aviso().texto).toContain('revertido');
    });

    it('muestra el error si ms-moderacion no responde', () => {
      const { c } = abrir();
      responderError(esperar('GET', `${API.apiModeracion}/baneos`), 503, 'No se pudo contactar a ms-foros');
      expect(c.aviso().texto).toContain('ms-foros');
      expect(c.cargando()).toBeFalse();
    });
  });

  describe('Usuarios', () => {
    function abrir() {
      const f = TestBed.createComponent(AdminUsuarios);
      f.detectChanges();
      return { f, c: f.componentInstance as any };
    }

    const listar = () => esperar('GET', `${API.apiUsuarios}/usuarios`);

    it('lista, filtra y crea usuarios', () => {
      const { f, c } = abrir();
      listar().flush([ADMIN, CAMILA]);
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain('camila.rojas');
      // El administrador no puede quitarse el rol ni eliminarse desde la tabla
      expect(f.nativeElement.querySelector('#rol-1').disabled).toBeTrue();
      expect(f.nativeElement.querySelector('#rol-2').disabled).toBeFalse();

      c.filtrar('cam', 'USUARIO');
      const filtro = listar();
      expect(filtro.request.params.get('q')).toBe('cam');
      expect(filtro.request.params.get('rol')).toBe('USUARIO');
      filtro.flush([CAMILA]);

      c.creando.set(true);
      f.detectChanges();
      c.crear();
      c.form.setValue({ nombre: 'Nuevo Admin', username: 'nuevo.admin', email: 'nuevo@foro.cl', password: 'Foro2026!', rol: 'ADMIN' });
      c.crear();
      responderError(esperar('POST', `${API.apiUsuarios}/usuarios`), 409, 'El nombre de usuario ya está registrado');
      expect(c.aviso().tipo).toBe('danger');
      c.crear();
      esperar('POST', `${API.apiUsuarios}/usuarios`).flush({ ...CAMILA, username: 'nuevo.admin', rol: 'ADMIN' });
      listar().flush([ADMIN, CAMILA]);
      expect(c.aviso().texto).toContain('nuevo.admin');
      expect(c.creando()).toBeFalse();
    });

    it('cambia el rol y lo revierte en pantalla si falla', () => {
      const { c } = abrir();
      listar().flush([ADMIN, CAMILA]);
      const selector = document.createElement('select');
      selector.innerHTML = '<option value="USUARIO">USUARIO</option><option value="ADMIN">ADMIN</option>';

      c.cambiarRol(CAMILA, 'ADMIN', selector);
      esperar('PUT', `${API.apiUsuarios}/usuarios/2`).flush({ ...CAMILA, rol: 'ADMIN' });
      listar().flush([ADMIN, CAMILA]);
      expect(c.aviso().tipo).toBe('success');

      selector.value = 'USUARIO';
      c.cambiarRol(ADMIN, 'USUARIO', selector);
      responderError(esperar('PUT', `${API.apiUsuarios}/usuarios/1`), 409, 'No se puede quitar al único administrador del sistema');
      expect(selector.value).toBe('ADMIN');
      expect(c.aviso().tipo).toBe('danger');
    });

    it('elimina usuarios con confirmación', () => {
      const { c } = abrir();
      responderError(listar(), 500);
      const confirmar = spyOn(window, 'confirm').and.returnValue(false);
      c.eliminar(CAMILA);
      confirmar.and.returnValue(true);
      c.eliminar(CAMILA);
      responderError(esperar('DELETE', `${API.apiUsuarios}/usuarios/2`), 500);
      expect(c.aviso().tipo).toBe('danger');
      c.eliminar(CAMILA);
      esperar('DELETE', `${API.apiUsuarios}/usuarios/2`).flush(null);
      listar().flush([ADMIN]);
      expect(c.aviso().texto).toContain('eliminada');
    });
  });
});
