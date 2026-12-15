import { TestBed } from '@angular/core/testing';
import { ADMIN, API, CAMILA, CATEGORIAS, DIEGO, baneo, comentario, esperar, http, iniciarSesion, pagina, proveedores, responderError, tema } from '../../testing/apoyo';
import { BaneoDetallado } from '../models/modelos';
import { AuthService } from './auth.service';
import { ForoFacade } from './foro.facade';

describe('ForoFacade', () => {
  let foro: ForoFacade;

  function crear(usuario: typeof ADMIN | null): void {
    iniciarSesion(usuario);
    TestBed.configureTestingModule({ providers: proveedores() });
    foro = TestBed.inject(ForoFacade);
  }

  /** Las acciones que cambian los totales vuelven a pedir las categorías. */
  function refrescoCategorias(): void {
    esperar('GET', `${API.apiForos}/categorias`).flush(CATEGORIAS);
  }

  afterEach(() => {
    http().verify();
    iniciarSesion(null);
  });

  it('guarda las categorías como signal y entrega su ilustración', () => {
    crear(null);
    foro.cargarCategorias().subscribe();
    refrescoCategorias();
    expect(foro.categorias().length).toBe(2);
    expect(foro.visual(1).icono).toBe('bi-cpu');
  });

  it('decide quién puede gestionar un tema', () => {
    crear(null);
    expect(foro.puedeGestionar(CAMILA.id)).toBeFalse();
    TestBed.resetTestingModule();
    crear(CAMILA);
    expect(foro.puedeGestionar(CAMILA.id)).toBeTrue();
    expect(foro.puedeGestionar(DIEGO.id)).toBeFalse();
    TestBed.resetTestingModule();
    crear(ADMIN);
    expect(foro.puedeGestionar(DIEGO.id)).toBeTrue();
  });

  it('publica, edita y elimina temas y refresca los totales', () => {
    crear(CAMILA);
    const datos = { titulo: 'Título', contenido: 'Contenido', categoriaId: 1 };
    foro.buscarTemas({ texto: 'a' }).subscribe();
    esperar('GET', `${API.apiForos}/temas`).flush(pagina([tema()]));
    foro.tema(1).subscribe();
    esperar('GET', `${API.apiForos}/temas/1`).flush({ tema: tema(), comentarios: [] });

    foro.publicarTema(datos).subscribe();
    esperar('POST', `${API.apiForos}/temas`).flush(tema());
    refrescoCategorias();
    foro.editarTema(1, datos).subscribe();
    esperar('PUT', `${API.apiForos}/temas/1`).flush(tema());
    refrescoCategorias();
    let eliminado = false;
    foro.eliminarTema(1).subscribe(() => (eliminado = true));
    esperar('DELETE', `${API.apiForos}/temas/1`).flush(null);
    // Si falla el refresco, la acción principal no se ve afectada.
    responderError(esperar('GET', `${API.apiForos}/categorias`), 500);
    expect(eliminado).toBeTrue();
    expect(foro.categorias()).toEqual(CATEGORIAS);
  });

  it('comenta, edita y elimina comentarios recortando espacios', () => {
    crear(CAMILA);
    foro.comentar(1, '  Hola  ').subscribe();
    expect(esperar('POST', `${API.apiForos}/temas/1/comentarios`).request.body).toEqual({ contenido: 'Hola' });
    foro.editarComentario(10, ' Editado ').subscribe();
    expect(esperar('PUT', `${API.apiForos}/comentarios/10`).request.body).toEqual({ contenido: 'Editado' });
    let eliminado = false;
    foro.eliminarComentario(10).subscribe(() => (eliminado = true));
    esperar('DELETE', `${API.apiForos}/comentarios/10`).flush(null);
    expect(eliminado).toBeTrue();
  });

  it('banea, revierte y edita el motivo', () => {
    crear(ADMIN);
    foro.banear('TEMA', 1, 'Spam').subscribe();
    esperar('POST', `${API.apiModeracion}/baneos`).flush(baneo());
    refrescoCategorias();
    foro.revertirBaneo(1).subscribe();
    esperar('DELETE', `${API.apiModeracion}/baneos/1`).flush(null);
    refrescoCategorias();
    foro.actualizarMotivo(1, 'Otro motivo').subscribe();
    const put = esperar('PUT', `${API.apiModeracion}/baneos/1`);
    expect(put.request.body).toEqual({ motivo: 'Otro motivo' });
    put.flush(baneo());
    expect(foro.categorias()).toEqual(CATEGORIAS);
  });

  it('arma el mapa de baneos por tipo e id', () => {
    crear(ADMIN);
    let mapa = new Map();
    foro.mapaDeBaneos().subscribe((m) => (mapa = m));
    esperar('GET', `${API.apiModeracion}/baneos`).flush([baneo(), baneo({ id: 2, tipo: 'COMENTARIO', contenidoId: 10 })]);
    expect(mapa.get('TEMA-7')?.id).toBe(1);
    expect(mapa.get('COMENTARIO-10')?.id).toBe(2);
  });

  it('describe cada baneo con el texto de su contenido', () => {
    crear(ADMIN);
    let lista: BaneoDetallado[] = [];
    foro.baneosDetallados('').subscribe((l) => (lista = l));
    esperar('GET', `${API.apiModeracion}/baneos`).flush([
      baneo({ id: 1, tipo: 'TEMA', contenidoId: 7 }),
      baneo({ id: 2, tipo: 'COMENTARIO', contenidoId: 10 }),
      baneo({ id: 3, tipo: 'TEMA', contenidoId: 99 }),
      baneo({ id: 4, tipo: 'COMENTARIO', contenidoId: 98 }),
    ]);
    esperar('GET', `${API.apiForos}/temas/7`).flush({ tema: tema({ id: 7, titulo: 'Spam' }), comentarios: [] });
    esperar('GET', `${API.apiForos}/comentarios/10`).flush(comentario({ id: 10, temaId: 2, contenido: 'Ofensivo' }));
    responderError(esperar('GET', `${API.apiForos}/temas/99`), 404);
    responderError(esperar('GET', `${API.apiForos}/comentarios/98`), 404);

    expect(lista.map((b) => b.descripcion)).toEqual(['Spam', 'Ofensivo', '(tema eliminado)', '(comentario eliminado)']);
    expect(lista[1].temaId).toBe(2);
  });

  it('devuelve una lista vacía cuando no hay baneos', () => {
    crear(ADMIN);
    let lista: BaneoDetallado[] | undefined;
    foro.baneosDetallados('TEMA').subscribe((l) => (lista = l));
    esperar('GET', `${API.apiModeracion}/baneos`).flush([]);
    expect(lista).toEqual([]);
  });

  it('actualiza el perfil, cambia la clave y elimina la cuenta propia', () => {
    crear(CAMILA);
    const auth = TestBed.inject(AuthService);
    foro.actualizarPerfil({ nombre: ' Camila R. ', email: ' c@foro.cl ' }).subscribe();
    const put = esperar('PUT', `${API.apiUsuarios}/usuarios/2`);
    expect(put.request.body).toEqual({ nombre: 'Camila R.', email: 'c@foro.cl' });
    put.flush({ ...CAMILA, nombre: 'Camila R.' });
    expect(auth.actual()?.nombre).toBe('Camila R.');

    foro.cambiarClave('Vieja2026!', 'Nueva2026!').subscribe();
    esperar('PUT', `${API.apiUsuarios}/usuarios/2/password`).flush(null);
    foro.eliminarMiCuenta().subscribe();
    esperar('DELETE', `${API.apiUsuarios}/usuarios/2`).flush(null);
    expect(auth.actual()).toBeNull();
  });

  it('administra usuarios', () => {
    crear(ADMIN);
    foro.listarUsuarios('cam', '').subscribe();
    esperar('GET', `${API.apiUsuarios}/usuarios`).flush([CAMILA]);
    foro.crearUsuario({ username: 'n', email: 'n@foro.cl', nombre: 'N', password: 'Foro2026!', rol: 'USUARIO' }).subscribe();
    esperar('POST', `${API.apiUsuarios}/usuarios`).flush(CAMILA);
    foro.cambiarRol(CAMILA, 'ADMIN').subscribe();
    expect(esperar('PUT', `${API.apiUsuarios}/usuarios/2`).request.body).toEqual({ email: CAMILA.email, nombre: CAMILA.nombre, rol: 'ADMIN' });
    foro.eliminarUsuario(2).subscribe();
    esperar('DELETE', `${API.apiUsuarios}/usuarios/2`).flush(null);
  });
});
