
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Subject, forkJoin } from 'rxjs';

import { TicketServicio } from '../../services/ticketServicio';
import { TicketListado } from '../../models/api';
import {
  descargarCsv, duracion, euros, fechaDesdeIso, fechaHora, finDelDia, inicioDelDia, numeroTicket
} from '../../util/formato';
import { minutosDesde } from '../../util/importe';
import { mensajeError } from '../../util/errores';
import { sondeo } from '../../util/sondeo';
import { Icono } from '../compartido/icono';
import { Paginacion } from '../compartido/paginacion';
import { DetalleTicket } from '../compartido/detalleTicket';

/**
 * Mis tickets (ABONADO). El backend ya filtra por el usuario del token: aquí solo se pide
 * GET /tickets y salen únicamente los tickets de las matrículas del abonado.
 * La lista se refresca sola cada 30 s para que el ticket en curso no se quede desfasado.
 */
@Component({
  selector: 'app-mis-tickets',
  standalone: true,
  imports: [FormsModule, Icono, Paginacion, DetalleTicket],
  templateUrl: './misTickets.html',
  styleUrl: './misTickets.css'
})
export class MisTickets {

  private ticketServicio = inject(TicketServicio);

  readonly euros = euros;
  readonly fechaHora = fechaHora;
  readonly numeroTicket = numeroTicket;

  readonly tamano = 8;

  // ----- listado y filtros (los filtros viajan como parámetros de la URL) -----
  filas = signal<TicketListado[]>([]);
  total = signal(0);
  pagina = signal(0);
  pestana = signal('');                 // '' = todos, 'ACTIVO', 'PAGADO'
  desde = signal('');
  hasta = signal('');

  // ----- contadores y ticket en curso -----
  totalEmitidos = signal(0);
  totalActivos = signal(0);
  totalPagados = signal(0);
  enCurso = signal<TicketListado | null>(null);
  ahora = signal(Date.now());

  cargando = signal(true);
  error = signal('');
  actualizado = signal<Date | null>(null);

  // ----- detalle -----
  detalleAbierto = signal(false);
  idDetalle = signal<number | null>(null);

  private recargar$ = new Subject<void>();

  tiempoEnCurso = computed(() => {
    const t = this.enCurso();
    return t ? duracion(minutosDesde(t.horaEntrada, this.ahora())) : '';
  });

  constructor() {
    // Consulta inicial inmediata, refresco silencioso cada 30 s y consulta al instante cuando
    // cambia la pestaña, un filtro o la página (recargar$).
    sondeo(30000, () => this.consulta(), {
      disparador: this.recargar$,
      alError: fallo => {
        this.error.set(mensajeError(fallo, 'No se han podido cargar tus tickets.'));
        this.cargando.set(false);
      }
    }).pipe(takeUntilDestroyed()).subscribe(r => {
      this.filas.set(r.lista.content);
      this.total.set(r.lista.totalElements);
      this.totalEmitidos.set(r.todos.totalElements);
      this.totalActivos.set(r.activos.totalElements);
      this.totalPagados.set(r.pagados.totalElements);
      this.enCurso.set(r.activos.content[0] ?? null);
      this.ahora.set(Date.now());
      this.actualizado.set(new Date());
      this.error.set('');
      this.cargando.set(false);
    });
  }

  /** Todas las peticiones de la pantalla en paralelo: una sola espera para el usuario */
  private consulta() {
    return forkJoin({
      lista: this.ticketServicio.listar({
        estado: this.pestana(),
        desde: this.desde() ? inicioDelDia(fechaDesdeIso(this.desde())) : undefined,
        hasta: this.hasta() ? finDelDia(fechaDesdeIso(this.hasta())) : undefined,
        page: this.pagina(),
        size: this.tamano
      }),
      todos: this.ticketServicio.listar({ size: 1 }),
      activos: this.ticketServicio.listar({ size: 1, estado: 'ACTIVO' }),
      pagados: this.ticketServicio.listar({ size: 1, estado: 'PAGADO' })
    });
  }

  private recargar(): void {
    this.cargando.set(true);
    this.recargar$.next();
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

  exportar(): void {
    descargarCsv(
      'mis-tickets.csv',
      ['Ticket', 'Matrícula', 'Entrada', 'Salida', 'Plaza', 'Minutos', 'Importe', 'Estado'],
      this.filas().map(t => [
        numeroTicket(t.id), t.matricula, t.horaEntrada, t.horaSalida ?? '',
        t.numeroPlaza, t.estado === 'PAGADO' ? t.minutos : minutosDesde(t.horaEntrada),
        t.estado === 'PAGADO' ? t.importe : '', t.estado
      ])
    );
  }
}
