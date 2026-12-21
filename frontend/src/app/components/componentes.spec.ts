import { TestBed } from '@angular/core/testing';
import { FormControl, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ADMIN, CAMILA, iniciarSesion, proveedores, tema } from '../../testing/apoyo';
import { App } from '../app';
import { NoEncontrado } from '../pages/no-encontrado';
import { AuthService } from '../services/auth.service';
import { BarraNavegacion } from './barra-navegacion';
import { ErrorCampo } from './error-campo';
import { PiePagina } from './pie-pagina';
import { RequisitosPassword } from './requisitos-password';
import { TarjetaTema } from './tarjeta-tema';

function texto(fixture: { nativeElement: HTMLElement }): string {
  return fixture.nativeElement.textContent ?? '';
}

describe('Componentes compartidos', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: proveedores() }));
  afterEach(() => iniciarSesion(null));

  describe('ErrorCampo', () => {
    function mostrar(control: FormControl, patron?: string): string {
      const f = TestBed.createComponent(ErrorCampo);
      f.componentRef.setInput('control', control);
      if (patron) f.componentRef.setInput('patron', patron);
      f.detectChanges();
      return texto(f);
    }

    it('no muestra nada si el campo es válido o no se ha tocado', () => {
      expect(mostrar(new FormControl('ok', Validators.required))).toBe('');
      expect(mostrar(new FormControl('', Validators.required))).toBe('');
    });

    it('muestra el mensaje del primer error', () => {
      const c = new FormControl('', Validators.required);
      c.markAsTouched();
      expect(mostrar(c)).toContain('obligatorio');
    });

    it('usa el mensaje del patrón o uno genérico', () => {
      const c = new FormControl('x', Validators.pattern(/^\d+$/));
      c.markAsDirty();
      expect(mostrar(c, 'Solo números')).toContain('Solo números');
      const otro = new FormControl('x', () => ({ desconocido: true }));
      otro.markAsTouched();
      expect(mostrar(otro)).toContain('El valor no es válido');
    });
  });

  it('RequisitosPassword marca las reglas que se cumplen', () => {
    const cumplidas = (valor: string) => {
      const f = TestBed.createComponent(RequisitosPassword);
      f.componentRef.setInput('control', new FormControl(valor));
      f.detectChanges();
      return f.nativeElement.querySelectorAll('li.cumple').length;
    };
    expect(cumplidas('Foro2026!')).toBe(6);
    expect(cumplidas('')).toBe(0);
    expect(cumplidas('abc def')).toBe(1);
  });

  it('TarjetaTema muestra el tema y si está baneado', () => {
    const f = TestBed.createComponent(TarjetaTema);
    f.componentRef.setInput('tema', tema({ estado: 'BANEADO', totalComentarios: 4 }));
    f.detectChanges();
    expect(texto(f)).toContain('Spring Boot o Quarkus');
    expect(texto(f)).toContain('Baneado');
    expect(texto(f)).toContain('4');
  });

  it('BarraNavegacion muestra las opciones de un visitante', () => {
    iniciarSesion(null);
    const f = TestBed.createComponent(BarraNavegacion);
    f.detectChanges();
    expect(texto(f)).toContain('Iniciar sesión');
    expect(texto(f)).not.toContain('Moderación');
    f.nativeElement.querySelector('.navbar-toggler').click();
    f.detectChanges();
    expect(f.nativeElement.querySelector('#menu-principal').classList).toContain('show');
    f.componentInstance.cerrar();
    f.detectChanges();
    expect(f.nativeElement.querySelector('#menu-principal').classList).not.toContain('show');
  });

  it('BarraNavegacion muestra las opciones de administración y cierra sesión', () => {
    iniciarSesion(ADMIN);
    const router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.resolveTo(true);
    const f = TestBed.createComponent(BarraNavegacion);
    f.detectChanges();
    expect(texto(f)).toContain('Moderación');
    expect(texto(f)).toContain('Usuarios');
    f.componentInstance.salir();
    expect(TestBed.inject(AuthService).actual()).toBeNull();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/login');
  });

  it('BarraNavegacion de un usuario común no muestra administración', () => {
    iniciarSesion(CAMILA);
    const f = TestBed.createComponent(BarraNavegacion);
    f.detectChanges();
    expect(texto(f)).toContain('Publicar');
    expect(texto(f)).not.toContain('Moderación');
  });

  it('PiePagina invita a registrarse solo sin sesión', () => {
    const visitante = TestBed.createComponent(PiePagina);
    visitante.detectChanges();
    expect(texto(visitante)).toContain('Únete');

    TestBed.resetTestingModule();
    iniciarSesion(CAMILA);
    TestBed.configureTestingModule({ providers: proveedores() });
    const conSesion = TestBed.createComponent(PiePagina);
    conSesion.detectChanges();
    expect(texto(conSesion)).toContain('Mi perfil');
    expect(texto(conSesion)).not.toContain('Únete');
  });

  it('PiePagina, NoEncontrado y App se dibujan', () => {
    const pie = TestBed.createComponent(PiePagina);
    pie.detectChanges();
    expect(texto(pie)).toContain('Ágora');
    const nf = TestBed.createComponent(NoEncontrado);
    nf.detectChanges();
    expect(texto(nf)).toContain('404');
    const app = TestBed.createComponent(App);
    app.detectChanges();
    expect(app.nativeElement.querySelector('app-barra-navegacion')).not.toBeNull();
  });
});
