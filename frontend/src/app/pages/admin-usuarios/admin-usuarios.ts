import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { ErrorCampo } from '../../components/error-campo';
import { RequisitosPassword } from '../../components/requisitos-password';
import { Rol, Usuario } from '../../models/modelos';
import { mensajeDeError } from '../../services/errores';
import { ForoFacade } from '../../services/foro.facade';
import {
  PASSWORD_MAX, PASSWORD_MIN, PATRON_EMAIL, PATRON_NOMBRE, PATRON_USERNAME, passwordSegura, sinSoloEspacios,
} from '../../validators/validadores';

/** Gestión de usuarios para el rol ADMIN, contra los endpoints de administración de ms-usuarios. */
@Component({
  selector: 'app-admin-usuarios',
  imports: [ReactiveFormsModule, DatePipe, ErrorCampo, RequisitosPassword],
  templateUrl: './admin-usuarios.html',
})
export class AdminUsuarios implements OnInit {
  protected readonly foro = inject(ForoFacade);

  protected readonly lista = signal<Usuario[]>([]);
  protected readonly creando = signal(false);
  protected readonly enviando = signal(false);
  protected readonly aviso = signal<{ tipo: 'success' | 'danger'; texto: string } | null>(null);
  private texto = '';
  private rol: Rol | '' = '';
  private peticion?: Subscription;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100), Validators.pattern(PATRON_NOMBRE), sinSoloEspacios()]],
    username: ['', [Validators.required, Validators.pattern(PATRON_USERNAME)]],
    email: ['', [Validators.required, Validators.maxLength(120), Validators.pattern(PATRON_EMAIL)]],
    password: ['', [Validators.required, Validators.minLength(PASSWORD_MIN), Validators.maxLength(PASSWORD_MAX), passwordSegura()]],
    rol: ['USUARIO' as Rol, Validators.required],
  });

  ngOnInit(): void {
    this.cargar();
  }

  filtrar(texto: string, rol: string): void {
    this.texto = texto;
    this.rol = rol as Rol | '';
    this.cargar();
  }

  cargar(): void {
    this.peticion?.unsubscribe();
    this.peticion = this.foro.listarUsuarios(this.texto, this.rol).subscribe({
      next: (usuarios) => this.lista.set(usuarios),
      error: (e) => this.mostrar(false, mensajeDeError(e)),
    });
  }

  /** El administrador no cambia su propio rol ni se elimina desde la tabla: su cuenta se gestiona en Mi perfil. */
  protected esMiCuenta(u: Usuario): boolean {
    return u.id === this.foro.usuario()?.id;
  }

  crear(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const datos = this.form.getRawValue();
    this.enviando.set(true);
    this.foro.crearUsuario(datos).subscribe({
      next: (u) => {
        this.mostrar(true, `Usuario ${u.username} creado con rol ${u.rol}.`);
        this.enviando.set(false);
        this.form.reset();
        this.creando.set(false);
        this.cargar();
      },
      error: (e) => {
        this.enviando.set(false);
        this.mostrar(false, mensajeDeError(e));
      },
    });
  }

  cambiarRol(u: Usuario, rol: string, selector: HTMLSelectElement): void {
    this.foro.cambiarRol(u, rol as Rol).subscribe({
      next: () => {
        this.mostrar(true, `${u.username} ahora es ${rol}.`);
        this.cargar();
      },
      error: (e) => {
        this.mostrar(false, mensajeDeError(e));
        selector.value = u.rol;
      },
    });
  }

  eliminar(u: Usuario): void {
    if (!confirm(`¿Eliminar la cuenta de ${u.username}?`)) return;
    this.foro.eliminarUsuario(u.id).subscribe({
      next: () => {
        this.mostrar(true, `Cuenta de ${u.username} eliminada.`);
        this.cargar();
      },
      error: (e) => this.mostrar(false, mensajeDeError(e)),
    });
  }

  private mostrar(ok: boolean, texto: string): void {
    this.aviso.set({ tipo: ok ? 'success' : 'danger', texto });
  }
}
