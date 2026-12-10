
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { BarraLateral } from '../barraLateral/barraLateral';
import { Cabecera } from '../cabecera/cabecera';

// Marco común de todas las pantallas del panel: barra lateral + cabecera + contenido
@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, BarraLateral, Cabecera],
  template: `
    <div class="aplicacion">
      <app-barra-lateral></app-barra-lateral>
      <main class="contenido">
        <app-cabecera></app-cabecera>
        <section class="contenido-principal">
          <router-outlet></router-outlet>
        </section>
      </main>
    </div>
  `,
  styles: [`
    .aplicacion { display: flex; min-height: 100vh; width: 100%; background: var(--fondo); }
    .contenido { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .contenido-principal { flex: 1; }
  `]
})
export class Shell {}
