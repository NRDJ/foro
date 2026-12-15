import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Categoria, Comentario, DatosTema, FiltroTemas, Pagina, Tema, TemaDetalle } from '../models/modelos';

/** Categorías, temas y comentarios de ms-foros. */
@Injectable({ providedIn: 'root' })
export class ForoService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiForos;

  categorias(): Observable<Categoria[]> {
    return this.http.get<Categoria[]>(`${this.api}/categorias`);
  }

  buscarTemas(filtro: FiltroTemas, pagina: number, tamano: number): Observable<Pagina<Tema>> {
    let params = new HttpParams().set('page', pagina).set('size', tamano);
    if (filtro.texto?.trim()) params = params.set('q', filtro.texto.trim());
    if (filtro.categoriaId) params = params.set('categoriaId', filtro.categoriaId);
    if (filtro.autorId) params = params.set('autorId', filtro.autorId);
    return this.http.get<Pagina<Tema>>(`${this.api}/temas`, { params });
  }

  tema(id: number): Observable<TemaDetalle> {
    return this.http.get<TemaDetalle>(`${this.api}/temas/${id}`);
  }

  publicarTema(datos: DatosTema): Observable<Tema> {
    return this.http.post<Tema>(`${this.api}/temas`, datos);
  }

  editarTema(id: number, datos: DatosTema): Observable<Tema> {
    return this.http.put<Tema>(`${this.api}/temas/${id}`, datos);
  }

  eliminarTema(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/temas/${id}`);
  }

  comentar(temaId: number, contenido: string): Observable<Comentario> {
    return this.http.post<Comentario>(`${this.api}/temas/${temaId}/comentarios`, { contenido });
  }

  comentario(id: number): Observable<Comentario> {
    return this.http.get<Comentario>(`${this.api}/comentarios/${id}`);
  }

  editarComentario(id: number, contenido: string): Observable<Comentario> {
    return this.http.put<Comentario>(`${this.api}/comentarios/${id}`, { contenido });
  }

  eliminarComentario(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/comentarios/${id}`);
  }
}
