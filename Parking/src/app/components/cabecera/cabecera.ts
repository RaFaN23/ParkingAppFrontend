import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthServicio } from '../../services/authServicio';

@Component({
  selector: 'app-cabecera',
  standalone: true,
  templateUrl: './cabecera.html',
  styleUrl: './cabecera.css',
})
export class Cabecera {
  auth = inject(AuthServicio);
  private router = inject(Router);

  get tituloPagina(): string {
    const ruta = this.router.url.split('?')[0];
    const titulos: Record<string, string> = {
      '/': 'Panel principal',
      '/mapa': 'Mapa de plazas',
      '/tickets': 'Tickets',
      '/entradas': 'Entradas',
      '/salidas': 'Salidas',
      '/tarifas': 'Tarifas',
      '/promociones': 'Promociones',
      '/abonados': 'Abonados',
      '/informes': 'Informes'
    };
    return titulos[ruta] ?? 'ParkControl';
  }

  fechaActual = new Date();

  etiquetaRol(rol: string): string {
    const etiquetas: Record<string, string> = {
      ADMIN: 'Administrador',
      OPERADOR: 'Operador',
      ABONADO: 'Abonado',
    };

    return etiquetas[rol] ?? rol;
  }

  cerrarSesion(): void {
    this.auth.logout();
  }
}
