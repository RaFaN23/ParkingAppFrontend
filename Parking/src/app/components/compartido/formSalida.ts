
import { Component, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Modal } from './modal';
import { TicketServicio } from '../../services/ticketServicio';
import { ImporteTicket, PagoTicketRespuesta } from '../../models/api';
import { mensajeError } from '../../util/errores';
import { duracion, euros } from '../../util/formato';

@Component({
  selector: 'app-form-salida',
  standalone: true,
  imports: [FormsModule, Modal],
  template: `
    <app-modal [abierto]="abierto()" titulo="Registrar salida y cobro" (cerrar)="cerrar.emit()">

      @if (pago(); as p) {
        <div class="aviso-ok">
          Pago registrado. Importe cobrado: <strong>{{ dinero(p.importe) }}</strong>
          · estancia de {{ tiempo(p.minutos) }} · plaza {{ p.numeroPlaza }}.
        </div>
        <button type="button" class="boton boton-primario boton-ancho" (click)="cerrar.emit()">Listo</button>
      } @else {
        @if (error()) { <div class="aviso-error">{{ error() }}</div> }

        <form (ngSubmit)="consultar()">
          <div class="campo">
            <label for="sal-matricula">Matrícula</label>
            <input id="sal-matricula" name="matricula" [(ngModel)]="matricula"
                   placeholder="1234ABC" maxlength="7" autocomplete="off" />
          </div>
          <button type="submit" class="boton boton-secundario boton-ancho" [disabled]="cargando()">
            {{ cargando() ? 'Consultando...' : 'Consultar importe' }}
          </button>
        </form>

        @if (importe(); as i) {
          <div class="resumen">
            <div><span>Matrícula</span><strong>{{ i.matricula }}</strong></div>
            <div><span>Estancia</span><strong>{{ tiempo(i.minutos) }}</strong></div>
            <div class="total"><span>Importe a cobrar</span><strong>{{ dinero(i.importe) }}</strong></div>
          </div>
          <button type="button" class="boton boton-primario boton-ancho" [disabled]="cobrando()" (click)="cobrar()">
            {{ cobrando() ? 'Cobrando...' : 'Cobrar y dar salida' }}
          </button>
        }
      }
    </app-modal>
  `,
  styles: [`
    .resumen { margin: 18px 0; background: #f4f7f6; border-radius: 12px; padding: 14px 18px; }
    .resumen div { display: flex; justify-content: space-between; padding: 6px 0; font-size: 14.5px; }
    .resumen span { color: #66756f; }
    .resumen .total { border-top: 1px solid #dfe6e3; margin-top: 6px; padding-top: 12px; font-size: 17px; }
  `]
})
export class FormSalida {

  private tickets = inject(TicketServicio);

  abierto = input(false);
  matriculaInicial = input('');
  cerrar = output<void>();
  hecho = output<void>();

  matricula = signal('');
  importe = signal<ImporteTicket | null>(null);
  pago = signal<PagoTicketRespuesta | null>(null);
  cargando = signal(false);
  cobrando = signal(false);
  error = signal('');

  constructor() {
    effect(() => {
      if (this.abierto()) {
        const inicial = this.matriculaInicial();
        untracked(() => {
          this.matricula.set(inicial);
          this.importe.set(null);
          this.pago.set(null);
          this.error.set('');
          if (inicial) {
            this.consultar();
          }
        });
      }
    });
  }

  dinero(valor: number): string {
    return euros(valor);
  }

  tiempo(minutos: number): string {
    return duracion(minutos);
  }

  consultar(): void {
    if (!this.matricula().trim()) {
      this.error.set('Escribe la matrícula.');
      return;
    }
    this.cargando.set(true);
    this.error.set('');
    this.importe.set(null);

    this.tickets.importeActual(this.matricula()).subscribe({
      next: respuesta => {
        this.cargando.set(false);
        this.importe.set(respuesta);
      },
      error: fallo => {
        this.cargando.set(false);
        this.error.set(fallo.status === 404
          ? 'No hay ningún ticket activo con esa matrícula.'
          : mensajeError(fallo, 'No se ha podido consultar el importe.'));
      }
    });
  }

  cobrar(): void {
    this.cobrando.set(true);
    this.error.set('');

    this.tickets.pagar(this.matricula()).subscribe({
      next: respuesta => {
        this.cobrando.set(false);
        this.pago.set(respuesta);
        this.hecho.emit();
      },
      error: fallo => {
        this.cobrando.set(false);
        this.error.set(mensajeError(fallo, 'No se ha podido registrar el pago.'));
      }
    });
  }
}
