
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { TicketServicio } from '../../services/ticketServicio';
import { TicketListado } from '../../models/api';
import { descargarCsv, duracion, euros, fechaHora, inicioDelDia, finDelDia, fechaDesdeIso, numeroTicket } from '../../util/formato';
import { mensajeError } from '../../util/errores';
import { Icono } from '../compartido/icono';
import { Paginacion } from '../compartido/paginacion';
import { FormEntrada } from '../compartido/formEntrada';
import { FormSalida } from '../compartido/formSalida';
import { DetalleTicket } from '../compartido/detalleTicket';

@Component({
  selector: 'app-tickets',
  standalone: true,
  imports: [FormsModule, Icono, Paginacion, FormEntrada, FormSalida, DetalleTicket],
  templateUrl: './tickets.html'
})
export class Tickets implements OnInit {

  private ticketServicio = inject(TicketServicio);

  readonly euros = euros;
  readonly fechaHora = fechaHora;
  readonly numeroTicket = numeroTicket;

  readonly tamano = 8;

  filas = signal<TicketListado[]>([]);
  total = signal(0);
  pagina = signal(0);
  pestana = signal('');                 // '' = todos, 'ACTIVO', 'PAGADO'

  matricula = signal('');
  desde = signal('');
  hasta = signal('');

  totalEmitidos = signal(0);
  totalActivos = signal(0);
  totalPagados = signal(0);

  cargando = signal(true);
  error = signal('');

  entradaAbierta = signal(false);
  salidaAbierta = signal(false);
  matriculaSalida = signal('');
  detalleAbierto = signal(false);
  idDetalle = signal<number | null>(null);

  ngOnInit(): void {
    this.cargarTodo();
  }

  cargarTodo(): void {
    this.cargarContadores();
    this.cargar();
  }

  private cargarContadores(): void {
    forkJoin({
      todos: this.ticketServicio.listar({ size: 1 }),
      activos: this.ticketServicio.listar({ size: 1, estado: 'ACTIVO' }),
      pagados: this.ticketServicio.listar({ size: 1, estado: 'PAGADO' })
    }).subscribe({
      next: r => {
        this.totalEmitidos.set(r.todos.totalElements);
        this.totalActivos.set(r.activos.totalElements);
        this.totalPagados.set(r.pagados.totalElements);
      },
      error: () => { /* los contadores no son críticos: el listado muestra el error */ }
    });
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');

    this.ticketServicio.listar({
      estado: this.pestana(),
      matricula: this.matricula(),
      desde: this.desde() ? inicioDelDia(fechaDesdeIso(this.desde())) : undefined,
      hasta: this.hasta() ? finDelDia(fechaDesdeIso(this.hasta())) : undefined,
      page: this.pagina(),
      size: this.tamano
    }).subscribe({
      next: respuesta => {
        this.filas.set(respuesta.content);
        this.total.set(respuesta.totalElements);
        this.cargando.set(false);
      },
      error: fallo => {
        this.error.set(mensajeError(fallo, 'No se han podido cargar los tickets.'));
        this.cargando.set(false);
      }
    });
  }

  elegirPestana(valor: string): void {
    this.pestana.set(valor);
    this.pagina.set(0);
    this.cargar();
  }

  filtrar(): void {
    this.pagina.set(0);
    this.cargar();
  }

  limpiar(): void {
    this.matricula.set('');
    this.desde.set('');
    this.hasta.set('');
    this.filtrar();
  }

  irAPagina(pagina: number): void {
    this.pagina.set(pagina);
    this.cargar();
  }

  // Un ticket activo todavía no tiene minutos guardados: se calculan desde la entrada
  minutosDe(t: TicketListado): number {
    if (t.estado === 'PAGADO') {
      return t.minutos;
    }
    return Math.max(0, Math.floor((Date.now() - new Date(t.horaEntrada).getTime()) / 60000));
  }

  tiempo(t: TicketListado): string {
    return duracion(this.minutosDe(t));
  }

  verDetalle(id: number): void {
    this.idDetalle.set(id);
    this.detalleAbierto.set(true);
  }

  cobrar(matricula: string): void {
    this.matriculaSalida.set(matricula);
    this.salidaAbierta.set(true);
  }

  exportar(): void {
    descargarCsv(
      'tickets.csv',
      ['Ticket', 'Matrícula', 'Entrada', 'Salida', 'Plaza', 'Minutos', 'Importe', 'Estado'],
      this.filas().map(t => [
        numeroTicket(t.id), t.matricula, t.horaEntrada, t.horaSalida ?? '',
        t.numeroPlaza, this.minutosDe(t), t.estado === 'PAGADO' ? t.importe : '', t.estado
      ])
    );
  }
}
