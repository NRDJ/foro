import { TestBed } from '@angular/core/testing';
import { API, esperar, http, iniciarSesion, proveedores } from '../../testing/apoyo';
import { ForoService } from './foro.service';
import { ModeracionService } from './moderacion.service';
import { UsuariosService } from './usuarios.service';

describe('Servicios HTTP de los microservicios', () => {
  beforeEach(() => {
    iniciarSesion(null);
    TestBed.configureTestingModule({ providers: proveedores() });
  });

  afterEach(() => http().verify());

  it('UsuariosService llama a ms-usuarios', () => {
    const s = TestBed.inject(UsuariosService);
    s.listar().subscribe();
    expect(esperar('GET', `${API.apiUsuarios}/usuarios`).request.params.keys()).toEqual([]);
    s.listar(' cam ', 'USUARIO').subscribe();
    const filtrado = esperar('GET', `${API.apiUsuarios}/usuarios`);
    expect(filtrado.request.params.get('q')).toBe('cam');
    expect(filtrado.request.params.get('rol')).toBe('USUARIO');

    const nuevo = { username: 'u', email: 'u@foro.cl', nombre: 'U', password: 'Foro2026!', rol: 'ADMIN' as const };
    s.crear(nuevo).subscribe();
    expect(esperar('POST', `${API.apiUsuarios}/usuarios`).request.body).toEqual(nuevo);
    s.actualizar(5, { email: 'e@foro.cl', nombre: 'N' }).subscribe();
    esperar('PUT', `${API.apiUsuarios}/usuarios/5`);
    s.cambiarClave(5, 'Vieja2026!', 'Nueva2026!').subscribe();
    expect(esperar('PUT', `${API.apiUsuarios}/usuarios/5/password`).request.body).toEqual({ actual: 'Vieja2026!', nueva: 'Nueva2026!' });
    s.eliminar(5).subscribe();
    esperar('DELETE', `${API.apiUsuarios}/usuarios/5`);
  });

  it('ForoService llama a ms-foros', () => {
    const s = TestBed.inject(ForoService);
    s.categorias().subscribe();
    esperar('GET', `${API.apiForos}/categorias`);

    s.buscarTemas({}, 0, 6).subscribe();
    const todos = esperar('GET', `${API.apiForos}/temas`);
    expect(todos.request.params.keys().sort()).toEqual(['page', 'size']);
    s.buscarTemas({ texto: ' oracle ', categoriaId: 1, autorId: 2 }, 1, 6).subscribe();
    const filtro = esperar('GET', `${API.apiForos}/temas`).request.params;
    expect([filtro.get('q'), filtro.get('categoriaId'), filtro.get('autorId'), filtro.get('page')]).toEqual(['oracle', '1', '2', '1']);

    const datos = { titulo: 'T', contenido: 'C', categoriaId: 1 };
    s.tema(3).subscribe();
    esperar('GET', `${API.apiForos}/temas/3`);
    s.publicarTema(datos).subscribe();
    esperar('POST', `${API.apiForos}/temas`);
    s.editarTema(3, datos).subscribe();
    esperar('PUT', `${API.apiForos}/temas/3`);
    s.eliminarTema(3).subscribe();
    esperar('DELETE', `${API.apiForos}/temas/3`);
    s.comentar(3, 'Hola').subscribe();
    expect(esperar('POST', `${API.apiForos}/temas/3/comentarios`).request.body).toEqual({ contenido: 'Hola' });
    s.comentario(9).subscribe();
    esperar('GET', `${API.apiForos}/comentarios/9`);
    s.editarComentario(9, 'Editado').subscribe();
    esperar('PUT', `${API.apiForos}/comentarios/9`);
    s.eliminarComentario(9).subscribe();
    esperar('DELETE', `${API.apiForos}/comentarios/9`);
  });

  it('ModeracionService llama a ms-moderacion', () => {
    const s = TestBed.inject(ModeracionService);
    s.listar().subscribe();
    expect(esperar('GET', `${API.apiModeracion}/baneos`).request.params.has('tipo')).toBeFalse();
    s.listar('COMENTARIO').subscribe();
    expect(esperar('GET', `${API.apiModeracion}/baneos`).request.params.get('tipo')).toBe('COMENTARIO');
    s.banear('TEMA', 4, ' Spam ').subscribe();
    expect(esperar('POST', `${API.apiModeracion}/baneos`).request.body).toEqual({ tipo: 'TEMA', contenidoId: 4, motivo: 'Spam' });
    s.actualizarMotivo(2, 'Otro motivo').subscribe();
    esperar('PUT', `${API.apiModeracion}/baneos/2`);
    s.revertir(2).subscribe();
    esperar('DELETE', `${API.apiModeracion}/baneos/2`);
  });
});
