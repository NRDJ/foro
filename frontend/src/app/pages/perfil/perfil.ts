import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ErrorCampo } from '../../components/error-campo';
import { RequisitosPassword } from '../../components/requisitos-password';
import { TarjetaTema } from '../../components/tarjeta-tema';
import { Tema } from '../../models/modelos';
import { mensajeDeError } from '../../services/errores';
import { ForoFacade } from '../../services/foro.facade';
import {
  PASSWORD_MAX, PASSWORD_MIN, PATRON_EMAIL, PATRON_NOMBRE, coinciden, passwordSegura, sinSoloEspacios,
} from '../../validators/validadores';

type Aviso = { tipo: 'success' | 'danger'; texto: string } | null;

@Component({
  selector: 'app-perfil',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, ErrorCampo, RequisitosPassword, TarjetaTema],
  templateUrl: './perfil.html',
})
export class Perfil implements OnInit {
  private readonly foro = inject(ForoFacade);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly usuario = this.foro.usuario;
  protected readonly misTemas = signal<Tema[]>([]);
  protected readonly enviando = signal(false);
  protected readonly avisoDatos = signal<Aviso>(null);
  protected readonly avisoClave = signal<Aviso>(null);

  protected readonly formDatos = this.fb.group({
    nombre: [this.usuario()?.nombre ?? '', [Validators.required, Validators.minLength(3), Validators.maxLength(100), Validators.pattern(PATRON_NOMBRE), sinSoloEspacios()]],
    email: [this.usuario()?.email ?? '', [Validators.required, Validators.maxLength(120), Validators.pattern(PATRON_EMAIL)]],
  });

  protected readonly formClave = this.fb.group(
    {
      actual: ['', Validators.required],
      password: ['', [Validators.required, Validators.minLength(PASSWORD_MIN), Validators.maxLength(PASSWORD_MAX), passwordSegura()]],
      confirmar: ['', Validators.required],
    },
    { validators: coinciden('password', 'confirmar') },
  );

  ngOnInit(): void {
    const yo = this.usuario();
    if (yo) {
      this.foro.buscarTemas({ autorId: yo.id }, 0, 50).subscribe({
        next: (p) => this.misTemas.set(p.contenido),
        error: (e) => this.avisoDatos.set({ tipo: 'danger', texto: mensajeDeError(e) }),
      });
    }
  }

  guardarDatos(): void {
    this.avisoDatos.set(null);
    if (this.formDatos.invalid) {
      this.formDatos.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.foro.actualizarPerfil(this.formDatos.getRawValue()).pipe(finalize(() => this.enviando.set(false))).subscribe({
      next: () => {
        this.avisoDatos.set({ tipo: 'success', texto: 'Tus datos se actualizaron.' });
        this.formDatos.markAsPristine();
      },
      error: (e) => this.avisoDatos.set({ tipo: 'danger', texto: mensajeDeError(e) }),
    });
  }

  cambiarClave(): void {
    this.avisoClave.set(null);
    if (this.formClave.invalid) {
      this.formClave.markAllAsTouched();
      return;
    }
    const { actual, password } = this.formClave.getRawValue();
    this.enviando.set(true);
    this.foro.cambiarClave(actual, password).pipe(finalize(() => this.enviando.set(false))).subscribe({
      next: () => {
        this.avisoClave.set({ tipo: 'success', texto: 'Tu contraseña se cambió.' });
        this.formClave.reset();
      },
      error: (e) => this.avisoClave.set({ tipo: 'danger', texto: mensajeDeError(e) }),
    });
  }

  eliminarCuenta(): void {
    if (!confirm('¿Eliminar tu cuenta? Tus publicaciones se conservarán con tu nombre de usuario.')) return;
    this.foro.eliminarMiCuenta().subscribe({
      next: () => this.router.navigateByUrl('/'),
      error: (e) => this.avisoDatos.set({ tipo: 'danger', texto: mensajeDeError(e) }),
    });
  }
}
