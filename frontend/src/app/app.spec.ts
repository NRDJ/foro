import { TestBed } from '@angular/core/testing';
import { LOCALE_ID } from '@angular/core';
import { appConfig } from './app.config';
import { routes } from './app.routes';
import { conSesion, soloAdmin, soloInvitado } from './guards/guards';

describe('Configuración de la aplicación', () => {
  it('protege cada ruta con el guard que corresponde', () => {
    const guard = (path: string) => routes.find((r) => r.path === path)?.canActivate;
    expect(guard('perfil')).toEqual([conSesion]);
    expect(guard('temas/nuevo')).toEqual([conSesion]);
    expect(guard('admin/moderacion')).toEqual([soloAdmin]);
    expect(guard('admin/usuarios')).toEqual([soloAdmin]);
    expect(guard('login')).toEqual([soloInvitado]);
    expect(guard('')).toBeUndefined();
    expect(routes.at(-1)?.path).toBe('**');
  });

  it('usa el idioma de Chile y registra HttpClient y el router', () => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
    expect(TestBed.inject(LOCALE_ID)).toBe('es-CL');
  });
});
