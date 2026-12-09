import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthServicio } from '../../services/authServicio';

@Component({
  selector: 'app-registro',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './registro.html',
  styleUrl: './registro.css',
})
export class Registro {
  private auth = inject(AuthServicio);
  private router = inject(Router);

  nombre = '';
  email = '';
  matricula = '';
  password = '';
  confirmarPassword = '';

  cargando = signal(false);
  error = signal('');

  registrar(): void {
    this.error.set('');

    if (
      !this.nombre.trim() ||
      !this.email.trim() ||
      !this.matricula.trim() ||
      !this.password ||
      !this.confirmarPassword
    ) {
      this.error.set('Completa todos los campos.');
      return;
    }

    if (this.password.length < 8) {
      this.error.set('La contraseña debe tener al menos 8 caracteres.');
      return;
    }

    if (this.password !== this.confirmarPassword) {
      this.error.set('Las contraseñas no coinciden.');
      return;
    }

    const matriculaCorrecta = /^[0-9]{4}[BCDFGHJKLMNPRSTVWXYZ]{3}$/;

    if (!matriculaCorrecta.test(this.matricula.toUpperCase())) {
      this.error.set('La matrícula no tiene un formato válido.');
      return;
    }

    this.cargando.set(true);

    this.auth
      .registrar({
        nombre: this.nombre.trim(),
        email: this.email.trim(),
        matricula: this.matricula.trim().toUpperCase(),
        password: this.password,
      })
      .subscribe({
        next: () => {
          this.cargando.set(false);
          this.router.navigate(['/login']);
        },
        error: (fallo: HttpErrorResponse) => {
          this.cargando.set(false);

          if (fallo.status === 0) {
            this.error.set('No se puede conectar con el servidor.');
          } else if (fallo.status === 409) {
            this.error.set(
              fallo.error?.detail ??
                fallo.error?.message ??
                'El email o la matrícula ya están registrados.',
            );
          } else {
            this.error.set(
              fallo.error?.detail ?? fallo.error?.message ?? 'No se ha podido crear la cuenta.',
            );
          }
        },
      });
  }

  irAlLogin(): void {
    this.router.navigate(['/login']);
  }
}
