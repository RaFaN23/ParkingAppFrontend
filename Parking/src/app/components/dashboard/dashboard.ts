
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { PlazaServicio } from '../../services/plazaServicio';
import { InformeServicio } from '../../services/informeServicio';
import { TicketServicio } from '../../services/ticketServicio';
import { Plaza } from '../../models/plaza';
import { OcupacionPlanta } from '../../models/api';
import { capitalizar, euros, fechaHora, finDelDia, inicioDelDia } from '../../util/formato';
import { mensajeError } from '../../util/errores';
import { Icono } from '../compartido/icono';

interface Movimiento {
  matricula: string;
  tipo: 'Entrada' | 'Salida';
  hora: string;
  plaza: number;
  estado: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, Icono],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit {

  private plazaServicio = inject(PlazaServicio);
  private informes = inject(InformeServicio);
  private tickets = inject(TicketServicio);

  readonly euros = euros;
  readonly fechaHora = fechaHora;

  plazas = signal<Plaza[]>([]);
  ocupacion = signal<OcupacionPlanta[]>([]);
  ingresosHoy = signal(0);
  entradasHoy = signal(0);
  movimientos = signal<Movimiento[]>([]);

  cargando = signal(true);
  error = signal('');

  total = computed(() => this.plazas().length);
  ocupadas = computed(() => this.plazas().filter(p => p.estado === 'ocupada').length);
  libres = computed(() => this.plazas().filter(p => p.estado === 'libre').length);
  bloqueadas = computed(() => this.plazas().filter(p => p.estado === 'bloqueada').length);
  porcentaje = computed(() => this.total() > 0 ? Math.round(this.ocupadas() / this.total() * 100) : 0);

  fechaLarga = capitalizar(new Date().toLocaleDateString('es-ES', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  }));

  ngOnInit(): void {
    this.cargar();
  }

  parte(cantidad: number): number {
    return this.total() > 0 ? cantidad / this.total() * 100 : 0;
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');

    forkJoin({
      plazas: this.plazaServicio.obtenerPlazas(),
      ocupacion: this.informes.ocupacion(),
      recaudacion: this.informes.recaudacion(inicioDelDia(), finDelDia()),
      entradas: this.tickets.listar({ desde: inicioDelDia(), size: 1 }),
      recientes: this.tickets.listar({ size: 12 })
    }).subscribe({
      next: datos => {
        this.plazas.set(datos.plazas.content);
        this.ocupacion.set([...datos.ocupacion].sort((a, b) => b.planta - a.planta));
        this.ingresosHoy.set(datos.recaudacion.reduce((suma, dia) => suma + dia.recaudacion, 0));
        this.entradasHoy.set(datos.entradas.totalElements);

        // Cada ticket genera una entrada y, si está pagado, también una salida
        const lista: Movimiento[] = [];
        for (const t of datos.recientes.content) {
          lista.push({ matricula: t.matricula, tipo: 'Entrada', hora: t.horaEntrada, plaza: t.numeroPlaza, estado: t.estado });
          if (t.horaSalida) {
            lista.push({ matricula: t.matricula, tipo: 'Salida', hora: t.horaSalida, plaza: t.numeroPlaza, estado: t.estado });
          }
        }
        lista.sort((a, b) => b.hora.localeCompare(a.hora));
        this.movimientos.set(lista.slice(0, 6));

        this.cargando.set(false);
      },
      error: fallo => {
        this.error.set(mensajeError(fallo, 'No se han podido cargar los datos del parking.'));
        this.cargando.set(false);
      }
    });
  }
}
