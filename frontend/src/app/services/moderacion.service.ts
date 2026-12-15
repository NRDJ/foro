import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Baneo, TipoContenido } from '../models/modelos';

/** Baneos de ms-moderacion (solo ADMIN). */
@Injectable({ providedIn: 'root' })
export class ModeracionService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiModeracion}/baneos`;

  listar(tipo: TipoContenido | '' = ''): Observable<Baneo[]> {
    const params = tipo ? new HttpParams().set('tipo', tipo) : undefined;
    return this.http.get<Baneo[]>(this.api, { params });
  }

  banear(tipo: TipoContenido, contenidoId: number, motivo: string): Observable<Baneo> {
    return this.http.post<Baneo>(this.api, { tipo, contenidoId, motivo: motivo.trim() });
  }

  actualizarMotivo(id: number, motivo: string): Observable<Baneo> {
    return this.http.put<Baneo>(`${this.api}/${id}`, { motivo: motivo.trim() });
  }

  revertir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.api}/${id}`);
  }
}
