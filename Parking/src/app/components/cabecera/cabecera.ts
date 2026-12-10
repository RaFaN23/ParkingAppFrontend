import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import { AuthServicio } from '../../services/authServicio';
import { Icono } from '../compartido/icono';

@Component({
  selector: 'app-cabecera',
  standalone: true,
  imports: [Icono],
  templateUrl: './cabecera.html',
  styleUrl: './cabecera.css'
})
export class Cabecera {

  auth = inject(AuthServicio);
  private router = inject(Router);

  titulo = signal('');

  constructor() {
    this.leerTitulo();
    this.router.events
      .pipe(filter(evento => evento instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => this.leerTitulo());
  }

  // El título sale de data: { titulo } de la ruta activa
  private leerTitulo(): void {
    let ruta = this.router.routerState.snapshot.root;
    while (ruta.firstChild) {
      ruta = ruta.firstChild;
    }
    this.titulo.set(ruta.data['titulo'] ?? '');
  }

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
