import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { Component, OnInit, inject, input, numberAttribute, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { ErrorCampo } from '../../components/error-campo';
import { Baneo, Comentario, TemaDetalle as Detalle, TipoContenido } from '../../models/modelos';
import { mensajeDeError } from '../../services/errores';
import { ForoFacade } from '../../services/foro.facade';
import { sinSoloEspacios } from '../../validators/validadores';

@Component({
  selector: 'app-tema-detalle',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, NgTemplateOutlet, ErrorCampo],
  templateUrl: './tema-detalle.html',
})
export class TemaDetalle implements OnInit {
  protected readonly foro = inject(ForoFacade);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;

  /** Parámetro :id de la ruta (withComponentInputBinding). */
  readonly id = input(0, { transform: numberAttribute });

  protected readonly detalle = signal<Detalle | null>(null);
  protected readonly noEncontrado = signal(false);
  protected readonly baneos = signal(new Map<string, Baneo>());
  protected readonly aviso = signal<{ tipo: 'success' | 'danger'; texto: string } | null>(null);

  /** Comentario que se está editando, y tema o comentario que se está baneando. */
  protected readonly enviando = signal(false);
  protected readonly editando = signal<number | null>(null);
  protected readonly baneando = signal<{ tipo: TipoContenido; id: number } | null>(null);

  protected readonly formComentario = this.fb.group({
    contenido: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(1000), sinSoloEspacios()]],
  });
  protected readonly formEdicion = this.fb.group({
    contenido: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(1000), sinSoloEspacios()]],
  });
  protected readonly formBaneo = this.fb.group({
    motivo: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(255), sinSoloEspacios()]],
  });

  ngOnInit(): void {
    this.cargar();
  }

  /** Trae el tema y sus comentarios desde ms-foros; un administrador recibe también lo baneado. */
  cargar(): void {
    this.foro.tema(this.id()).subscribe({
      next: (d) => this.detalle.set(d),
      error: (e) => {
        if (e?.status === 404) this.noEncontrado.set(true);
        else this.aviso.set({ tipo: 'danger', texto: mensajeDeError(e) });
      },
    });
    if (this.foro.esAdmin()) {
      this.foro.mapaDeBaneos().subscribe({ next: (m) => this.baneos.set(m), error: () => undefined });
    }
  }

  baneoDe(tipo: TipoContenido, id: number): Baneo | undefined {
    return this.baneos().get(`${tipo}-${id}`);
  }

  comentar(): void {
    if (this.formComentario.invalid) {
      this.formComentario.markAllAsTouched();
      return;
    }
    this.ejecutar(this.foro.comentar(this.id(), this.formComentario.getRawValue().contenido), 'Comentario publicado.', () =>
      this.formComentario.reset(),
    );
  }

  editar(c: Comentario): void {
    this.editando.set(c.id);
    this.formEdicion.setValue({ contenido: c.contenido });
  }

  guardarEdicion(c: Comentario): void {
    if (this.formEdicion.invalid) {
      this.formEdicion.markAllAsTouched();
      return;
    }
    this.ejecutar(this.foro.editarComentario(c.id, this.formEdicion.getRawValue().contenido), 'Comentario actualizado.', () =>
      this.editando.set(null),
    );
  }

  eliminarComentario(c: Comentario): void {
    if (confirm('¿Eliminar este comentario?')) {
      this.ejecutar(this.foro.eliminarComentario(c.id), 'Comentario eliminado.');
    }
  }

  eliminarTema(): void {
    if (!confirm('¿Eliminar este tema y todos sus comentarios?')) return;
    this.foro.eliminarTema(this.id()).subscribe({
      next: () => this.router.navigateByUrl('/'),
      error: (e) => this.aviso.set({ tipo: 'danger', texto: mensajeDeError(e) }),
    });
  }

  abrirBaneo(tipo: TipoContenido, id: number): void {
    this.baneando.set({ tipo, id });
    this.formBaneo.reset();
  }

  confirmarBaneo(): void {
    const objetivo = this.baneando()!;
    if (this.formBaneo.invalid) {
      this.formBaneo.markAllAsTouched();
      return;
    }
    const texto = objetivo.tipo === 'TEMA' ? 'Tema baneado: ya no lo ven los demás usuarios.' : 'Comentario baneado.';
    this.ejecutar(this.foro.banear(objetivo.tipo, objetivo.id, this.formBaneo.getRawValue().motivo), texto, () =>
      this.baneando.set(null),
    );
  }

  restaurar(tipo: TipoContenido, id: number): void {
    const baneo = this.baneoDe(tipo, id);
    if (baneo) {
      this.ejecutar(this.foro.revertirBaneo(baneo.id), 'Contenido restaurado: vuelve a ser visible.');
    } else {
      this.aviso.set({ tipo: 'danger', texto: 'No se encontró el registro del baneo. Recarga la página e inténtalo otra vez.' });
    }
  }

  /** Ejecuta una acción contra la API, muestra el resultado y vuelve a cargar el tema. */
  private ejecutar(accion: Observable<unknown>, exito: string, despues?: () => void): void {
    if (this.enviando()) return; // evita duplicar la acción con un doble clic
    this.enviando.set(true);
    accion.subscribe({
      next: () => {
        this.enviando.set(false);
        this.aviso.set({ tipo: 'success', texto: exito });
        despues?.();
        this.cargar();
      },
      error: (e) => {
        this.enviando.set(false);
        this.aviso.set({ tipo: 'danger', texto: mensajeDeError(e) });
      },
    });
  }
}
