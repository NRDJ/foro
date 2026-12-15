/** Modelos del foro: misma forma que las respuestas JSON de los microservicios. */

export type Rol = 'ADMIN' | 'USUARIO';
export type EstadoContenido = 'VISIBLE' | 'BANEADO';
export type TipoContenido = 'TEMA' | 'COMENTARIO';

/** ms-usuarios: UsuarioResponse (nunca incluye la contraseña). */
export interface Usuario {
  id: number;
  username: string;
  email: string;
  nombre: string;
  rol: Rol;
  fechaCreacion: string;
  fechaActualizacion: string;
}

export interface LoginResponse {
  token: string;
  tipo: string;
  expiraEnSegundos: number;
  usuario: Usuario;
}

/** Sesión guardada en el navegador: el token JWT y su vencimiento. */
export interface Sesion {
  token: string;
  expira: number;
  usuario: Usuario;
}

export interface RecuperacionResponse {
  mensaje: string;
  codigoSimulado?: string;
}

/** ms-foros: CategoriaResponse. */
export interface Categoria {
  id: number;
  nombre: string;
  descripcion: string;
  totalTemas: number;
}

/** Datos visuales de una categoría; no vienen del backend. */
export interface VisualCategoria {
  icono: string;
  imagen: string;
}

export interface Tema {
  id: number;
  titulo: string;
  contenido: string;
  categoriaId: number;
  categoriaNombre: string;
  autorId: number;
  autorUsername: string;
  estado: EstadoContenido;
  totalComentarios: number;
  fechaCreacion: string;
  fechaActualizacion: string;
}

export interface Comentario {
  id: number;
  contenido: string;
  temaId: number;
  autorId: number;
  autorUsername: string;
  estado: EstadoContenido;
  fechaCreacion: string;
  fechaActualizacion: string;
}

export interface TemaDetalle {
  tema: Tema;
  comentarios: Comentario[];
}

export interface Pagina<T> {
  contenido: T[];
  pagina: number;
  tamano: number;
  totalElementos: number;
  totalPaginas: number;
}

/** ms-moderacion: BaneoResponse. */
export interface Baneo {
  id: number;
  tipo: TipoContenido;
  contenidoId: number;
  motivo: string;
  moderadorId: number;
  moderadorUsername: string;
  fechaCreacion: string;
  fechaActualizacion: string;
}

/** Baneo con el texto del contenido, para la tabla de moderación. */
export interface BaneoDetallado extends Baneo {
  descripcion: string;
  temaId?: number;
}

export interface DatosTema {
  titulo: string;
  contenido: string;
  categoriaId: number;
}

export interface FiltroTemas {
  texto?: string;
  categoriaId?: number | null;
  autorId?: number | null;
}
