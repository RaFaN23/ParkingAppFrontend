
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { AuthServicio } from '../../services/authServicio';
import { PlazaServicio } from '../../services/plazaServicio';
import { mensajeError } from '../../util/errores';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login implements OnInit {

  private auth = inject(AuthServicio);
  private plazas = inject(PlazaServicio);
  private router = inject(Router);
  private ruta = inject(ActivatedRoute);

  email = '';
  password = '';
  recordarme = true;

  cargando = signal(false);
  error = signal('');
  aviso = signal('');
  plazasLibres = signal<number | null>(null);

  // Decoración del panel izquierdo: una cuadrícula fija de plazas
  muestra = [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0];

  ngOnInit(): void {
    const params = this.ruta.snapshot.queryParamMap;

    if (params.get('motivo') === 'sin-permiso') {
      this.error.set('Esta cuenta tiene un rol que la aplicación no reconoce.');
    } else if (params.get('registrado') === '1') {
      this.aviso.set('Cuenta creada. Ya puedes iniciar sesión.');
    }

    // Dato real y público: plazas libres ahora mismo
    this.plazas.disponibilidad().subscribe({
      next: grupos => this.plazasLibres.set(grupos.reduce((suma, g) => suma + g.plazasLibres, 0)),
      error: () => this.plazasLibres.set(null)
    });
  }

  entrar(): void {

    if (!this.email || !this.password) {
      this.error.set('Escribe tu correo y tu contraseña.');
      return;
    }

    this.cargando.set(true);
    this.error.set('');
    this.aviso.set('');

    this.auth.login({ email: this.email.trim(), password: this.password }, this.recordarme).subscribe({

      next: () => {
        this.cargando.set(false);

        // Cada rol entra en su propia pantalla de inicio (administración, cabina o zona de abonado)
        const inicio = this.auth.rutaInicio();
        if (!inicio) {
          this.auth.limpiarSesion();
          this.error.set('Esta cuenta tiene un rol que la aplicación no reconoce.');
          return;
        }

        this.router.navigate([inicio]);
      },

      error: (fallo: HttpErrorResponse) => {
        this.cargando.set(false);
        this.error.set(mensajeError(fallo, 'No se ha podido iniciar sesión.'));
      }

    });
  }
}
