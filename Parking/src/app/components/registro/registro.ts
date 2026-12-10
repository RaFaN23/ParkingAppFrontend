
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthServicio } from '../../services/authServicio';
import { mensajeError } from '../../util/errores';

@Component({
  selector: 'app-registro',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './registro.html',
  // Comparte el diseño de pantalla partida con el login
  styleUrl: '../login/login.css'
})
export class Registro {

  private auth = inject(AuthServicio);
  private router = inject(Router);

  nombre = '';
  email = '';
  password = '';
  repetir = '';

  cargando = signal(false);
  error = signal('');

  muestra = [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0];

  crear(): void {

    if (!this.nombre.trim() || !this.email.trim() || !this.password) {
      this.error.set('Rellena todos los campos.');
      return;
    }
    if (this.password.length < 8) {
      this.error.set('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (this.password !== this.repetir) {
      this.error.set('Las contraseñas no coinciden.');
      return;
    }

    this.cargando.set(true);
    this.error.set('');

    this.auth.registrar({
      nombre: this.nombre.trim(),
      email: this.email.trim(),
      password: this.password
    }).subscribe({
      next: () => {
        this.cargando.set(false);
        this.router.navigate(['/login'], { queryParams: { registrado: 1 } });
      },
      error: fallo => {
        this.cargando.set(false);
        this.error.set(mensajeError(fallo, 'No se ha podido crear la cuenta.'));
      }
    });
  }
}
