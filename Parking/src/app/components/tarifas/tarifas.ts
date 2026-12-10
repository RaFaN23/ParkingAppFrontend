import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TarifaServicio } from '../../services/tarifaServicio';
import { Tarifa } from '../../models/api';
import { aIsoFecha, euros, fechaCorta } from '../../util/formato';
import { mensajeError } from '../../util/errores';
import { Icono } from '../compartido/icono';
import { Modal } from '../compartido/modal';

type Situacion = 'vigente' | 'programada' | 'anterior';

interface FilaTarifa extends Tarifa {
  situacion: Situacion;
}

@Component({
  selector: 'app-tarifas',
  standalone: true,
  imports: [FormsModule, Icono, Modal],
  templateUrl: './tarifas.html',
  styleUrl: './tarifas.css'
})
export class Tarifas implements OnInit {

  private servicio = inject(TarifaServicio);

  readonly euros = euros;
  readonly fechaCorta = fechaCorta;

  todas = signal<Tarifa[]>([]);
  cargando = signal(true);
  error = signal('');
  aviso = signal('');

  // Cada tarifa se clasifica según la fecha de hoy: la vigente es la más reciente ya aplicada
  filas = computed<FilaTarifa[]>(() => {
    const hoy = aIsoFecha(new Date());
    const ordenadas = [...this.todas()].sort((a, b) => b.fechaAplica.localeCompare(a.fechaAplica));
    const idVigente = ordenadas.find(t => t.fechaAplica <= hoy)?.idTarifa;
    return ordenadas.map(t => ({
      ...t,
      situacion: t.idTarifa === idVigente ? 'vigente' : (t.fechaAplica > hoy ? 'programada' : 'anterior')
    }));
  });

  vigente = computed(() => this.filas().find(f => f.situacion === 'vigente') ?? null);
  proxima = computed(() => {
    const programadas = this.filas().filter(f => f.situacion === 'programada');
    return programadas.length ? programadas[programadas.length - 1] : null;
  });
  anterior = computed(() => this.filas().find(f => f.situacion === 'anterior') ?? null);

  // Modal "nueva tarifa"
  modalAbierto = signal(false);
  guardando = signal(false);
  errorModal = signal('');
  minCortesia = signal<number | null>(15);
  precioPorMin = signal<number | null>(null);
  topeMaximo = signal<number | null>(null);
  fechaAplica = signal(aIsoFecha(new Date()));

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.servicio.listar().subscribe({
      next: lista => {
        this.todas.set(lista);
        this.cargando.set(false);
      },
      error: fallo => {
        this.error.set(mensajeError(fallo, 'No se han podido cargar las tarifas.'));
        this.cargando.set(false);
      }
    });
  }

  porHora(t: Tarifa): number {
    return t.precioPorMin * 60;
  }

  etiqueta(s: Situacion): string {
    return s === 'vigente' ? 'Vigente' : s === 'programada' ? 'Programada' : 'Anterior';
  }

  clase(s: Situacion): string {
    return s === 'vigente' ? 'insignia-verde' : s === 'programada' ? 'insignia-azul' : 'insignia-gris';
  }

  abrirModal(): void {
    const v = this.vigente();
    this.minCortesia.set(v ? v.minCortesia : 15);
    this.precioPorMin.set(v ? v.precioPorMin : null);
    this.topeMaximo.set(v ? v.topeMaximo : null);
    this.fechaAplica.set(aIsoFecha(new Date()));
    this.errorModal.set('');
    this.modalAbierto.set(true);
  }

  guardar(): void {
    const cortesia = this.minCortesia();
    const precio = this.precioPorMin();
    const tope = this.topeMaximo();

    if (cortesia === null || precio === null || tope === null || !this.fechaAplica()) {
      this.errorModal.set('Rellena todos los campos.');
      return;
    }
    if (cortesia < 0 || precio < 0 || tope <= 0) {
      this.errorModal.set('Los valores no pueden ser negativos y el tope debe ser mayor que cero.');
      return;
    }

    this.guardando.set(true);
    this.errorModal.set('');
    this.servicio.crear({
      minCortesia: cortesia,
      precioPorMin: precio,
      topeMaximo: tope,
      fechaAplica: this.fechaAplica()
    }).subscribe({
      next: () => {
        this.guardando.set(false);
        this.modalAbierto.set(false);
        this.aviso.set('Tarifa creada correctamente.');
        this.cargar();
      },
      error: fallo => {
        this.guardando.set(false);
        this.errorModal.set(mensajeError(fallo, 'No se ha podido crear la tarifa.'));
      }
    });
  }
}
