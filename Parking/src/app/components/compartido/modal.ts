
import { Component, input, output } from '@angular/core';
import { Icono } from './icono';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [Icono],
  template: `
    @if (abierto()) {
      <div class="fondo" (click)="cerrar.emit()">
        <div class="ventana" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <header>
            <h2>{{ titulo() }}</h2>
            <button type="button" class="cerrar" aria-label="Cerrar" (click)="cerrar.emit()">
              <app-icono nombre="cerrar" [tamano]="18" />
            </button>
          </header>
          <div class="cuerpo">
            <ng-content></ng-content>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .fondo {
      position: fixed;
      inset: 0;
      background: rgba(10, 30, 26, 0.45);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      z-index: 50;
    }
    .ventana {
      width: 100%;
      max-width: 520px;
      max-height: calc(100vh - 40px);
      overflow-y: auto;
      background: #fff;
      border-radius: 18px;
      padding: 26px;
      box-shadow: 0 20px 60px rgba(10, 30, 26, 0.25);
    }
    header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
    h2 { font-size: 20px; font-weight: 700; margin: 0; }
    .cerrar { background: none; border: none; cursor: pointer; color: #66756f; padding: 4px; border-radius: 8px; }
    .cerrar:hover { background: #eef1f0; }
  `]
})
export class Modal {

  abierto = input(false);
  titulo = input('');
  cerrar = output<void>();
}
