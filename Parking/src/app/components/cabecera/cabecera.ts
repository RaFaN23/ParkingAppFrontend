import { Component, inject } from '@angular/core';

import { AuthServicio } from '../../services/authServicio';

@Component({
  selector: 'app-cabecera',
  standalone: true,
  templateUrl: './cabecera.html',
  styleUrl: './cabecera.css'
})
export class Cabecera {

  auth = inject(AuthServicio);

  fechaActual = new Date();

  etiquetaRol(rol: string): string {
    const etiquetas: Record<string, string> = {
      ADMIN: 'Administración',
      OPERADOR: 'Operador',
      ABONADO: 'Abonado'
    };
    return etiquetas[rol] ?? rol;
  }

  cerrarSesion(): void {
    this.auth.logout();
  }
}
