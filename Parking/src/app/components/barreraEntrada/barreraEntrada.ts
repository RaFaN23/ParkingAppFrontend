
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject, forkJoin } from 'rxjs';

import { TicketServicio } from '../../services/ticketServicio';
import { PlazaServicio } from '../../services/plazaServicio';
import { EntradaTicketRespuesta, PlazasLibresGrupo, TicketListado } from '../../models/api';
import { TIPOS_PLAZA } from '../../models/plaza';
import { duracion, etiquetaTipoPlaza, fechaHora, inicioDelDia, numeroTicket, simboloTipoPlaza } from '../../util/formato';
import { matriculaValida, minutosDesde, normalizarMatricula } from '../../util/importe';
import { mensajeError } from '../../util/errores';
import { sondeo } from '../../util/sondeo';
import { Icono } from '../compartido/icono';

/**
 * Barrera de entrada (OPERADOR): registra la entrada de un vehículo por matrícula.
 * El backend asigna la plaza libre automáticamente y devuelve el ticket emitido.
 * A la derecha, los vehículos que están dentro; se actualiza sola cada 10 s.
 */
@Component({
  selector: 'app-barrera-entrada',
  standalone: true,
  imports: [FormsModule, RouterLink, Icono],
  templateUrl: './barreraEntrada.html',
  styleUrl: './barreraEntrada.css'
})
export class BarreraEntrada {

  private tickets = inject(TicketServicio);
  private plazas = inject(PlazaServicio);

  readonly tipos = TIPOS_PLAZA;
  readonly etiquetaTipo = etiquetaTipoPlaza;
  readonly simbolo = simboloTipoPlaza;
  readonly fechaHora = fechaHora;
  readonly numeroTicket = numeroTicket;

  // ----- formulario -----
  matricula = signal('');
  tipoPlaza = signal('normal');
  enviando = signal(false);
  errorForm = signal('');
  ultimoTicket = signal<EntradaTicketRespuesta | null>(null);

  // ----- datos que se refrescan solos -----
  libres = signal<PlazasLibresGrupo[]>([]);
  dentro = signal<TicketListado[]>([]);
  totalDentro = signal(0);
  entradasHoy = signal(0);
  cargando = signal(true);
  errorDatos = signal('');
  actualizado = signal<Date | null>(null);

  private recargar$ = new Subject<void>();

  /** Plazas libres por tipo, sumando todas las plantas: { normal: 12, 'movilidad reducida': 2, ... } */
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

  constructor() {
    // Una sola consulta combinada cada 10 s (y otra inmediata tras registrar una entrada)
    sondeo(10000, () => forkJoin({
      libres: this.plazas.disponibilidad(),
      dentro: this.tickets.listar({ estado: 'ACTIVO', size: 8, sort: 'horaEntrada,desc' }),
      hoy: this.tickets.listar({ desde: inicioDelDia(), size: 1 })
    }), {
      disparador: this.recargar$,
      alError: fallo => {
        this.errorDatos.set(mensajeError(fallo, 'No se han podido actualizar los datos de la barrera.'));
        this.cargando.set(false);
      }
    })
      .pipe(takeUntilDestroyed())
      .subscribe(r => {
        this.libres.set(r.libres);
        this.dentro.set(r.dentro.content);
        this.totalDentro.set(r.dentro.totalElements);
        this.entradasHoy.set(r.hoy.totalElements);
        this.actualizado.set(new Date());
        this.errorDatos.set('');
        this.cargando.set(false);
      });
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
        this.recargar$.next();
      },
      error: fallo => {
        this.enviando.set(false);
        this.errorForm.set(mensajeError(fallo, 'No se ha podido registrar la entrada.'));
      }
    });
  }
}
