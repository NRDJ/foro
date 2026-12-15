import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Rol, Usuario } from '../models/modelos';

/** CRUD de usuarios de ms-usuarios (perfil propio y administración). */
@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUsuarios}/usuarios`;

  listar(texto = '', rol: Rol | '' = ''): Observable<Usuario[]> {
    let params = new HttpParams();
    if (texto.trim()) params = params.set('q', texto.trim());
    if (rol) params = params.set('rol', rol);
    return this.http.get<Usuario[]>(this.api, { params });
  }

  crear(datos: { username: string; email: string; nombre: string; password: string; rol: Rol }): Observable<Usuario> {
    return this.http.post<Usuario>(this.api, datos);
  }

  actualizar(id: number, datos: { email: string; nombre: string; rol?: Rol }): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.api}/${id}`, datos);
  }

  cambiarClave(id: number, actual: string, nueva: string): Observable<void> {
    return this.http.put<void>(`${this.api}/${id}/password`, { actual, nueva });
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/${id}`);
  }
}
