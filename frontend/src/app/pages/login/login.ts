import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ErrorCampo } from '../../components/error-campo';
import { AuthService } from '../../services/auth.service';
import { mensajeDeError } from '../../services/errores';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, ErrorCampo],
  templateUrl: './login.html',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);

  protected readonly error = signal('');
  protected readonly enviando = signal(false);
  protected readonly verClave = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    usuario: ['', [Validators.required, Validators.maxLength(50)]],
    password: ['', [Validators.required, Validators.maxLength(72)]],
  });

  entrar(): void {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { usuario, password } = this.form.getRawValue();
    this.enviando.set(true);
    this.auth.login(usuario, password).subscribe({
      next: () => {
        const volver = this.ruta.snapshot.queryParamMap.get('volver');
        // Solo rutas internas: evita redirigir a otro sitio.
        void this.router.navigateByUrl(volver?.startsWith('/') && !volver.startsWith('//') ? volver : '/');
      },
      error: (e) => {
        this.error.set(mensajeDeError(e));
        this.enviando.set(false);
      },
    });
  }

  /** Atajo para la demostración: completa el formulario con un usuario de prueba. */
  usar(usuario: string): void {
    this.form.setValue({ usuario, password: 'Foro2026!' });
  }
}
