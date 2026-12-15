import { HttpErrorResponse } from '@angular/common/http';
import { visualDe } from '../data/categorias-visuales';
import { mensajeDeError } from './errores';

describe('mensajeDeError', () => {
  it('explica cuando no hay conexión con el servidor', () => {
    expect(mensajeDeError(new HttpErrorResponse({ status: 0 }))).toContain('No se pudo conectar');
  });

  it('usa el mensaje y los detalles que envía el microservicio', () => {
    expect(mensajeDeError(new HttpErrorResponse({ status: 409, error: { mensaje: 'Ya existe' } }))).toBe('Ya existe');
    expect(mensajeDeError(new HttpErrorResponse({ status: 400, error: { mensaje: 'Datos', detalles: ['a', 'b'] } })))
      .toBe('Datos: a; b');
    expect(mensajeDeError(new HttpErrorResponse({ status: 400, error: { detalles: ['a'] } }))).toBe('Datos no válidos: a');
  });

  it('tiene un texto por defecto', () => {
    expect(mensajeDeError(new HttpErrorResponse({ status: 500 }))).toBe('Error 500');
    expect(mensajeDeError(new Error('x'))).toBe('Ocurrió un error inesperado');
  });
});

describe('visualDe', () => {
  it('entrega la ilustración de cada categoría o una genérica', () => {
    expect(visualDe(1).imagen).toContain('tecnologia');
    expect(visualDe(99).imagen).toContain('general');
  });
});
