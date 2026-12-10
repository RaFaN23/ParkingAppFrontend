
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { TicketServicio } from '../../services/ticketServicio';
import { InformeServicio } from '../../services/informeServicio';
import { TicketListado } from '../../models/api';
import { descargarCsv, duracion, euros, fechaHora, finDelDia, numeroTicket } from '../../util/formato';
import { mensajeError } from '../../util/errores';
import { Icono } from '../compartido/icono';
import { Paginacion } from '../compartido/paginacion';
import { FormSalida } from '../compartido/formSalida';
import { DetalleTicket } from '../compartido/detalleTicket';

@Component({
  selector: 'app-salidas',
  standalone: true,
  imports: [FormsModule, Icono, Paginacion, FormSalida, DetalleTicket],
  templateUrl: './salidas.html'
})
export class Salidas implements OnInit {

  private ticketServicio = inject(TicketServicio);
  private informes = inject(InformeServicio);

  readonly euros = euros;
  readonly fechaHora = fechaHora;
  readonly numeroTicket = numeroTicket;

  readonly tamano = 8;

  filas = signal<TicketListado[]>([]);
  total = signal(0);
  pagina = signal(0);
  pestana = signal<'PAGADO' | 'ACTIVO'>('PAGADO');
  matricula = signal('');

  salidas = signal(0);
  pendientes = signal(0);
  ingresos = signal(0);

  cargando = signal(true);
  error = signal('');

  salidaAbierta = signal(false);
  matriculaSalida = signal('');
  detalleAbierto = signal(false);
  idDetalle = signal<number | null>(null);

  ngOnInit(): void {
    this.cargarTodo();
  }

  cargarTodo(): void {
    forkJoin({
      pagados: this.ticketServicio.listar({ size: 1, estado: 'PAGADO' }),
      activos: this.ticketServicio.listar({ size: 1, estado: 'ACTIVO' }),
      recaudacion: this.informes.recaudacion('2000-01-01T00:00:00', finDelDia())
    }).subscribe({
      next: r => {
        this.salidas.set(r.pagados.totalElements);
        this.pendientes.set(r.activos.totalElements);
        this.ingresos.set(r.recaudacion.reduce((suma, dia) => suma + dia.recaudacion, 0));
      },
      error: () => { /* los contadores no son críticos */ }
    });
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');

    this.ticketServicio.listar({
      estado: this.pestana(),
      matricula: this.matricula(),
      page: this.pagina(),
      size: this.tamano,
      sort: this.pestana() === 'PAGADO' ? 'horaSalida,desc' : 'horaEntrada,desc'
    }).subscribe({
      next: respuesta => {
        this.filas.set(respuesta.content);
        this.total.set(respuesta.totalElements);
        this.cargando.set(false);
      },
      error: fallo => {
        this.error.set(mensajeError(fallo, 'No se han podido cargar las salidas.'));
        this.cargando.set(false);
      }
    });
  }

  elegirPestana(valor: 'PAGADO' | 'ACTIVO'): void {
    this.pestana.set(valor);
    this.pagina.set(0);
    this.cargar();
  }

  filtrar(): void {
    this.pagina.set(0);
    this.cargar();
  }

  irAPagina(pagina: number): void {
    this.pagina.set(pagina);
    this.cargar();
  }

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

  abrirCobro(matricula = ''): void {
    this.matriculaSalida.set(matricula);
    this.salidaAbierta.set(true);
  }

  exportar(): void {
    descargarCsv(
      'salidas.csv',
      ['Ticket', 'Matrícula', 'Entrada', 'Salida', 'Minutos', 'Importe', 'Estado'],
      this.filas().map(t => [numeroTicket(t.id), t.matricula, t.horaEntrada, t.horaSalida ?? '',
        this.minutosDe(t), t.estado === 'PAGADO' ? t.importe : '',
        t.estado === 'PAGADO' ? 'Pagado' : 'Pendiente de cobro'])
    );
  }
}
