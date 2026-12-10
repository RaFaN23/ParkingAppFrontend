
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { PlazaServicio } from '../../services/plazaServicio';
import { TarifaServicio } from '../../services/tarifaServicio';
import { PlazasLibresGrupo, Tarifa } from '../../models/api';
import { TIPOS_PLAZA } from '../../models/plaza';
import { etiquetaTipoPlaza, euros, fechaCorta, simboloTipoPlaza } from '../../util/formato';
import { calcularImporte } from '../../util/importe';
import { mensajeError } from '../../util/errores';

interface PlantaLibre {
  planta: number;
  total: number;
  tipos: { tipo: string; libres: number }[];
}

interface Ejemplo {
  etiqueta: string;
  minutos: number;
  importe: number;
}

/** Zona del abonado: plazas libres por planta y tipo (cada 10 s) y tarifa vigente. */
@Component({
  selector: 'app-disponibilidad',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './disponibilidad.html',
  styleUrl: './disponibilidad.css'
})
export class Disponibilidad implements OnInit, OnDestroy {

  private plazas = inject(PlazaServicio);
  private tarifas = inject(TarifaServicio);

  readonly tipos = TIPOS_PLAZA;
  readonly etiquetaTipo = etiquetaTipoPlaza;
  readonly simbolo = simboloTipoPlaza;
  readonly euros = euros;
  readonly fechaCorta = fechaCorta;

  /** Filtro por tipo ('' = todos); viaja como parámetro de la URL */
  tipo = signal('');

  private temporizador?: ReturnType<typeof setInterval>;

  grupos = signal<PlazasLibresGrupo[]>([]);
  tarifa = signal<Tarifa | null>(null);
  cargando = signal(true);
  error = signal('');
  errorTarifa = signal('');
  actualizado = signal<Date | null>(null);

  /** Plantas numeradas en negativo (-1, -2...): la más cercana a la calle primero */
  plantas = computed<PlantaLibre[]>(() => {
    const porPlanta = new Map<number, PlantaLibre>();

    for (const g of this.grupos()) {
      const planta = porPlanta.get(g.planta) ?? { planta: g.planta, total: 0, tipos: [] };
      planta.total += g.plazasLibres;
      planta.tipos.push({ tipo: g.tipo, libres: g.plazasLibres });
      porPlanta.set(g.planta, planta);
    }

    return [...porPlanta.values()]
      .map(p => ({ ...p, tipos: p.tipos.sort((a, b) => this.tipos.indexOf(a.tipo) - this.tipos.indexOf(b.tipo)) }))
      .sort((a, b) => b.planta - a.planta);
  });

  totalLibres = computed(() => this.grupos().reduce((suma, g) => suma + g.plazasLibres, 0));

  plantasConHueco = computed(() => this.plantas().filter(p => p.total > 0).length);

  /** Coste de estancias de ejemplo con la tarifa vigente */
  ejemplos = computed<Ejemplo[]>(() => {
    const t = this.tarifa();
    if (!t) {
      return [];
    }
    return [
      { etiqueta: '30 minutos', minutos: 30 },
      { etiqueta: '1 hora', minutos: 60 },
      { etiqueta: '3 horas', minutos: 180 },
      { etiqueta: '1 día completo', minutos: 1440 }
    ].map(e => ({
      ...e,
      importe: calcularImporte(e.minutos, 0, t.minCortesia, t.precioPorMin, t.topeMaximo)
    }));
  });

  ngOnInit(): void {
    this.cargar();
    this.temporizador = setInterval(() => this.cargar(), 10000);

    // La tarifa cambia muy de vez en cuando: basta con pedirla una vez
    this.tarifas.vigente().subscribe({
      next: tarifa => this.tarifa.set(tarifa),
      error: fallo => this.errorTarifa.set(mensajeError(fallo, 'No se ha podido consultar la tarifa vigente.'))
    });
  }

  ngOnDestroy(): void {
    clearInterval(this.temporizador);
  }

  /** Pide la disponibilidad (con el filtro de tipo como parámetro de la URL). */
  cargar(): void {
    this.plazas.disponibilidad(undefined, this.tipo() || undefined).subscribe({
      next: grupos => {
        this.grupos.set(grupos);
        this.actualizado.set(new Date());
        this.error.set('');
        this.cargando.set(false);
      },
      error: fallo => {
        this.error.set(mensajeError(fallo, 'No se ha podido consultar la disponibilidad.'));
        this.cargando.set(false);
      }
    });
  }

  cambiarTipo(tipo: string): void {
    this.tipo.set(tipo);
    this.cargar();
  }

  /** Ancho de la barra respecto a la planta con más hueco */
  anchoBarra(planta: PlantaLibre): number {
    const maximo = Math.max(1, ...this.plantas().map(p => p.total));
    return Math.round(planta.total / maximo * 100);
  }
}
