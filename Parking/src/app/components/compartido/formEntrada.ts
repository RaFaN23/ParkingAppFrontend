
import { Component, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Modal } from './modal';
import { TicketServicio } from '../../services/ticketServicio';
import { EntradaTicketRespuesta } from '../../models/api';
import { mensajeError } from '../../util/errores';
import { etiquetaTipoPlaza } from '../../util/formato';

@Component({
  selector: 'app-form-entrada',
  standalone: true,
  imports: [FormsModule, Modal],
  template: `
    <app-modal [abierto]="abierto()" titulo="Registrar entrada" (cerrar)="cerrar.emit()">

      @if (resultado(); as r) {
        <div class="aviso-ok">
          Entrada registrada: ticket <strong>{{ r.id }}</strong>, plaza
          <strong>{{ r.numeroPlaza }}</strong> (planta {{ r.planta }},
          {{ tipoLegible(r.tipoPlaza) }}).
        </div>
        <button type="button" class="boton boton-primario boton-ancho" (click)="cerrar.emit()">Listo</button>
      } @else {
        <form (ngSubmit)="enviar()">
          @if (error()) { <div class="aviso-error">{{ error() }}</div> }

          <div class="campo">
            <label for="ent-matricula">Matrícula</label>
            <input id="ent-matricula" name="matricula" [(ngModel)]="matricula"
                   placeholder="1234ABC" maxlength="7" autocomplete="off" />
            <small>4 números y 3 letras.</small>
          </div>

          <div class="campo">
            <label for="ent-tipo">Tipo de plaza</label>
            <select id="ent-tipo" name="tipo" [(ngModel)]="tipoPlaza">
              <option value="normal">Estándar</option>
              <option value="movilidad reducida">Movilidad reducida</option>
              <option value="cargador electrico">Cargador eléctrico</option>
            </select>
          </div>

          <button type="submit" class="boton boton-primario boton-ancho" [disabled]="enviando()">
            {{ enviando() ? 'Registrando...' : 'Registrar entrada' }}
          </button>
        </form>
      }
    </app-modal>
  `
})
export class FormEntrada {

  private tickets = inject(TicketServicio);

  abierto = input(false);
  cerrar = output<void>();
  hecho = output<void>();

  matricula = signal('');
  tipoPlaza = signal('normal');
  enviando = signal(false);
  error = signal('');
  resultado = signal<EntradaTicketRespuesta | null>(null);

  constructor() {
    // Cada vez que se abre el modal, el formulario empieza limpio
    effect(() => {
      if (this.abierto()) {
        untracked(() => {
          this.matricula.set('');
          this.tipoPlaza.set('normal');
          this.error.set('');
          this.resultado.set(null);
        });
      }
    });
  }

  tipoLegible(tipo: string): string {
    return etiquetaTipoPlaza(tipo);
  }

  enviar(): void {
    if (!this.matricula().trim()) {
      this.error.set('Escribe la matrícula.');
      return;
    }
    this.enviando.set(true);
    this.error.set('');

    this.tickets.registrarEntrada(this.matricula(), this.tipoPlaza()).subscribe({
      next: respuesta => {
        this.enviando.set(false);
        this.resultado.set(respuesta);
        this.hecho.emit();
      },
      error: fallo => {
        this.enviando.set(false);
        this.error.set(mensajeError(fallo, 'No se ha podido registrar la entrada.'));
      }
    });
  }
}
