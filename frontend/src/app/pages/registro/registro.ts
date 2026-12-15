import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { ErrorCampo } from '../../components/error-campo';
import { RequisitosPassword } from '../../components/requisitos-password';
import { AuthService } from '../../services/auth.service';
import { mensajeDeError } from '../../services/errores';
import {
  PASSWORD_MAX, PASSWORD_MIN, PATRON_EMAIL, PATRON_NOMBRE, PATRON_USERNAME, coinciden, passwordSegura, sinSoloEspacios,
} from '../../validators/validadores';

@Component({
  selector: 'app-registro',
  imports: [ReactiveFormsModule, RouterLink, ErrorCampo, RequisitosPassword],
  templateUrl: './registro.html',
})
export class Registro {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly error = signal('');
  protected readonly enviando = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100), Validators.pattern(PATRON_NOMBRE), sinSoloEspacios()]],
      username: ['', [Validators.required, Validators.pattern(PATRON_USERNAME)]],
      email: ['', [Validators.required, Validators.maxLength(120), Validators.pattern(PATRON_EMAIL)]],
      password: ['', [Validators.required, Validators.minLength(PASSWORD_MIN), Validators.maxLength(PASSWORD_MAX), passwordSegura()]],
      confirmar: ['', Validators.required],
      terminos: [false, Validators.requiredTrue],
    },
    { validators: coinciden('password', 'confirmar') },
  );

  registrar(): void {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { nombre, username, email, password } = this.form.getRawValue();
    this.enviando.set(true);
    // ms-usuarios crea la cuenta (rol USUARIO) y luego se inicia sesión con ella.
    this.auth.registrar({ nombre: nombre.trim(), username: username.trim(), email: email.trim(), password })
      .pipe(switchMap((u) => this.auth.login(u.username, password)))
      .subscribe({
        next: () => this.router.navigate(['/'], { queryParams: { bienvenida: 1 } }),
        error: (e) => {
          this.error.set(mensajeDeError(e));
          this.enviando.set(false);
        },
      });
  }
}
