import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, switchMap, tap } from 'rxjs';
import { visualDe } from '../data/categorias-visuales';
import {
  Baneo, BaneoDetallado, Categoria, Comentario, DatosTema, FiltroTemas, Pagina, Rol, Tema, TemaDetalle, TipoContenido,
  Usuario, VisualCategoria,
} from '../models/modelos';
import { AuthService } from './auth.service';
import { ForoService } from './foro.service';
import { ModeracionService } from './moderacion.service';
import { UsuariosService } from './usuarios.service';

/**
 * Patrón Facade: los componentes solo conocen esta clase. Por dentro coordina los servicios que
 * hablan con ms-usuarios, ms-foros y ms-moderacion, y reúne en un solo lugar la lógica de la vista
 * (permisos, categorías en caché, texto de los baneos).
 */
@Injectable({ providedIn: 'root' })
export class ForoFacade {
  private readonly auth = inject(AuthService);
  private readonly foro = inject(ForoService);
  private readonly moderacion = inject(ModeracionService);
  private readonly usuarios = inject(UsuariosService);

  readonly usuario = this.auth.actual;
  readonly esAdmin = this.auth.esAdmin;

  /** Patrón Observer: la lista de categorías se carga una vez y todas las vistas la leen como signal. */
  readonly categorias = signal<Categoria[]>([]);

  // ---- Categorías ----

  cargarCategorias(): Observable<Categoria[]> {
    return this.foro.categorias().pipe(tap((lista) => this.categorias.set(lista)));
  }

  visual(categoriaId: number): VisualCategoria {
    return visualDe(categoriaId);
  }

  // ---- Temas y comentarios ----

  buscarTemas(filtro: FiltroTemas, pagina = 0, tamano = 6): Observable<Pagina<Tema>> {
    return this.foro.buscarTemas(filtro, pagina, tamano);
  }

  tema(id: number): Observable<TemaDetalle> {
    return this.foro.tema(id);
  }

  /** El autor o un administrador pueden modificar y eliminar. */
  puedeGestionar(autorId: number): boolean {
    const yo = this.usuario();
    return !!yo && (yo.rol === 'ADMIN' || yo.id === autorId);
  }

  publicarTema(datos: DatosTema): Observable<Tema> {
    return this.foro.publicarTema(datos).pipe(tap(() => this.refrescarCategorias()));
  }

  editarTema(id: number, datos: DatosTema): Observable<Tema> {
    return this.foro.editarTema(id, datos).pipe(tap(() => this.refrescarCategorias()));
  }

  eliminarTema(id: number): Observable<void> {
    return this.foro.eliminarTema(id).pipe(tap(() => this.refrescarCategorias()));
  }

  comentar(temaId: number, contenido: string): Observable<Comentario> {
    return this.foro.comentar(temaId, contenido.trim());
  }

  editarComentario(id: number, contenido: string): Observable<Comentario> {
    return this.foro.editarComentario(id, contenido.trim());
  }

  eliminarComentario(id: number): Observable<void> {
    return this.foro.eliminarComentario(id);
  }

  // ---- Moderación (solo ADMIN) ----

  banear(tipo: TipoContenido, contenidoId: number, motivo: string): Observable<Baneo> {
    return this.moderacion.banear(tipo, contenidoId, motivo).pipe(tap(() => this.refrescarCategorias()));
  }

  revertirBaneo(id: number): Observable<void> {
    return this.moderacion.revertir(id).pipe(tap(() => this.refrescarCategorias()));
  }

  actualizarMotivo(id: number, motivo: string): Observable<Baneo> {
    return this.moderacion.actualizarMotivo(id, motivo);
  }

  /** Baneos vigentes por "TIPO-id", para mostrar el motivo o revertirlos desde la página del tema. */
  mapaDeBaneos(): Observable<Map<string, Baneo>> {
    return this.moderacion.listar().pipe(map((lista) => new Map(lista.map((b) => [`${b.tipo}-${b.contenidoId}`, b]))));
  }

  /** Lista los baneos con el título del tema o el texto del comentario (el ADMIN sí puede leerlos). */
  baneosDetallados(tipo: TipoContenido | ''): Observable<BaneoDetallado[]> {
    return this.moderacion.listar(tipo).pipe(
      switchMap((baneos) => (baneos.length ? forkJoin(baneos.map((b) => this.detallar(b))) : of([]))),
    );
  }

  private detallar(b: Baneo): Observable<BaneoDetallado> {
    const contenido$ = b.tipo === 'TEMA'
      ? this.foro.tema(b.contenidoId).pipe(map((d) => ({ descripcion: d.tema.titulo, temaId: d.tema.id })))
      : this.foro.comentario(b.contenidoId).pipe(map((c) => ({ descripcion: c.contenido, temaId: c.temaId })));
    return contenido$.pipe(
      map((datos) => ({ ...b, ...datos })),
      catchError(() => of({ ...b, descripcion: `(${b.tipo === 'TEMA' ? 'tema' : 'comentario'} eliminado)` })),
    );
  }

  // ---- Perfil y usuarios ----

  actualizarPerfil(datos: { nombre: string; email: string }): Observable<Usuario> {
    const yo = this.usuario()!;
    return this.usuarios.actualizar(yo.id, { nombre: datos.nombre.trim(), email: datos.email.trim() })
      .pipe(tap((u) => this.auth.actualizarUsuario(u)));
  }

  cambiarClave(actual: string, nueva: string): Observable<void> {
    return this.usuarios.cambiarClave(this.usuario()!.id, actual, nueva);
  }

  eliminarMiCuenta(): Observable<void> {
    return this.usuarios.eliminar(this.usuario()!.id).pipe(tap(() => this.auth.logout()));
  }

  listarUsuarios(texto: string, rol: Rol | ''): Observable<Usuario[]> {
    return this.usuarios.listar(texto, rol);
  }

  crearUsuario(datos: { username: string; email: string; nombre: string; password: string; rol: Rol }): Observable<Usuario> {
    return this.usuarios.crear(datos);
  }

  cambiarRol(u: Usuario, rol: Rol): Observable<Usuario> {
    return this.usuarios.actualizar(u.id, { email: u.email, nombre: u.nombre, rol });
  }

  eliminarUsuario(id: number): Observable<void> {
    return this.usuarios.eliminar(id);
  }

  /** Los totales por categoría cambian al publicar, eliminar o banear temas. */
  private refrescarCategorias(): void {
    this.cargarCategorias().subscribe({ error: () => undefined });
  }
}
