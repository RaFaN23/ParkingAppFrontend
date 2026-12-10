
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { skip } from 'rxjs';

import { PlazaServicio } from '../../services/plazaServicio';
import { TarifaServicio } from '../../services/tarifaServicio';
import { PlazasLibresGrupo, Tarifa } from '../../models/api';
import { TIPOS_PLAZA } from '../../models/plaza';
import { etiquetaTipoPlaza, euros, fechaCorta, simboloTipoPlaza } from '../../util/formato';
import { calcularImporte } from '../../util/importe';
import { mensajeError } from '../../util/errores';
import { sondeo } from '../../util/sondeo';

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

/**
 * Zona del abonado: plazas libres por planta y tipo (se actualiza sola cada 10 s)
 * y tarifa vigente. Las dos consultas son públicas en el backend.
 */
@Component({
  selector: 'app-disponibilidad',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './disponibilidad.html',
  styleUrl: './disponibilidad.css'
})
export class Disponibilidad {

  private plazas = inject(PlazaServicio);
  private tarifas = inject(TarifaServicio);

  readonly tipos = TIPOS_PLAZA;
  readonly etiquetaTipo = etiquetaTipoPlaza;
  readonly simbolo = simboloTipoPlaza;
  readonly euros = euros;
  readonly fechaCorta = fechaCorta;

  /** Filtro por tipo de plaza ('' = todos). Viaja al backend como parámetro de la URL. */
  tipo = signal('');

  grupos = signal<PlazasLibresGrupo[]>([]);
  tarifa = signal<Tarifa | null>(null);
  cargando = signal(true);
  error = signal('');
  errorTarifa = signal('');
  actualizado = signal<Date | null>(null);

  /** Las plantas del parking se numeran en negativo (-1, -2, -3): la más cercana a la calle primero */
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

  /** Cuánto costaría una estancia de ejemplo con la tarifa vigente */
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

  constructor() {

    // La disponibilidad se vuelve a pedir cada 10 s. Si el abonado cambia el filtro, se pide al momento.
    // skip(1): toObservable emite el valor inicial, y esa primera consulta ya la hace el propio sondeo.
    sondeo(10000, () => this.plazas.disponibilidad(undefined, this.tipo() || undefined), {
      disparador: toObservable(this.tipo).pipe(skip(1)),
      alError: fallo => {
        this.error.set(mensajeError(fallo, 'No se ha podido consultar la disponibilidad.'));
        this.cargando.set(false);
      }
    }).pipe(takeUntilDestroyed()).subscribe(grupos => {
      this.grupos.set(grupos);
      this.actualizado.set(new Date());
      this.error.set('');
      this.cargando.set(false);
    });

    // La tarifa cambia muy de vez en cuando: basta con pedirla una vez
    this.tarifas.vigente().subscribe({
      next: tarifa => this.tarifa.set(tarifa),
      error: fallo => this.errorTarifa.set(mensajeError(fallo, 'No se ha podido consultar la tarifa vigente.'))
    });
  }

  /** Porcentaje de la barra de cada planta respecto a la planta con más hueco */
  anchoBarra(planta: PlantaLibre): number {
    const maximo = Math.max(1, ...this.plantas().map(p => p.total));
    return Math.round(planta.total / maximo * 100);
  }
}
