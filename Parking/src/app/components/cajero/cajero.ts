
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';

import { TicketServicio } from '../../services/ticketServicio';
import { PromocionServicio } from '../../services/promocionServicio';
import { TarifaServicio } from '../../services/tarifaServicio';
import {
  ImporteTicket, PagoTicketRespuesta, Promocion, Tarifa, TicketDetalle, TicketListado
} from '../../models/api';
import { duracion, euros, fechaHora, numeroTicket } from '../../util/formato';
import { calcularImporte, matriculaValida, minutosDesde, normalizarMatricula } from '../../util/importe';
import { mensajeError } from '../../util/errores';
import { Icono } from '../compartido/icono';

/**
 * Cajero (OPERADOR): consulta el importe en curso, aplica promociones y cobra.
 * Se actualiza solo: el importe cada 5 s y la lista de vehículos cada 10 s.
 */
@Component({
  selector: 'app-cajero',
  standalone: true,
  imports: [FormsModule, Icono],
  templateUrl: './cajero.html',
  styleUrl: './cajero.css'
})
export class Cajero implements OnInit, OnDestroy {

  private tickets = inject(TicketServicio);
  private promos = inject(PromocionServicio);
  private tarifas = inject(TarifaServicio);
  private ruta = inject(ActivatedRoute);

  readonly euros = euros;
  readonly fechaHora = fechaHora;
  readonly numeroTicket = numeroTicket;

  private temporizadorImporte?: ReturnType<typeof setInterval>;
  private temporizadorLista?: ReturnType<typeof setInterval>;

  // búsqueda
  matricula = signal('');
  consultando = signal(false);
  error = signal('');
  aviso = signal('');

  // ticket que se está cobrando
  ticket = signal<TicketDetalle | null>(null);
  importe = signal<ImporteTicket | null>(null);
  /** Matrícula cuyo importe se refresca; null = nada abierto */
  seguida = signal<string | null>(null);
  actualizado = signal<Date | null>(null);
  sinConexion = signal(false);

  // promociones
  promociones = signal<Promocion[]>([]);
  idPromocion = signal<number | null>(null);
  aplicando = signal(false);

  // cobro
  confirmando = signal(false);
  cobrando = signal(false);
  pago = signal<PagoTicketRespuesta | null>(null);

  // datos de apoyo
  tarifa = signal<Tarifa | null>(null);
  pendientes = signal<TicketListado[]>([]);
  totalPendientes = signal(0);

  minutosPromo = computed(() =>
    (this.ticket()?.descuentos ?? []).reduce((suma, d) => suma + d.minutosAplicados, 0));

  /** Promociones aún no aplicadas (el backend rechaza repetirlas) */
  promosDisponibles = computed(() => {
    const aplicadas = new Set((this.ticket()?.descuentos ?? []).map(d => d.nombrePromocion));
    return this.promociones().filter(p => !aplicadas.has(p.nombre));
  });

  /** Importe con promociones, con la misma fórmula que el backend */
  importeConPromos = computed(() => {
    const i = this.importe();
    const t = this.ticket();
    if (!i || !t) {
      return null;
    }
    return calcularImporte(i.minutos, this.minutosPromo(), t.minCortesia, t.precioPorMin, this.tarifa()?.topeMaximo);
  });

  /** Sin promociones, el importe del servidor; con ellas, la estimación local */
  totalPrevisto = computed(() =>
    this.minutosPromo() === 0 ? (this.importe()?.importe ?? 0) : (this.importeConPromos() ?? 0));

  ngOnInit(): void {
    // Datos que no cambian durante el cobro: se piden una vez
    this.promos.listar().subscribe({ next: lista => this.promociones.set(lista) });
    this.tarifas.vigente().subscribe({ next: tarifa => this.tarifa.set(tarifa) });

    // Vehículos dentro, para elegir uno con un clic (se refresca cada 10 s)
    this.cargarPendientes();
    this.temporizadorLista = setInterval(() => this.cargarPendientes(), 10000);

    // Desde la barrera se llega con ?matricula=1234BCD
    const deLaUrl = this.ruta.snapshot.queryParamMap.get('matricula');
    if (deLaUrl) {
      this.consultar(deLaUrl);
    }
  }

  ngOnDestroy(): void {
    clearInterval(this.temporizadorImporte);
    clearInterval(this.temporizadorLista);
  }

  private cargarPendientes(): void {
    this.tickets.listar({ estado: 'ACTIVO', size: 8, sort: 'horaEntrada,desc' }).subscribe({
      next: pagina => {
        this.pendientes.set(pagina.content);
        this.totalPendientes.set(pagina.totalElements);
      }
    });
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

  // consulta

  consultar(matricula: string = this.matricula()): void {
    const m = normalizarMatricula(matricula);
    this.matricula.set(m);

    if (!matriculaValida(m)) {
      this.error.set('Escribe una matrícula válida: 4 números y 3 consonantes.');
      return;
    }

    this.limpiarTicket();
    this.consultando.set(true);

    // 1) ticket activo de la matrícula, 2) su detalle (promociones), 3) importe en curso
    this.tickets.listar({ estado: 'ACTIVO', matricula: m, size: 1 }).subscribe({
      next: pagina => {
        const id = pagina.content[0]?.id;
        if (id === undefined) {
          this.consultando.set(false);
          this.error.set('No hay ningún ticket activo con esa matrícula.');
          return;
        }
        this.cargarDetalleEImporte(id, m);
      },
      error: fallo => this.alFallarLaConsulta(fallo)
    });
  }

  private cargarDetalleEImporte(id: number, matricula: string): void {
    this.tickets.detalle(id).subscribe({
      next: detalle => {
        this.tickets.importeActual(matricula).subscribe({
          next: importe => {
            this.consultando.set(false);
            this.ticket.set(detalle);
            this.importe.set(importe);
            this.actualizado.set(new Date());
            this.seguida.set(matricula);
            this.iniciarRefresco(matricula);
          },
          error: fallo => this.alFallarLaConsulta(fallo)
        });
      },
      error: fallo => this.alFallarLaConsulta(fallo)
    });
  }

  private alFallarLaConsulta(fallo: unknown): void {
    this.consultando.set(false);
    this.error.set(this.esNoEncontrado(fallo)
      ? 'No hay ningún ticket activo con esa matrícula.'
      : mensajeError(fallo, 'No se ha podido consultar el importe.'));
  }

  /** Mientras hay un ticket abierto, el importe se vuelve a pedir cada 5 s */
  private iniciarRefresco(matricula: string): void {
    clearInterval(this.temporizadorImporte);
    this.temporizadorImporte = setInterval(() => {
      this.tickets.importeActual(matricula).subscribe({
        next: importe => {
          this.importe.set(importe);
          this.actualizado.set(new Date());
          this.sinConexion.set(false);
        },
        error: fallo => this.alFallarElRefresco(fallo)
      });
    }, 5000);
  }

  private alFallarElRefresco(fallo: unknown): void {
    if (this.esNoEncontrado(fallo)) {
      // ya no está activo: se habrá cobrado en otra caja
      this.limpiarTicket();
      this.error.set('Este ticket ya no está activo: puede que se haya cobrado en otra caja.');
      this.cargarPendientes();
    } else {
      this.sinConexion.set(true);
    }
  }

  private esNoEncontrado(fallo: unknown): boolean {
    return fallo instanceof HttpErrorResponse && fallo.status === 404;
  }

  // promociones

  aplicarPromocion(): void {
    const t = this.ticket();
    const idPromocion = this.idPromocion();
    if (!t || idPromocion === null) {
      return;
    }

    this.aplicando.set(true);
    this.error.set('');
    this.aviso.set('');

    this.tickets.aplicarPromocion(t.id, idPromocion).subscribe({
      next: () => {
        // se vuelve a pedir el detalle para ver el descuento aplicado
        this.tickets.detalle(t.id).subscribe({
          next: detalle => {
            this.aplicando.set(false);
            this.ticket.set(detalle);
            this.idPromocion.set(null);
            this.confirmando.set(false);     // el total ha cambiado: hay que confirmar de nuevo
            this.aviso.set('Promoción aplicada.');
          },
          error: fallo => {
            this.aplicando.set(false);
            this.error.set(mensajeError(fallo, 'No se ha podido recargar el ticket.'));
          }
        });
      },
      error: fallo => {
        this.aplicando.set(false);
        this.error.set(mensajeError(fallo, 'No se ha podido aplicar la promoción.'));
      }
    });
  }

  // cobro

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
        this.cargarPendientes();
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

  /** Deja la pantalla sin ticket y para el refresco */
  private limpiarTicket(): void {
    clearInterval(this.temporizadorImporte);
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
