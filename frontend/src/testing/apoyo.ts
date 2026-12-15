import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../environments/environment';
import { Baneo, Categoria, Comentario, Pagina, Tema, Usuario } from '../app/models/modelos';
import { authInterceptor } from '../app/services/auth.interceptor';

/** Datos y utilidades compartidas por las pruebas unitarias (no forman parte de la aplicación). */

export const API = environment;

export const ADMIN: Usuario = {
  id: 1, username: 'admin', email: 'admin@foro.cl', nombre: 'Administración del Foro', rol: 'ADMIN',
  fechaCreacion: '2026-08-01T10:00:00', fechaActualizacion: '2026-08-01T10:00:00',
};

export const CAMILA: Usuario = {
  id: 2, username: 'camila.rojas', email: 'camila.rojas@foro.cl', nombre: 'Camila Rojas', rol: 'USUARIO',
  fechaCreacion: '2026-08-03T12:30:00', fechaActualizacion: '2026-08-03T12:30:00',
};

export const DIEGO: Usuario = { ...CAMILA, id: 3, username: 'diego.soto', email: 'diego.soto@foro.cl', nombre: 'Diego Soto' };

export const CATEGORIAS: Categoria[] = [
  { id: 1, nombre: 'Tecnología', descripcion: 'Programación', totalTemas: 2 },
  { id: 2, nombre: 'Videojuegos', descripcion: 'Juegos', totalTemas: 1 },
];

export function tema(parcial: Partial<Tema> = {}): Tema {
  return {
    id: 1, titulo: 'Spring Boot o Quarkus', contenido: 'Contenido del tema de prueba', categoriaId: 1,
    categoriaNombre: 'Tecnología', autorId: CAMILA.id, autorUsername: CAMILA.username, estado: 'VISIBLE',
    totalComentarios: 1, fechaCreacion: '2026-09-01T10:00:00', fechaActualizacion: '2026-09-01T10:00:00', ...parcial,
  };
}

export function comentario(parcial: Partial<Comentario> = {}): Comentario {
  return {
    id: 10, contenido: 'Buen tema', temaId: 1, autorId: DIEGO.id, autorUsername: DIEGO.username, estado: 'VISIBLE',
    fechaCreacion: '2026-09-01T12:00:00', fechaActualizacion: '2026-09-01T12:00:00', ...parcial,
  };
}

export function baneo(parcial: Partial<Baneo> = {}): Baneo {
  return {
    id: 1, tipo: 'TEMA', contenidoId: 7, motivo: 'Spam reiterado', moderadorId: 1, moderadorUsername: 'admin',
    fechaCreacion: '2026-09-07T08:00:00', fechaActualizacion: '2026-09-07T08:00:00', ...parcial,
  };
}

export function pagina<T>(contenido: T[], totalElementos = contenido.length): Pagina<T> {
  return { contenido, pagina: 0, tamano: 6, totalElementos, totalPaginas: 1 };
}

/** Deja una sesión iniciada en el navegador (AuthService la lee al crearse). */
export function iniciarSesion(usuario: Usuario | null): void {
  if (usuario) {
    localStorage.setItem('agora.sesion', JSON.stringify({ token: `token-${usuario.username}`, expira: Date.now() + 3_600_000, usuario }));
  } else {
    localStorage.removeItem('agora.sesion');
  }
}

/** HttpClient falso, interceptor real y un router vacío. */
export function proveedores(): unknown[] {
  return [provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting(), provideRouter([])];
}

export function http(): HttpTestingController {
  return TestBed.inject(HttpTestingController);
}

/** Responde con un error con el mismo formato JSON que usan los microservicios. */
export function responderError(req: TestRequest, status: number, mensaje = 'Error de prueba'): void {
  req.flush({ status, mensaje }, { status, statusText: 'Error' });
}

/** Busca una solicitud por método y URL (sin parámetros). */
export function esperar(metodo: string, url: string): TestRequest {
  return http().expectOne((r) => r.method === metodo && r.url === url);
}
