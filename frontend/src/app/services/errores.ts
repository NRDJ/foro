import { HttpErrorResponse } from '@angular/common/http';

/** Convierte un error HTTP en el mensaje que se muestra al usuario. */
export function mensajeDeError(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return 'Ocurrió un error inesperado';
  }
  if (error.status === 0) {
    return 'No se pudo conectar con el servidor. Revisa que los microservicios estén en ejecución.';
  }
  const cuerpo = error.error as { mensaje?: string; detalles?: string[] } | null;
  if (cuerpo?.detalles?.length) {
    return `${cuerpo.mensaje ?? 'Datos no válidos'}: ${cuerpo.detalles.join('; ')}`;
  }
  return cuerpo?.mensaje ?? `Error ${error.status}`;
}
