
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';

import { PlazaServicio } from '../../services/plazaServicio';
import { Plaza } from '../../models/plaza';

@Component({
  selector: 'app-mapa-plazas',
  standalone: true,
  templateUrl: './mapaPlazas.html',
  styleUrl: './mapaPlazas.css'
})
export class MapaPlazas implements OnInit {

  plazas: Plaza[] = [];
  plazasPlanta: Plaza[] = [];

  plantaSeleccionada = -1;
  plazaSeleccionada: Plaza | null = null;

  cargando = true;
  error = '';

  constructor(
    private plazaServicio: PlazaServicio,
    private detector: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.obtenerPlazas();
  }

  obtenerPlazas(): void {

    this.plazaServicio.obtenerPlazasParaMapa().subscribe({

      next: (respuesta) => {

        this.plazas = respuesta.content;

        this.cambiarPlanta(-1);

        this.cargando = false;
        this.detector.markForCheck();
      },

      error: () => {

        this.error = 'No se han podido cargar las plazas del parking.';
        this.cargando = false;

        this.detector.markForCheck();
      }

    });
  }

  cambiarPlanta(planta: number): void {

    this.plantaSeleccionada = planta;

    this.plazasPlanta = this.plazas
      .filter(plaza => plaza.planta === planta)
      .sort((a, b) => a.numero - b.numero);

    this.plazaSeleccionada = this.plazasPlanta.length > 0
      ? this.plazasPlanta[0]
      : null;
  }

  seleccionarPlaza(plaza: Plaza): void {
    this.plazaSeleccionada = plaza;
  }

}
