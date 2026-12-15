import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { TarjetaTema } from '../../components/tarjeta-tema';
import { Tema } from '../../models/modelos';
import { mensajeDeError } from '../../services/errores';
import { ForoFacade } from '../../services/foro.facade';

const POR_PAGINA = 6;

@Component({
  selector: 'app-inicio',
  imports: [FormsModule, RouterLink, TarjetaTema],
  templateUrl: './inicio.html',
})
export class Inicio implements OnInit {
  protected readonly foro = inject(ForoFacade);
  protected readonly bienvenida = inject(ActivatedRoute).snapshot.queryParamMap.has('bienvenida');

  protected readonly temas = signal<Tema[]>([]);
  protected readonly total = signal(0);
  protected readonly cargando = signal(false);
  protected readonly error = signal('');

  private texto = '';
  private categoriaId: number | null = null;
  private pagina = 0;
  private peticion?: Subscription;

  ngOnInit(): void {
    this.foro.cargarCategorias().subscribe({ error: (e) => this.error.set(mensajeDeError(e)) });
    this.cargar(true);
  }

  filtrar(texto: string, categoriaId: number | null): void {
    this.texto = texto.slice(0, 100);
    this.categoriaId = categoriaId;
    this.cargar(true);
  }

  verMas(): void {
    this.cargar(false);
  }

  /** Pide una página de temas a ms-foros; si es una búsqueda nueva reemplaza la lista, si no la amplía. */
  private cargar(nueva: boolean): void {
    this.peticion?.unsubscribe();
    this.pagina = nueva ? 0 : this.pagina + 1;
    this.cargando.set(true);
    this.peticion = this.foro.buscarTemas({ texto: this.texto, categoriaId: this.categoriaId }, this.pagina, POR_PAGINA)
      .subscribe({
        next: (p) => {
          this.temas.set(nueva ? p.contenido : [...this.temas(), ...p.contenido]);
          this.total.set(p.totalElementos);
          this.error.set('');
          this.cargando.set(false);
        },
        error: (e) => {
          this.error.set(mensajeDeError(e));
          this.cargando.set(false);
        },
      });
  }
}
