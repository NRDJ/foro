import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { ADMIN, CAMILA, iniciarSesion, proveedores } from '../../testing/apoyo';
import { conSesion, soloAdmin, soloInvitado } from './guards';

describe('guards', () => {
  const ruta = {} as ActivatedRouteSnapshot;
  const estado = { url: '/perfil' } as RouterStateSnapshot;

  function ejecutar(guard: typeof conSesion, usuario: typeof ADMIN | null): boolean | UrlTree {
    iniciarSesion(usuario);
    TestBed.configureTestingModule({ providers: proveedores() });
    return TestBed.runInInjectionContext(() => guard(ruta, estado)) as boolean | UrlTree;
  }

  function url(resultado: boolean | UrlTree): string {
    return TestBed.inject(Router).serializeUrl(resultado as UrlTree);
  }

  afterEach(() => iniciarSesion(null));

  it('conSesion deja pasar con sesión y si no, envía al login', () => {
    expect(ejecutar(conSesion, CAMILA)).toBeTrue();
    TestBed.resetTestingModule();
    expect(url(ejecutar(conSesion, null))).toBe('/login?volver=%2Fperfil');
  });

  it('soloAdmin exige el rol ADMIN', () => {
    expect(ejecutar(soloAdmin, ADMIN)).toBeTrue();
    TestBed.resetTestingModule();
    expect(url(ejecutar(soloAdmin, CAMILA))).toBe('/');
    TestBed.resetTestingModule();
    expect(url(ejecutar(soloAdmin, null))).toBe('/login?volver=%2Fperfil');
  });

  it('soloInvitado aparta a quien ya inició sesión', () => {
    expect(ejecutar(soloInvitado, null)).toBeTrue();
    TestBed.resetTestingModule();
    expect(url(ejecutar(soloInvitado, CAMILA))).toBe('/');
  });
});
