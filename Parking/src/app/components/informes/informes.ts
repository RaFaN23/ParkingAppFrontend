import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { InformeServicio } from '../../services/informeServicio';
import { OcupacionPlanta, RecaudacionDia } from '../../models/api';
import {
  aIsoFecha, descargarCsv, duracion, euros, eurosCortos, fechaCorta, fechaDesdeIso, finDelDia, inicioDelDia
} from '../../util/formato';
import { mensajeError } from '../../util/errores';
import { Icono } from '../compartido/icono';

interface Semana {
  inicio: string;
  tickets: number;
  total: number;
}

@Component({
  selector: 'app-informes',
  standalone: true,
  imports: [FormsModule, Icono],
  templateUrl: './informes.html',
  styleUrl: './informes.css'
})
export class Informes implements OnInit {

  private servicio = inject(InformeServicio);

  readonly euros = euros;
  readonly eurosCortos = eurosCortos;
  readonly fechaCorta = fechaCorta;
  readonly duracion = duracion;
  readonly Math = Math;

  desde = signal('');
  hasta = signal('');

  dias = signal<RecaudacionDia[]>([]);
  plantas = signal<OcupacionPlanta[]>([]);
  cargando = signal(true);
  error = signal('');

  ingresos = computed(() => this.dias().reduce((s, d) => s + Number(d.recaudacion), 0));
  tickets = computed(() => this.dias().reduce((s, d) => s + Number(d.numTickets), 0));
  ticketMedio = computed(() => (this.tickets() ? this.ingresos() / this.tickets() : 0));

  maximo = computed(() => Math.max(1, ...this.dias().map(d => Number(d.recaudacion))));

  plazasTotales = computed(() => this.plantas().reduce((s, p) => s + Number(p.totalPlazas), 0));
  plazasOcupadas = computed(() => this.plantas().reduce((s, p) => s + Number(p.plazasOcupadas), 0));
  ocupacionGlobal = computed(() =>
    this.plazasTotales() ? Math.round((this.plazasOcupadas() / this.plazasTotales()) * 100) : 0
  );

  // Resumen por semanas (lunes como primer día)
  semanas = computed<Semana[]>(() => {
    const mapa = new Map<string, Semana>();
    for (const d of this.dias()) {
      const fecha = fechaDesdeIso(d.dia);
      const retraso = (fecha.getDay() + 6) % 7;
      fecha.setDate(fecha.getDate() - retraso);
      const clave = aIsoFecha(fecha);
      const s = mapa.get(clave) ?? { inicio: clave, tickets: 0, total: 0 };
      s.tickets += Number(d.numTickets);
      s.total += Number(d.recaudacion);
      mapa.set(clave, s);
    }
    return [...mapa.values()].sort((a, b) => a.inicio.localeCompare(b.inicio));
  });

  ngOnInit(): void {
    const hoy = new Date();
    const inicio = new Date();
    inicio.setDate(hoy.getDate() - 29);
    this.desde.set(aIsoFecha(inicio));
    this.hasta.set(aIsoFecha(hoy));
    this.cargar();
  }

  cargar(): void {
    if (!this.desde() || !this.hasta() || this.desde() > this.hasta()) {
      this.error.set('El rango de fechas no es válido.');
      return;
    }

    this.cargando.set(true);
    this.error.set('');

    forkJoin({
      dias: this.servicio.recaudacion(
        inicioDelDia(fechaDesdeIso(this.desde())),
        finDelDia(fechaDesdeIso(this.hasta()))
      ),
      plantas: this.servicio.ocupacion()
    }).subscribe({
      next: r => {
        this.dias.set(r.dias);
        this.plantas.set(r.plantas);
        this.cargando.set(false);
      },
      error: fallo => {
        this.error.set(mensajeError(fallo, 'No se ha podido cargar el informe.'));
        this.cargando.set(false);
      }
    });
  }

  alturaBarra(d: RecaudacionDia): number {
    return Math.max(3, (Number(d.recaudacion) / this.maximo()) * 100);
  }

  exportar(): void {
    descargarCsv(
      `recaudacion_${this.desde()}_${this.hasta()}.csv`,
      ['Día', 'Tickets cobrados', 'Recaudación'],
      this.dias().map(d => [d.dia, d.numTickets, Number(d.recaudacion)])
    );
  }
}
