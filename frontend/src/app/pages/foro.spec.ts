import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { ADMIN, API, CAMILA, CATEGORIAS, DIEGO, baneo, comentario, esperar, http, iniciarSesion, pagina, proveedores, responderError, tema } from '../../testing/apoyo';
import { PaginaCategoria } from './categoria/categoria';
import { Inicio } from './inicio/inicio';
import { TemaDetalle } from './tema-detalle/tema-detalle';
import { TemaForm } from './tema-form/tema-form';

/** Páginas del foro: inicio, categoría, detalle del tema y formulario de tema. */
describe('Páginas del foro', () => {
  let router: Router;

  function configurar(usuario: typeof ADMIN | null, query: Record<string, string> = {}): void {
    iniciarSesion(usuario);
    TestBed.configureTestingModule({
      providers: [
        ...proveedores(),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(query) } } },
      ],
    });
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    spyOn(router, 'navigateByUrl').and.resolveTo(true);
  }

  const categorias = () => esperar('GET', `${API.apiForos}/categorias`);
  const temas = () => esperar('GET', `${API.apiForos}/temas`);

  afterEach(() => iniciarSesion(null));

  describe('Inicio', () => {
    it('muestra categorías y temas, filtra y carga más', () => {
      configurar(null, { bienvenida: '1' });
      const f = TestBed.createComponent(Inicio);
      f.detectChanges();
      categorias().flush(CATEGORIAS);
      temas().flush(pagina([tema({ id: 1 })], 2));
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain('Tecnología');
      expect(f.nativeElement.textContent).toContain('2 resultado(s)');

      const c = f.componentInstance as any;
      c.verMas();
      const mas = temas();
      expect(mas.request.params.get('page')).toBe('1');
      mas.flush(pagina([tema({ id: 2 })], 2));
      expect(c.temas().length).toBe(2);

      c.filtrar('oracle', 1);
      const filtrado = temas();
      expect(filtrado.request.params.get('q')).toBe('oracle');
      expect(filtrado.request.params.get('categoriaId')).toBe('1');
      filtrado.flush(pagina([]));
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain('No hay temas');
    });

    it('avisa si los microservicios no responden', () => {
      configurar(CAMILA);
      const f = TestBed.createComponent(Inicio);
      f.detectChanges();
      categorias().error(new ProgressEvent('error'), { status: 0 });
      temas().error(new ProgressEvent('error'), { status: 0 });
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain('No se pudo conectar');
      expect(f.nativeElement.textContent).toContain('Publicar un tema');
    });
  });

  describe('Categoría', () => {
    it('muestra los temas de la categoría y busca en ella', () => {
      configurar(CAMILA);
      const f = TestBed.createComponent(PaginaCategoria);
      f.componentRef.setInput('id', 1);
      f.detectChanges();
      categorias().flush(CATEGORIAS);
      const t = temas();
      expect(t.request.params.get('categoriaId')).toBe('1');
      t.flush(pagina([tema()]));
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain('Nuevo tema aquí');

      (f.componentInstance as PaginaCategoria).buscar('spring');
      expect(temas().request.params.get('q')).toBe('spring');
    });

    it('indica cuando la categoría no existe o hay un error', () => {
      configurar(null);
      const f = TestBed.createComponent(PaginaCategoria);
      f.componentRef.setInput('id', 99);
      f.detectChanges();
      categorias().flush(CATEGORIAS);
      temas().flush(pagina([]));
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain('La categoría no existe');

      TestBed.resetTestingModule();
      configurar(null);
      const g = TestBed.createComponent(PaginaCategoria);
      g.componentRef.setInput('id', 1);
      g.detectChanges();
      responderError(categorias(), 500);
      responderError(temas(), 500);
      g.detectChanges();
      expect(g.nativeElement.textContent).toContain('Error de prueba');
    });
  });

  describe('Detalle del tema', () => {
    function abrir(id = 1) {
      const f = TestBed.createComponent(TemaDetalle);
      f.componentRef.setInput('id', id);
      f.detectChanges();
      return { f, c: f.componentInstance as any };
    }

    const detalle = (t = tema(), comentarios = [comentario()]) => ({ tema: t, comentarios });

    it('muestra el tema a un visitante, que no puede comentar', () => {
      configurar(null);
      const { f } = abrir();
      esperar('GET', `${API.apiForos}/temas/1`).flush(detalle());
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain('Spring Boot o Quarkus');
      expect(f.nativeElement.textContent).toContain('Inicia sesión');
      expect(f.nativeElement.textContent).not.toContain('Banear');
    });

    it('distingue un tema inexistente de otros errores', () => {
      configurar(null);
      const { f } = abrir(99);
      responderError(esperar('GET', `${API.apiForos}/temas/99`), 404);
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain('no existe');

      TestBed.resetTestingModule();
      configurar(null);
      const otro = abrir(5);
      responderError(esperar('GET', `${API.apiForos}/temas/5`), 500, 'Falla');
      otro.f.detectChanges();
      expect(otro.f.nativeElement.textContent).toContain('Falla');
    });

    it('el autor comenta, edita y elimina comentarios', () => {
      configurar(DIEGO);
      const { f, c } = abrir();
      const recargar = () => esperar('GET', `${API.apiForos}/temas/1`).flush(detalle());
      recargar();
      f.detectChanges();

      c.comentar();
      c.formComentario.setValue({ contenido: 'Nuevo aporte' });
      c.comentar();
      c.comentar(); // doble clic: se envía una sola solicitud
      esperar('POST', `${API.apiForos}/temas/1/comentarios`).flush(comentario());
      recargar();
      expect(c.aviso().texto).toBe('Comentario publicado.');

      const com = comentario();
      c.editar(com);
      f.detectChanges();
      c.formEdicion.setValue({ contenido: '' });
      c.guardarEdicion(com);
      c.formEdicion.setValue({ contenido: 'Editado' });
      c.guardarEdicion(com);
      esperar('PUT', `${API.apiForos}/comentarios/10`).flush(com);
      recargar();
      expect(c.editando()).toBeNull();

      const confirmar = spyOn(window, 'confirm').and.returnValue(false);
      c.eliminarComentario(com);
      confirmar.and.returnValue(true);
      c.eliminarComentario(com);
      responderError(esperar('DELETE', `${API.apiForos}/comentarios/10`), 403, 'Sin permiso');
      expect(c.aviso().tipo).toBe('danger');
    });

    it('el autor elimina su tema', () => {
      configurar(CAMILA);
      const { c } = abrir();
      esperar('GET', `${API.apiForos}/temas/1`).flush(detalle());
      const confirmar = spyOn(window, 'confirm').and.returnValue(false);
      c.eliminarTema();
      confirmar.and.returnValue(true);
      c.eliminarTema();
      responderError(esperar('DELETE', `${API.apiForos}/temas/1`), 500);
      expect(c.aviso().tipo).toBe('danger');
      c.eliminarTema();
      esperar('DELETE', `${API.apiForos}/temas/1`).flush(null);
      categorias().flush(CATEGORIAS);
      expect(router.navigateByUrl).toHaveBeenCalledWith('/');
    });

    it('el administrador banea y restaura contenido', () => {
      configurar(ADMIN);
      const { f, c } = abrir(7);
      const temaBaneado = tema({ id: 7, estado: 'BANEADO' });
      const comBaneado = comentario({ id: 11, temaId: 7, estado: 'BANEADO' });
      esperar('GET', `${API.apiForos}/temas/7`).flush(detalle(temaBaneado, [comentario({ temaId: 7 }), comBaneado]));
      esperar('GET', `${API.apiModeracion}/baneos`).flush([
        baneo({ id: 1, tipo: 'TEMA', contenidoId: 7, motivo: 'Spam' }),
        baneo({ id: 2, tipo: 'COMENTARIO', contenidoId: 11, motivo: 'Ofensivo' }),
      ]);
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain('Motivo: Spam');
      expect(f.nativeElement.textContent).toContain('Baneado: Ofensivo');

      c.restaurar('TEMA', 7);
      esperar('DELETE', `${API.apiModeracion}/baneos/1`).flush(null);
      categorias().flush(CATEGORIAS);
      esperar('GET', `${API.apiForos}/temas/7`).flush(detalle(tema({ id: 7 }), [comentario({ temaId: 7 })]));
      responderError(esperar('GET', `${API.apiModeracion}/baneos`), 500);
      expect(c.aviso().texto).toContain('restaurado');
      c.restaurar('TEMA', 999);
      expect(c.aviso().texto).toContain('No se encontró el registro del baneo');

      c.abrirBaneo('COMENTARIO', 10);
      f.detectChanges();
      c.confirmarBaneo();
      expect(c.baneando()).not.toBeNull();
      c.formBaneo.setValue({ motivo: 'Lenguaje ofensivo' });
      c.confirmarBaneo();
      esperar('POST', `${API.apiModeracion}/baneos`).flush(baneo());
      categorias().flush(CATEGORIAS);
      esperar('GET', `${API.apiForos}/temas/7`).flush(detalle(tema({ id: 7 })));
      esperar('GET', `${API.apiModeracion}/baneos`).flush([]);
      expect(c.aviso().texto).toBe('Comentario baneado.');

      c.abrirBaneo('TEMA', 7);
      c.formBaneo.setValue({ motivo: 'Spam reiterado' });
      c.confirmarBaneo();
      esperar('POST', `${API.apiModeracion}/baneos`).flush(baneo());
      categorias().flush(CATEGORIAS);
      esperar('GET', `${API.apiForos}/temas/7`).flush(detalle(temaBaneado));
      esperar('GET', `${API.apiModeracion}/baneos`).flush([]);
      expect(c.aviso().texto).toContain('Tema baneado');
    });
  });

  describe('Formulario de tema', () => {
    function abrir(id = 0) {
      const f = TestBed.createComponent(TemaForm);
      f.componentRef.setInput('id', id);
      f.detectChanges();
      return { f, c: f.componentInstance as any };
    }

    it('publica un tema en la categoría indicada', () => {
      configurar(CAMILA, { categoria: '2' });
      const { f, c } = abrir();
      categorias().flush(CATEGORIAS);
      expect(c.form.controls.categoriaId.value).toBe(2);
      c.guardar();
      f.detectChanges();
      expect(f.nativeElement.textContent).toContain('obligatorio');

      c.form.setValue({ titulo: 'Mi tema nuevo', categoriaId: 2, contenido: 'Un contenido con más de veinte letras' });
      c.guardar();
      esperar('POST', `${API.apiForos}/temas`).flush(tema({ id: 50 }));
      categorias().flush(CATEGORIAS);
      expect(router.navigate).toHaveBeenCalledWith(['/temas', 50]);
    });

    it('edita un tema propio y muestra los errores', () => {
      configurar(CAMILA);
      const { c } = abrir(1);
      categorias().flush(CATEGORIAS);
      esperar('GET', `${API.apiForos}/temas/1`).flush({ tema: tema(), comentarios: [] });
      expect(c.form.controls.titulo.value).toBe('Spring Boot o Quarkus');
      c.form.controls.contenido.setValue('Contenido editado con más de veinte letras');
      c.guardar();
      responderError(esperar('PUT', `${API.apiForos}/temas/1`), 400, 'Datos no válidos');
      expect(c.error()).toBe('Datos no válidos');
      expect(c.enviando()).toBeFalse();
      c.guardar();
      esperar('PUT', `${API.apiForos}/temas/1`).flush(tema());
      categorias().flush(CATEGORIAS);
      expect(router.navigate).toHaveBeenCalledWith(['/temas', 1]);
    });

    it('no deja editar un tema ajeno o inexistente', () => {
      configurar(DIEGO);
      const { f, c } = abrir(1);
      responderError(categorias(), 500);
      esperar('GET', `${API.apiForos}/temas/1`).flush({ tema: tema(), comentarios: [] });
      f.detectChanges();
      expect(c.noEncontrado()).toBeTrue();
      expect(f.nativeElement.textContent).toContain('No puedes editar este tema');

      TestBed.resetTestingModule();
      configurar(CAMILA);
      const otro = abrir(99);
      categorias().flush(CATEGORIAS);
      responderError(esperar('GET', `${API.apiForos}/temas/99`), 404);
      expect(otro.c.noEncontrado()).toBeTrue();
      http().verify();
    });
  });
});
