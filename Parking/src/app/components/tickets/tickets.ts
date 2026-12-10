import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TicketServicio } from '../../services/ticketServicio';
import { Ticket, RespuestaTickets } from '../../models/ticket';
import { Promocion } from '../../models/promocion';
import { PromocionServicio } from '../../services/promocionServicio';

@Component({
  selector: 'app-tickets',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tickets.html',
  styleUrl: './tickets.css'
})
export class Tickets implements OnInit {
  private servicio = inject(TicketServicio);
  private promocionesServicio = inject(PromocionServicio);
  tickets: Ticket[] = [];
  estado = '';
  matricula = '';
  pagina = 0;
  totalPaginas = 0;
  totalTickets = 0;
  cargando = false;
  error = '';
  promociones: Promocion[] = [];
  idTicketDescuento = 0;
  idPromocion = 0;
  mensajeDescuento = '';
  errorDescuento = '';

  ngOnInit(): void {
    this.buscar();
    this.promocionesServicio.listar().subscribe({
      next: datos => this.promociones = datos,
      error: () => this.errorDescuento = 'No se ha podido cargar el catálogo de promociones.'
    });
  }

  buscar(): void {
    this.cargando = true;
    this.error = '';
    this.servicio.listarTickets({
      estado: this.estado,
      matricula: this.matricula.trim().toUpperCase(),
      page: this.pagina,
      size: 20
    }).subscribe({
      next: (respuesta: RespuestaTickets) => {
        this.tickets = respuesta.content ?? [];
        this.totalPaginas = respuesta.totalPages ?? 0;
        this.totalTickets = respuesta.totalElements ?? 0;
        this.cargando = false;
      },
      error: () => {
        this.error = 'No se han podido cargar los tickets.';
        this.cargando = false;
      }
    });
  }

  cambiarPagina(direccion: number): void {
    const nueva = this.pagina + direccion;
    this.irPagina(nueva);
  }

  irPagina(numero: number): void {
    if (numero >= 0 && numero < this.totalPaginas && numero !== this.pagina) {
      this.pagina = numero;
      this.buscar();
    }
  }

  paginasVisibles(): number[] {
    const inicio = Math.max(0, Math.min(this.pagina - 2, this.totalPaginas - 5));
    const fin = Math.min(this.totalPaginas, inicio + 5);
    return Array.from({ length: fin - inicio }, (_, indice) => inicio + indice);
  }

  limpiar(): void {
    this.estado = '';
    this.matricula = '';
    this.pagina = 0;
    this.buscar();
  }

  aplicarDescuento(): void {
    this.errorDescuento = '';
    this.mensajeDescuento = '';
    if (!this.idTicketDescuento || !this.idPromocion) {
      this.errorDescuento = 'Selecciona un ticket activo y una promoción.';
      return;
    }
    this.servicio.aplicarDescuento(this.idTicketDescuento, this.idPromocion).subscribe({
      next: respuesta => {
        this.mensajeDescuento = 'Promoción aplicada: ' + respuesta.minutosAplicados + ' minutos de descuento.';
        this.buscar();
      },
      error: fallo => this.errorDescuento = fallo.error?.detail ?? fallo.error?.message ?? 'No se ha podido aplicar el descuento.'
    });
  }

  fecha(valor: string | null): string {
    return valor ? new Date(valor).toLocaleString('es-ES') : '—';
  }
}
