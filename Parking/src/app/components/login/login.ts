import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';

import { AuthServicio } from '../../services/authServicio';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private auth = inject(AuthServicio);
  private router = inject(Router);

  email = '';
  password = '';

  cargando = signal(false);
  error = signal('');

  entrar(): void {
    if (!this.email || !this.password) {
      this.error.set('Escribe tu email y tu contraseña.');
      return;
    }

    this.cargando.set(true);
    this.error.set('');

    this.auth
      .login({
        email: this.email,
        password: this.password,
      })
      .subscribe({
        next: () => {
          this.cargando.set(false);
          if (this.auth.usuario()?.rol !== 'ADMIN') {
            this.auth.logout();
            this.error.set('Esta aplicación está reservada al personal administrador.');
            return;
          }
          this.router.navigate(['/']);
        },

        error: (fallo: HttpErrorResponse) => {
          this.cargando.set(false);

          if (fallo.status === 0) {
            this.error.set('No se puede conectar con el servidor.');
          } else {
            this.error.set(fallo.error?.mensaje ?? 'No se ha podido iniciar sesión.');
          }
        },
      });
  }
}
