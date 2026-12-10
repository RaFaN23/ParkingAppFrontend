
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { EMPTY, Subject, forkJoin, map, of, switchMap } from 'rxjs';

import { TicketServicio } from '../../services/ticketServicio';
import { PromocionServicio } from '../../services/promocionServicio';
import { TarifaServicio } from '../../services/tarifaServicio';
import {
  ImporteTicket, PagoTicketRespuesta, Promocion, Tarifa, TicketDetalle, TicketListado
} from '../../models/api';
import { duracion, euros, fechaHora, numeroTicket } from '../../util/formato';
import { calcularImporte, matriculaValida, minutosDesde, normalizarMatricula } from '../../util/importe';
import { mensajeError } from '../../util/errores';
import { sondeo } from '../../util/sondeo';
import { Icono } from '../compartido/icono';

/**
 * Cajero (OPERADOR): consulta el importe en curso de un vehículo, aplica promociones y cobra.
 *
 * Pantalla que se actualiza sola: mientras hay un ticket abierto, el importe se vuelve a pedir
 * al servidor cada 5 s (los minutos van subiendo y el importe con ellos). La lista de vehículos
 * dentro se refresca cada 10 s.
 */
@Component({
  selector: 'app-cajero',
  standalone: true,
  imports: [FormsModule, Icono],
  templateUrl: './cajero.html',
  styleUrl: './cajero.css'
})
export class Cajero implements OnInit {

  private tickets = inject(TicketServicio);
  private promos = inject(PromocionServicio);
  private tarifas = inject(TarifaServicio);
  private ruta = inject(ActivatedRoute);

  readonly euros = euros;
  readonly fechaHora = fechaHora;
  readonly numeroTicket = numeroTicket;

  /** Periodo de refresco del importe en curso (ms) */
  private readonly periodoImporte = 5000;

  // ----- búsqueda -----
  matricula = signal('');
  consultando = signal(false);
  error = signal('');
  aviso = signal('');

  // ----- ticket que se está cobrando -----
  ticket = signal<TicketDetalle | null>(null);
  importe = signal<ImporteTicket | null>(null);
  /** Matrícula cuyo importe se refresca solo; null = no hay nada abierto */
  seguida = signal<string | null>(null);
  actualizado = signal<Date | null>(null);
  sinConexion = signal(false);

  // ----- promociones -----
  promociones = signal<Promocion[]>([]);
  idPromocion = signal<number | null>(null);
  aplicando = signal(false);

  // ----- cobro -----
  confirmando = signal(false);
  cobrando = signal(false);
  pago = signal<PagoTicketRespuesta | null>(null);

  // ----- datos de apoyo -----
  tarifa = signal<Tarifa | null>(null);
  pendientes = signal<TicketListado[]>([]);
  totalPendientes = signal(0);

  private recargarPendientes$ = new Subject<void>();

  /** Minutos de promoción ya aplicados al ticket */
  minutosPromo = computed(() =>
    (this.ticket()?.descuentos ?? []).reduce((suma, d) => suma + d.minutosAplicados, 0));

  /** Promociones que todavía se pueden aplicar (el backend rechaza repetir la misma) */
  promosDisponibles = computed(() => {
    const aplicadas = new Set((this.ticket()?.descuentos ?? []).map(d => d.nombrePromocion));
    return this.promociones().filter(p => !aplicadas.has(p.nombre));
  });

  /** Importe con las promociones descontadas, calculado aquí con la misma fórmula que el backend */
  importeConPromos = computed(() => {
    const i = this.importe();
    const t = this.ticket();
    if (!i || !t) {
      return null;
    }
    return calcularImporte(i.minutos, this.minutosPromo(), t.minCortesia, t.precioPorMin, this.tarifa()?.topeMaximo);
  });

  /** Lo que se espera cobrar: sin promociones es el importe exacto del servidor; con ellas, la estimación local */
  totalPrevisto = computed(() =>
    this.minutosPromo() === 0 ? (this.importe()?.importe ?? 0) : (this.importeConPromos() ?? 0));

  constructor() {

    // Refresco automático del importe en curso. Cada vez que cambia la matrícula seguida, switchMap
    // cancela el sondeo anterior y arranca otro (o lo para si ya no hay nada abierto).
    toObservable(this.seguida).pipe(
      switchMap(matricula => matricula === null
        ? EMPTY
        : sondeo(this.periodoImporte, () => this.tickets.importeActual(matricula), {
            inmediato: false,
            alError: fallo => this.alFallarElRefresco(fallo)
          })),
      takeUntilDestroyed()
    ).subscribe(importe => {
      this.importe.set(importe);
      this.actualizado.set(new Date());
      this.sinConexion.set(false);
    });

    // Vehículos dentro, para elegir uno con un clic
    sondeo(10000, () => this.tickets.listar({ estado: 'ACTIVO', size: 8, sort: 'horaEntrada,desc' }), {
      disparador: this.recargarPendientes$
    }).pipe(takeUntilDestroyed()).subscribe(pagina => {
      this.pendientes.set(pagina.content);
      this.totalPendientes.set(pagina.totalElements);
    });
  }

  ngOnInit(): void {
    // Datos que no cambian durante el cobro: se piden una vez. Si fallan, el cajero sigue funcionando.
    this.promos.listar().subscribe({ next: lista => this.promociones.set(lista) });
    this.tarifas.vigente().subscribe({ next: tarifa => this.tarifa.set(tarifa) });

    // Desde la barrera se llega con ?matricula=1234BCD
    const deLaUrl = this.ruta.snapshot.queryParamMap.get('matricula');
    if (deLaUrl) {
      this.consultar(deLaUrl);
    }
  }

  escribirMatricula(valor: string): void {
    this.matricula.set(normalizarMatricula(valor));
  }

  tiempo(minutos: number): string {
    return duracion(minutos);
  }

  tiempoDentro(t: TicketListado): string {
    return duracion(minutosDesde(t.horaEntrada));
  }

  // ---------------------------------------------------------------- consulta

  consultar(matricula: string = this.matricula()): void {
    const m = normalizarMatricula(matricula);
    this.matricula.set(m);

    if (!matriculaValida(m)) {
      this.error.set('Escribe una matrícula válida: 4 números y 3 consonantes.');
      return;
    }

    this.limpiarTicket();
    this.consultando.set(true);

    // Se busca el ticket activo (para conocer su id y sus promociones) y el importe en curso a la vez
    forkJoin({
      pagina: this.tickets.listar({ estado: 'ACTIVO', matricula: m, size: 1 }),
      importe: this.tickets.importeActual(m)
    }).pipe(
      switchMap(r => {
        const id = r.pagina.content[0]?.id;
        return id === undefined
          ? of(null)
          : this.tickets.detalle(id).pipe(map(detalle => ({ detalle, importe: r.importe })));
      })
    ).subscribe({
      next: r => {
        this.consultando.set(false);
        if (r === null) {
          this.error.set('No hay ningún ticket activo con esa matrícula.');
          return;
        }
        this.ticket.set(r.detalle);
        this.importe.set(r.importe);
        this.actualizado.set(new Date());
        this.seguida.set(m);           // a partir de aquí el importe se refresca solo
      },
      error: fallo => {
        this.consultando.set(false);
        this.error.set(this.esNoEncontrado(fallo)
          ? 'No hay ningún ticket activo con esa matrícula.'
          : mensajeError(fallo, 'No se ha podido consultar el importe.'));
      }
    });
  }

  private alFallarElRefresco(fallo: unknown): void {
    if (this.esNoEncontrado(fallo)) {
      // El ticket ya no está activo: alguien lo ha cobrado en otra caja
      this.limpiarTicket();
      this.error.set('Este ticket ya no está activo: puede que se haya cobrado en otra caja.');
      this.recargarPendientes$.next();
    } else {
      this.sinConexion.set(true);      // se reintenta solo en el siguiente ciclo
    }
  }

  private esNoEncontrado(fallo: unknown): boolean {
    return fallo instanceof HttpErrorResponse && fallo.status === 404;
  }

  // ---------------------------------------------------------------- promociones

  aplicarPromocion(): void {
    const t = this.ticket();
    const idPromocion = this.idPromocion();
    if (!t || idPromocion === null) {
      return;
    }

    this.aplicando.set(true);
    this.error.set('');
    this.aviso.set('');

    this.tickets.aplicarPromocion(t.id, idPromocion).pipe(
      switchMap(() => this.tickets.detalle(t.id))
    ).subscribe({
      next: detalle => {
        this.aplicando.set(false);
        this.ticket.set(detalle);
        this.idPromocion.set(null);
        this.confirmando.set(false);     // el total ha cambiado: hay que confirmar de nuevo
        this.aviso.set('Promoción aplicada.');
      },
      error: fallo => {
        this.aplicando.set(false);
        this.error.set(mensajeError(fallo, 'No se ha podido aplicar la promoción.'));
      }
    });
  }

  // ---------------------------------------------------------------- cobro

  pedirConfirmacion(): void {
    this.confirmando.set(true);
  }

  cancelarCobro(): void {
    this.confirmando.set(false);
  }

  cobrar(): void {
    const matricula = this.seguida();
    if (matricula === null) {
      return;
    }

    this.cobrando.set(true);
    this.error.set('');
    this.aviso.set('');

    this.tickets.pagar(matricula).subscribe({
      next: pago => {
        this.cobrando.set(false);
        this.limpiarTicket();
        this.pago.set(pago);
        this.recargarPendientes$.next();
      },
      error: fallo => {
        this.cobrando.set(false);
        this.confirmando.set(false);
        this.error.set(mensajeError(fallo, 'No se ha podido registrar el cobro.'));
      }
    });
  }

  nuevoCobro(): void {
    this.limpiarTicket();
    this.pago.set(null);
    this.matricula.set('');
  }

  /** Deja la pantalla sin ticket abierto y para el refresco automático */
  private limpiarTicket(): void {
    this.seguida.set(null);
    this.ticket.set(null);
    this.importe.set(null);
    this.idPromocion.set(null);
    this.confirmando.set(false);
    this.sinConexion.set(false);
    this.error.set('');
    this.aviso.set('');
    this.pago.set(null);
  }
}
