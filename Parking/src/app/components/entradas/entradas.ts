
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { TicketServicio } from '../../services/ticketServicio';
import { TicketListado } from '../../models/api';
import { descargarCsv, fechaHora, finDelDia, inicioDelDia, numeroTicket } from '../../util/formato';
import { mensajeError } from '../../util/errores';
import { Icono } from '../compartido/icono';
import { Paginacion } from '../compartido/paginacion';
import { FormEntrada } from '../compartido/formEntrada';
import { DetalleTicket } from '../compartido/detalleTicket';

type Pestana = 'todas' | 'hoy' | 'activas';

@Component({
  selector: 'app-entradas',
  standalone: true,
  imports: [FormsModule, Icono, Paginacion, FormEntrada, DetalleTicket],
  templateUrl: './entradas.html'
})
export class Entradas implements OnInit {

  private ticketServicio = inject(TicketServicio);

  readonly fechaHora = fechaHora;
  readonly numeroTicket = numeroTicket;

  readonly tamano = 8;

  filas = signal<TicketListado[]>([]);
  total = signal(0);
  pagina = signal(0);
  pestana = signal<Pestana>('todas');
  matricula = signal('');

  entradasHoy = signal(0);
  dentroAhora = signal(0);
  entradasTotal = signal(0);

  cargando = signal(true);
  error = signal('');

  formularioAbierto = signal(false);
  detalleAbierto = signal(false);
  idDetalle = signal<number | null>(null);

  ngOnInit(): void {
    this.cargarTodo();
  }

  cargarTodo(): void {
    forkJoin({
      hoy: this.ticketServicio.listar({ size: 1, desde: inicioDelDia(), hasta: finDelDia() }),
      activos: this.ticketServicio.listar({ size: 1, estado: 'ACTIVO' }),
      todos: this.ticketServicio.listar({ size: 1 })
    }).subscribe({
      next: r => {
        this.entradasHoy.set(r.hoy.totalElements);
        this.dentroAhora.set(r.activos.totalElements);
        this.entradasTotal.set(r.todos.totalElements);
      },
      error: () => { /* los contadores no son críticos */ }
    });
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');

    const pestana = this.pestana();

    this.ticketServicio.listar({
      estado: pestana === 'activas' ? 'ACTIVO' : undefined,
      desde: pestana === 'hoy' ? inicioDelDia() : undefined,
      hasta: pestana === 'hoy' ? finDelDia() : undefined,
      matricula: this.matricula(),
      page: this.pagina(),
      size: this.tamano,
      sort: 'horaEntrada,desc'
    }).subscribe({
      next: respuesta => {
        this.filas.set(respuesta.content);
        this.total.set(respuesta.totalElements);
        this.cargando.set(false);
      },
      error: fallo => {
        this.error.set(mensajeError(fallo, 'No se han podido cargar las entradas.'));
        this.cargando.set(false);
      }
    });
  }

  elegirPestana(valor: Pestana): void {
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

  verDetalle(id: number): void {
    this.idDetalle.set(id);
    this.detalleAbierto.set(true);
  }

  exportar(): void {
    descargarCsv(
      'entradas.csv',
      ['Ticket', 'Matrícula', 'Hora de entrada', 'Plaza', 'Estado'],
      this.filas().map(t => [numeroTicket(t.id), t.matricula, t.horaEntrada, t.numeroPlaza,
        t.estado === 'PAGADO' ? 'Completada' : 'En estancia'])
    );
  }
}
