
import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Modal } from './modal';
import { TicketServicio } from '../../services/ticketServicio';
import { PromocionServicio } from '../../services/promocionServicio';
import { Promocion, TicketDetalle } from '../../models/api';
import { mensajeError } from '../../util/errores';
import { duracion, euros, fechaHora, numeroTicket } from '../../util/formato';

@Component({
  selector: 'app-detalle-ticket',
  standalone: true,
  imports: [FormsModule, Modal],
  template: `
    <app-modal [abierto]="abierto()" [titulo]="titulo()" (cerrar)="cerrar.emit()">

      @if (error()) { <div class="aviso-error">{{ error() }}</div> }
      @if (aviso()) { <div class="aviso-ok">{{ aviso() }}</div> }

      @if (cargando()) {
        <p class="aviso">Cargando...</p>
      } @else if (ticket(); as t) {
        <div class="lista">
          <div><span>Matrícula</span><strong>{{ t.matricula }}</strong></div>
          <div>
            <span>Estado</span>
            <strong>
              <span class="insignia" [class.insignia-verde]="t.estado === 'PAGADO'" [class.insignia-ambar]="t.estado !== 'PAGADO'">
                {{ t.estado === 'PAGADO' ? 'Pagado' : 'En estancia' }}
              </span>
            </strong>
          </div>
          <div><span>Entrada</span><strong>{{ fecha(t.horaEntrada) }}</strong></div>
          <div><span>Salida</span><strong>{{ fecha(t.horaSalida) }}</strong></div>
          <div><span>Plaza</span><strong>{{ t.numeroPlaza }} · planta {{ t.planta }}</strong></div>
          <div><span>Estancia</span><strong>{{ tiempo(t.minutos) }}</strong></div>
          <div><span>Minutos de cortesía</span><strong>{{ t.minCortesia }} min</strong></div>
          <div><span>Precio por minuto</span><strong>{{ dinero(t.precioPorMin) }}</strong></div>
          <div><span>Descuento aplicado</span><strong>{{ t.descuento }} min · {{ dinero(t.importeDescuento) }}</strong></div>
          @if (t.estado === 'PAGADO') {
            <div class="total"><span>Importe cobrado</span><strong>{{ dinero(t.importe) }}</strong></div>
          }
        </div>

        @if (t.estado !== 'PAGADO' && !soloLectura()) {
          <form class="promo" (ngSubmit)="aplicar()">
            <div class="campo">
              <label for="det-promo">Aplicar una promoción</label>
              <select id="det-promo" name="promo" [(ngModel)]="idPromocion">
                <option [ngValue]="null">Elige una promoción</option>
                @for (p of promociones(); track p.id) {
                  <option [ngValue]="p.id">{{ p.nombre }} · {{ p.minDescuento }} min</option>
                }
              </select>
            </div>
            <button type="submit" class="boton boton-secundario boton-ancho" [disabled]="aplicando() || idPromocion() === null">
              {{ aplicando() ? 'Aplicando...' : 'Aplicar promoción' }}
            </button>
          </form>
        }
      }
    </app-modal>
  `,
  styles: [`
    .lista div { display: flex; justify-content: space-between; gap: 16px; padding: 10px 0; border-bottom: 1px solid #edf1ef; font-size: 14.5px; }
    .lista span { color: #66756f; }
    .lista .insignia-verde { color: #17805c; }
    .lista .insignia-ambar { color: #8a5f10; }
    .lista .total { border-bottom: none; font-size: 17px; padding-top: 14px; }
    .promo { margin-top: 20px; }
  `]
})
export class DetalleTicket {

  private tickets = inject(TicketServicio);
  private promos = inject(PromocionServicio);

  abierto = input(false);
  idTicket = input<number | null>(null);
  // true = solo consulta (zona de abonado): no se ofrece aplicar promociones
  soloLectura = input(false);
  cerrar = output<void>();
  cambiado = output<void>();

  ticket = signal<TicketDetalle | null>(null);
  promociones = signal<Promocion[]>([]);
  idPromocion = signal<number | null>(null);
  cargando = signal(false);
  aplicando = signal(false);
  error = signal('');
  aviso = signal('');

  titulo = computed(() => {
    const t = this.ticket();
    return t ? 'Ticket ' + numeroTicket(t.id) : 'Detalle del ticket';
  });

  constructor() {
    effect(() => {
      const id = this.idTicket();
      if (this.abierto() && id !== null) {
        untracked(() => this.cargar(id));
      }
    });
  }

  fecha(iso: string | null): string { return fechaHora(iso); }
  tiempo(minutos: number): string { return duracion(minutos); }
  dinero(valor: number): string { return euros(valor); }

  private cargar(id: number, conservarAviso = false): void {
    this.cargando.set(true);
    this.error.set('');
    if (!conservarAviso) {
      this.aviso.set('');
    }
    this.ticket.set(null);
    this.idPromocion.set(null);

    this.tickets.detalle(id).subscribe({
      next: ticket => {
        this.cargando.set(false);
        this.ticket.set(ticket);
        if (ticket.estado !== 'PAGADO' && !this.soloLectura() && this.promociones().length === 0) {
          this.promos.listar().subscribe({ next: lista => this.promociones.set(lista) });
        }
      },
      error: fallo => {
        this.cargando.set(false);
        this.error.set(mensajeError(fallo, 'No se ha podido cargar el ticket.'));
      }
    });
  }

  aplicar(): void {
    const ticket = this.ticket();
    const idPromocion = this.idPromocion();
    if (ticket === null || idPromocion === null) {
      return;
    }
    this.aplicando.set(true);
    this.error.set('');
    this.aviso.set('');

    this.tickets.aplicarPromocion(ticket.id, idPromocion).subscribe({
      next: () => {
        this.aplicando.set(false);
        this.aviso.set('Promoción aplicada.');
        this.cambiado.emit();
        this.cargar(ticket.id, true);
      },
      error: fallo => {
        this.aplicando.set(false);
        this.error.set(mensajeError(fallo, 'No se ha podido aplicar la promoción.'));
      }
    });
  }
}
