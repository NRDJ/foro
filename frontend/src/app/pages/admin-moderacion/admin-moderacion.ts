import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ErrorCampo } from '../../components/error-campo';
import { BaneoDetallado, TipoContenido } from '../../models/modelos';
import { mensajeDeError } from '../../services/errores';
import { ForoFacade } from '../../services/foro.facade';
import { sinSoloEspacios } from '../../validators/validadores';

/** Panel del administrador: baneos vigentes en ms-moderacion. */
@Component({
  selector: 'app-admin-moderacion',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, ErrorCampo],
  templateUrl: './admin-moderacion.html',
})
export class AdminModeracion implements OnInit {
  protected readonly foro = inject(ForoFacade);
  protected readonly filtro = signal<TipoContenido | ''>('');
  private readonly todos = signal<BaneoDetallado[]>([]);
  /** Lo que se muestra en la tabla; los indicadores siempre cuentan todos los baneos. */
  protected readonly baneos = computed(() => this.todos().filter((b) => !this.filtro() || b.tipo === this.filtro()));
  protected readonly cargando = signal(false);
  protected readonly editando = signal<number | null>(null);
  protected readonly aviso = signal<{ tipo: 'info' | 'danger'; texto: string } | null>(null);

  protected readonly total = computed(() => this.todos().length);
  protected readonly totalTemas = computed(() => this.todos().filter((b) => b.tipo === 'TEMA').length);
  protected readonly totalComentarios = computed(() => this.todos().filter((b) => b.tipo === 'COMENTARIO').length);

  protected readonly formMotivo = inject(FormBuilder).nonNullable.group({
    motivo: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(255), sinSoloEspacios()]],
  });

  ngOnInit(): void {
    this.cargar();
  }

  filtrar(tipo: string): void {
    this.filtro.set(tipo as TipoContenido | '');
  }

  cargar(): void {
    this.cargando.set(true);
    this.foro.baneosDetallados('').subscribe({
      next: (lista) => {
        this.todos.set(lista);
        this.cargando.set(false);
      },
      error: (e) => {
        this.aviso.set({ tipo: 'danger', texto: mensajeDeError(e) });
        this.cargando.set(false);
      },
    });
  }

  editar(b: BaneoDetallado): void {
    this.editando.set(b.id);
    this.formMotivo.setValue({ motivo: b.motivo });
  }

  guardar(b: BaneoDetallado): void {
    if (this.formMotivo.invalid) {
      this.formMotivo.markAllAsTouched();
      return;
    }
    this.foro.actualizarMotivo(b.id, this.formMotivo.getRawValue().motivo).subscribe({
      next: () => {
        this.aviso.set({ tipo: 'info', texto: 'Motivo actualizado.' });
        this.editando.set(null);
        this.cargar();
      },
      error: (e) => this.aviso.set({ tipo: 'danger', texto: mensajeDeError(e) }),
    });
  }

  revertir(b: BaneoDetallado): void {
    if (!confirm('¿Revertir el baneo? El contenido volverá a ser visible para todos.')) return;
    this.foro.revertirBaneo(b.id).subscribe({
      next: () => {
        this.aviso.set({ tipo: 'info', texto: 'Baneo revertido: el contenido es visible otra vez.' });
        this.cargar();
      },
      error: (e) => this.aviso.set({ tipo: 'danger', texto: mensajeDeError(e) }),
    });
  }
}
