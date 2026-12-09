
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';

import { PlazaServicio } from '../../services/plazaServicio';
import { Plaza } from '../../models/plaza';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit {

  plazas: Plaza[] = [];

  totalPlazas = 0;
  plazasOcupadas = 0;
  plazasLibres = 0;
  plazasBloqueadas = 0;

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
    this.plazaServicio.obtenerPlazas().subscribe({

      next: (respuesta) => {

        this.plazas = respuesta.content;

        this.totalPlazas = this.plazas.length;

        this.plazasOcupadas = this.plazas.filter(
          plaza => plaza.estado === 'ocupada'
        ).length;

        this.plazasLibres = this.plazas.filter(
          plaza => plaza.estado === 'libre'
        ).length;

        this.plazasBloqueadas = this.plazas.filter(
          plaza => plaza.estado === 'bloqueada'
        ).length;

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
}
