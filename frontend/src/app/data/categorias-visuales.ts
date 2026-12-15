import { VisualCategoria } from '../models/modelos';

/** Ícono e ilustración de cada categoría (por id). Los datos de la categoría vienen de ms-foros. */
const VISUALES: Record<number, VisualCategoria> = {
  1: { icono: 'bi-cpu', imagen: 'img/categorias/tecnologia.svg' },
  2: { icono: 'bi-controller', imagen: 'img/categorias/videojuegos.svg' },
  3: { icono: 'bi-trophy', imagen: 'img/categorias/deportes.svg' },
  4: { icono: 'bi-film', imagen: 'img/categorias/cine.svg' },
  5: { icono: 'bi-music-note-beamed', imagen: 'img/categorias/musica.svg' },
};

/** Una categoría nueva, creada por un administrador, usa la ilustración genérica. */
const POR_DEFECTO: VisualCategoria = { icono: 'bi-chat-square-text', imagen: 'img/categorias/general.svg' };

export function visualDe(categoriaId: number): VisualCategoria {
  return VISUALES[categoriaId] ?? POR_DEFECTO;
}
