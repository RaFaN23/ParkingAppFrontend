
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { TicketServicio } from '../../services/ticketServicio';
import { PlazaServicio } from '../../services/plazaServicio';
import { EntradaTicketRespuesta, PlazasLibresGrupo, TicketListado } from '../../models/api';
import { TIPOS_PLAZA } from '../../models/plaza';
import { duracion, etiquetaTipoPlaza, fechaHora, inicioDelDia, numeroTicket, simboloTipoPlaza } from '../../util/formato';
import { matriculaValida, minutosDesde, normalizarMatricula } from '../../util/importe';
import { mensajeError } from '../../util/errores';
import { Icono } from '../compartido/icono';

/**
 * Barrera de entrada (OPERADOR): registra la entrada por matrícula (el backend asigna la plaza)
 * y muestra los vehículos dentro, que se actualizan cada 10 s.
 */
@Component({
  selector: 'app-barrera-entrada',
  standalone: true,
  imports: [FormsModule, RouterLink, Icono],
  templateUrl: './barreraEntrada.html',
  styleUrl: './barreraEntrada.css'
})
export class BarreraEntrada implements OnInit, OnDestroy {

  private tickets = inject(TicketServicio);
  private plazas = inject(PlazaServicio);

  readonly tipos = TIPOS_PLAZA;
  readonly etiquetaTipo = etiquetaTipoPlaza;
  readonly simbolo = simboloTipoPlaza;
  readonly fechaHora = fechaHora;
  readonly numeroTicket = numeroTicket;

  // formulario
  matricula = signal('');
  tipoPlaza = signal('normal');
  enviando = signal(false);
  errorForm = signal('');
  ultimoTicket = signal<EntradaTicketRespuesta | null>(null);

  // datos que se refrescan solos
  libres = signal<PlazasLibresGrupo[]>([]);
  dentro = signal<TicketListado[]>([]);
  totalDentro = signal(0);
  entradasHoy = signal(0);
  cargando = signal(true);
  errorDatos = signal('');
  actualizado = signal<Date | null>(null);

  private temporizador?: ReturnType<typeof setInterval>;

  /** Plazas libres por tipo, sumando todas las plantas */
  libresPorTipo = computed(() => {
    const cuenta: Record<string, number> = {};
    for (const grupo of this.libres()) {
      cuenta[grupo.tipo] = (cuenta[grupo.tipo] ?? 0) + grupo.plazasLibres;
    }
    return cuenta;
  });

  totalLibres = computed(() => this.libres().reduce((suma, g) => suma + g.plazasLibres, 0));

  matriculaOk = computed(() => matriculaValida(this.matricula()));
  hayHueco = computed(() => (this.libresPorTipo()[this.tipoPlaza()] ?? 0) > 0);

  ngOnInit(): void {
    this.cargar();
    this.temporizador = setInterval(() => this.cargar(), 10000);
  }

  ngOnDestroy(): void {
    clearInterval(this.temporizador);
  }

  /** Pide los tres datos de la pantalla; se llama al abrir, cada 10 s y tras registrar una entrada. */
  cargar(): void {
    this.plazas.disponibilidad().subscribe({
      next: libres => {
        this.libres.set(libres);
        this.actualizado.set(new Date());
        this.errorDatos.set('');
        this.cargando.set(false);
      },
      error: fallo => this.alFallar(fallo)
    });

    this.tickets.listar({ estado: 'ACTIVO', size: 8, sort: 'horaEntrada,desc' }).subscribe({
      next: pagina => {
        this.dentro.set(pagina.content);
        this.totalDentro.set(pagina.totalElements);
      },
      error: fallo => this.alFallar(fallo)
    });

    this.tickets.listar({ desde: inicioDelDia(), size: 1 }).subscribe({
      next: pagina => this.entradasHoy.set(pagina.totalElements),
      error: fallo => this.alFallar(fallo)
    });
  }

  private alFallar(fallo: unknown): void {
    this.errorDatos.set(mensajeError(fallo, 'No se han podido actualizar los datos de la barrera.'));
    this.cargando.set(false);
  }

  escribirMatricula(valor: string): void {
    this.matricula.set(normalizarMatricula(valor));
    this.errorForm.set('');
  }

  elegirTipo(tipo: string): void {
    this.tipoPlaza.set(tipo);
    this.errorForm.set('');
  }

  libresDeTipo(tipo: string): number {
    return this.libresPorTipo()[tipo] ?? 0;
  }

  tiempoDentro(t: TicketListado): string {
    return duracion(minutosDesde(t.horaEntrada));
  }

  registrar(): void {
    if (!this.matriculaOk()) {
      this.errorForm.set('La matrícula debe tener 4 números y 3 consonantes (sin vocales, Ñ ni Q).');
      return;
    }
    if (!this.hayHueco()) {
      this.errorForm.set('No quedan plazas libres de ese tipo.');
      return;
    }

    this.enviando.set(true);
    this.errorForm.set('');
    this.ultimoTicket.set(null);

    this.tickets.registrarEntrada(this.matricula(), this.tipoPlaza()).subscribe({
      next: ticket => {
        this.enviando.set(false);
        this.ultimoTicket.set(ticket);
        this.matricula.set('');
        this.cargar();
      },
      error: fallo => {
        this.enviando.set(false);
        this.errorForm.set(mensajeError(fallo, 'No se ha podido registrar la entrada.'));
      }
    });
  }
}
