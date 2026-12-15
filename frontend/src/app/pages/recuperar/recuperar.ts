import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ErrorCampo } from '../../components/error-campo';
import { RequisitosPassword } from '../../components/requisitos-password';
import { AuthService } from '../../services/auth.service';
import { mensajeDeError } from '../../services/errores';
import { PASSWORD_MAX, PASSWORD_MIN, PATRON_EMAIL, coinciden, passwordSegura } from '../../validators/validadores';

/**
 * Recuperación en dos pasos contra ms-usuarios: pedir el código y restablecer la contraseña.
 * Sin servidor de correo, ms-usuarios devuelve el código para mostrarlo como "correo simulado".
 */
@Component({
  selector: 'app-recuperar',
  imports: [ReactiveFormsModule, RouterLink, ErrorCampo, RequisitosPassword],
  templateUrl: './recuperar.html',
})
export class Recuperar {
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly paso = signal<1 | 2 | 3>(1);
  protected readonly error = signal('');
  protected readonly enviando = signal(false);
  protected readonly mensaje = signal('');
  protected readonly codigoSimulado = signal('');

  protected readonly formCorreo = this.fb.group({
    email: ['', [Validators.required, Validators.maxLength(120), Validators.pattern(PATRON_EMAIL)]],
  });

  protected readonly formClave = this.fb.group(
    {
      codigo: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
      password: ['', [Validators.required, Validators.minLength(PASSWORD_MIN), Validators.maxLength(PASSWORD_MAX), passwordSegura()]],
      confirmar: ['', Validators.required],
    },
    { validators: coinciden('password', 'confirmar') },
  );

  enviarCodigo(): void {
    this.error.set('');
    if (this.formCorreo.invalid) {
      this.formCorreo.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.auth.solicitarRecuperacion(this.formCorreo.getRawValue().email).subscribe({
      next: (r) => {
        this.mensaje.set(r.mensaje);
        this.codigoSimulado.set(r.codigoSimulado ?? '');
        this.enviando.set(false);
        this.paso.set(2);
      },
      error: (e) => this.fallo(e),
    });
  }

  cambiarClave(): void {
    this.error.set('');
    if (this.formClave.invalid) {
      this.formClave.markAllAsTouched();
      return;
    }
    const { codigo, password } = this.formClave.getRawValue();
    this.enviando.set(true);
    this.auth.restablecer(this.formCorreo.getRawValue().email, codigo, password).subscribe({
      next: () => {
        this.enviando.set(false);
        this.paso.set(3);
      },
      error: (e) => this.fallo(e),
    });
  }

  private fallo(e: unknown): void {
    this.error.set(mensajeDeError(e));
    this.enviando.set(false);
  }
}
