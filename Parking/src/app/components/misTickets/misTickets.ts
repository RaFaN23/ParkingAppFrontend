
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TicketServicio } from '../../services/ticketServicio';
import { TicketListado } from '../../models/api';
import {
  duracion, euros, fechaDesdeIso, fechaHora, finDelDia, inicioDelDia, numeroTicket
} from '../../util/formato';
import { minutosDesde } from '../../util/importe';
import { mensajeError } from '../../util/errores';
import { Paginacion } from '../compartido/paginacion';
import { DetalleTicket } from '../compartido/detalleTicket';

/**
 * Mis tickets (ABONADO). El backend filtra por el usuario del token, así que GET /tickets
 * solo devuelve los suyos. Se refresca solo cada 30 s.
 */
@Component({
  selector: 'app-mis-tickets',
  standalone: true,
  imports: [FormsModule, Paginacion, DetalleTicket],
  templateUrl: './misTickets.html',
  styleUrl: './misTickets.css'
})
export class MisTickets implements OnInit, OnDestroy {

  private ticketServicio = inject(TicketServicio);

  readonly euros = euros;
  readonly fechaHora = fechaHora;
  readonly numeroTicket = numeroTicket;

  readonly tamano = 8;

  // listado y filtros (viajan como parámetros de la URL)
  filas = signal<TicketListado[]>([]);
  total = signal(0);
  pagina = signal(0);
  pestana = signal('');                 // '' = todos, 'ACTIVO', 'PAGADO'
  desde = signal('');
  hasta = signal('');

  // contadores y ticket en curso
  totalEmitidos = signal(0);
  totalActivos = signal(0);
  totalPagados = signal(0);
  enCurso = signal<TicketListado | null>(null);
  ahora = signal(Date.now());

  cargando = signal(true);
  error = signal('');
  actualizado = signal<Date | null>(null);

  // detalle
  detalleAbierto = signal(false);
  idDetalle = signal<number | null>(null);

  private temporizador?: ReturnType<typeof setInterval>;

  tiempoEnCurso = computed(() => {
    const t = this.enCurso();
    return t ? duracion(minutosDesde(t.horaEntrada, this.ahora())) : '';
  });

  ngOnInit(): void {
    this.cargar();
    this.temporizador = setInterval(() => this.cargar(), 30000);
  }

  ngOnDestroy(): void {
    clearInterval(this.temporizador);
  }

  /** Pide la lista y los contadores; se llama al abrir, cada 30 s y al cambiar pestaña, filtro o página. */
  cargar(): void {
    this.ticketServicio.listar({
      estado: this.pestana(),
      desde: this.desde() ? inicioDelDia(fechaDesdeIso(this.desde())) : undefined,
      hasta: this.hasta() ? finDelDia(fechaDesdeIso(this.hasta())) : undefined,
      page: this.pagina(),
      size: this.tamano
    }).subscribe({
      next: respuesta => {
        this.filas.set(respuesta.content);
        this.total.set(respuesta.totalElements);
        this.ahora.set(Date.now());
        this.actualizado.set(new Date());
        this.error.set('');
        this.cargando.set(false);
      },
      error: fallo => {
        this.error.set(mensajeError(fallo, 'No se han podido cargar tus tickets.'));
        this.cargando.set(false);
      }
    });

    this.ticketServicio.listar({ size: 1 }).subscribe({
      next: respuesta => this.totalEmitidos.set(respuesta.totalElements)
    });
    this.ticketServicio.listar({ size: 1, estado: 'PAGADO' }).subscribe({
      next: respuesta => this.totalPagados.set(respuesta.totalElements)
    });
    this.ticketServicio.listar({ size: 1, estado: 'ACTIVO' }).subscribe({
      next: respuesta => {
        this.totalActivos.set(respuesta.totalElements);
        this.enCurso.set(respuesta.content[0] ?? null);
      }
    });
  }

  private recargar(): void {
    this.cargando.set(true);
    this.cargar();
  }

  elegirPestana(valor: string): void {
    this.pestana.set(valor);
    this.pagina.set(0);
    this.recargar();
  }

  filtrar(): void {
    this.pagina.set(0);
    this.recargar();
  }

  limpiar(): void {
    this.desde.set('');
    this.hasta.set('');
    this.filtrar();
  }

  irAPagina(pagina: number): void {
    this.pagina.set(pagina);
    this.recargar();
  }

  // Un ticket activo todavía no tiene minutos guardados: se calculan desde la entrada
  tiempo(t: TicketListado): string {
    return duracion(t.estado === 'PAGADO' ? t.minutos : minutosDesde(t.horaEntrada, this.ahora()));
  }

  verDetalle(id: number): void {
    this.idDetalle.set(id);
    this.detalleAbierto.set(true);
  }

}
