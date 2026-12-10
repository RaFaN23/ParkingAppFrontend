import { Component, OnInit, computed, inject, signal } from '@angular/core';

import { PromocionServicio } from '../../services/promocionServicio';
import { Promocion } from '../../models/api';
import { capitalizar, duracion } from '../../util/formato';
import { mensajeError } from '../../util/errores';

@Component({
  selector: 'app-promociones',
  standalone: true,
  templateUrl: './promociones.html',
  styleUrl: './promociones.css'
})
export class Promociones implements OnInit {

  private servicio = inject(PromocionServicio);

  readonly capitalizar = capitalizar;
  readonly duracion = duracion;

  todas = signal<Promocion[]>([]);
  cargando = signal(true);
  error = signal('');
  pestana = signal('');

  tipos = computed(() => [...new Set(this.todas().map(p => p.tipo))].sort());

  visibles = computed(() =>
    this.pestana() ? this.todas().filter(p => p.tipo === this.pestana()) : this.todas()
  );

  mayor = computed(() => Math.max(0, ...this.todas().map(p => p.minDescuento)));
  media = computed(() => {
    const lista = this.todas();
    return lista.length ? Math.round(lista.reduce((s, p) => s + p.minDescuento, 0) / lista.length) : 0;
  });

  ngOnInit(): void {
    this.servicio.listar().subscribe({
      next: lista => {
        this.todas.set(lista);
        this.cargando.set(false);
      },
      error: fallo => {
        this.error.set(mensajeError(fallo, 'No se han podido cargar las promociones.'));
        this.cargando.set(false);
      }
    });
  }

  // Color estable por tipo (según su posición en la lista de tipos)
  color(tipo: string): string {
    const colores = ['verde', 'azul', 'ambar', 'gris'];
    const i = this.tipos().indexOf(tipo);
    return colores[(i < 0 ? 0 : i) % colores.length];
  }

  cuantas(tipo: string): number {
    return this.todas().filter(p => p.tipo === tipo).length;
  }
}
