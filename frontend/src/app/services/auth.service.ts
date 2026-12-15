import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { LoginResponse, RecuperacionResponse, Sesion, Usuario } from '../models/modelos';

const CLAVE_SESION = 'agora.sesion';

/**
 * Sesión del usuario contra ms-usuarios.
 * Patrón Singleton: providedIn 'root' crea una sola instancia, así la sesión es la misma en todas las páginas.
 * Patrón Observer: la sesión es un signal; la barra, los guards y las páginas reaccionan cuando cambia.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUsuarios}/auth`;

  private readonly sesion = signal<Sesion | null>(this.leerSesion());

  readonly actual = computed<Usuario | null>(() => this.sesion()?.usuario ?? null);
  readonly esAdmin = computed(() => this.actual()?.rol === 'ADMIN');

  token(): string | null {
    const s = this.sesion();
    if (s && s.expira <= Date.now()) {
      this.logout();
      return null;
    }
    return s?.token ?? null;
  }

  login(username: string, password: string): Observable<Usuario> {
    return this.http.post<LoginResponse>(`${this.api}/login`, { username: username.trim(), password }).pipe(
      tap((r) => this.guardarSesion({ token: r.token, expira: Date.now() + r.expiraEnSegundos * 1000, usuario: r.usuario })),
      map((r) => r.usuario),
    );
  }

  registrar(datos: { username: string; email: string; nombre: string; password: string }): Observable<Usuario> {
    return this.http.post<Usuario>(`${this.api}/registro`, datos);
  }

  solicitarRecuperacion(email: string): Observable<RecuperacionResponse> {
    return this.http.post<RecuperacionResponse>(`${this.api}/recuperar`, { email: email.trim() });
  }

  restablecer(email: string, codigo: string, nueva: string): Observable<void> {
    return this.http.post<void>(`${this.api}/restablecer`, { email: email.trim(), codigo: codigo.trim(), nueva });
  }

  /** Refleja en la sesión los datos que el usuario cambió en su perfil. */
  actualizarUsuario(usuario: Usuario): void {
    const s = this.sesion();
    if (s && s.usuario.id === usuario.id) {
      this.guardarSesion({ ...s, usuario });
    }
  }

  logout(): void {
    this.guardarSesion(null);
  }

  private guardarSesion(sesion: Sesion | null): void {
    this.sesion.set(sesion);
    try {
      if (sesion) localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
      else localStorage.removeItem(CLAVE_SESION);
    } catch {
      // Sin almacenamiento disponible: la sesión dura hasta recargar la página.
    }
  }

  private leerSesion(): Sesion | null {
    try {
      const sesion = JSON.parse(localStorage.getItem(CLAVE_SESION) ?? 'null') as Sesion | null;
      return sesion && sesion.expira > Date.now() ? sesion : null;
    } catch {
      return null;
    }
  }
}
