import { FormControl, FormGroup } from '@angular/forms';
import { MENSAJES, PATRON_EMAIL, PATRON_NOMBRE, PATRON_USERNAME, coinciden, passwordSegura, sinSoloEspacios } from './validadores';

describe('validadores', () => {
  const validar = (valor: string) => passwordSegura()(new FormControl(valor));

  it('acepta una contraseña que cumple todas las reglas', () => {
    expect(validar('Foro2026!')).toBeNull();
    expect(validar('')).toBeNull();
  });

  it('indica cada regla de la contraseña que no se cumple', () => {
    expect(validar('abc')).toEqual({ sinMayuscula: true, sinNumero: true, sinEspecial: true });
    expect(validar('FORO2026!')).toEqual({ sinMinuscula: true });
    expect(validar('Foro 2026!')).toEqual({ conEspacios: true });
  });

  it('compara la contraseña con su confirmación', () => {
    const grupo = (a: string, b: string) =>
      coinciden('clave', 'confirmar')(new FormGroup({ clave: new FormControl(a), confirmar: new FormControl(b) }));
    expect(grupo('Foro2026!', 'Otra2026!')).toEqual({ noCoinciden: true });
    expect(grupo('Foro2026!', 'Foro2026!')).toBeNull();
    expect(grupo('Foro2026!', '')).toBeNull();
  });

  it('rechaza textos formados solo por espacios', () => {
    expect(sinSoloEspacios()(new FormControl('   '))).toEqual({ soloEspacios: true });
    expect(sinSoloEspacios()(new FormControl('hola'))).toBeNull();
    expect(sinSoloEspacios()(new FormControl(''))).toBeNull();
    expect(sinSoloEspacios()(new FormControl(5))).toBeNull();
  });

  it('valida nombre, usuario y correo', () => {
    expect(PATRON_NOMBRE.test("María O'Brien-Soto")).toBeTrue();
    expect(PATRON_NOMBRE.test('Juan123')).toBeFalse();
    expect(PATRON_USERNAME.test('camila.rojas')).toBeTrue();
    expect(PATRON_USERNAME.test('a b')).toBeFalse();
    expect(PATRON_EMAIL.test('nombre@dominio.cl')).toBeTrue();
    expect(PATRON_EMAIL.test('nombre@dominio')).toBeFalse();
  });

  it('tiene un mensaje en español para cada error', () => {
    const datos = { requiredLength: 8, min: 1 };
    for (const clave of Object.keys(MENSAJES)) {
      expect(MENSAJES[clave](datos)).toBeTruthy();
    }
    expect(MENSAJES['minlength'](datos)).toContain('8');
  });
});
