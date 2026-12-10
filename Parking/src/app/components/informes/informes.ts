import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { InformeServicio } from '../../services/informeServicio';
import { OcupacionPlanta, RecaudacionDia } from '../../models/informe';

@Component({
  selector: 'app-informes',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './informes.html',
  styleUrl: './informes.css'
})
export class Informes implements OnInit {
  private servicio = inject(InformeServicio);

  recaudacion: RecaudacionDia[] = [];
  ocupacion: OcupacionPlanta[] = [];
  cargando = false;
  error = '';

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.error = '';

    forkJoin({
      recaudacion: this.servicio.obtenerRecaudacion().pipe(
        catchError(fallo => of({ fallo }))
      ),
      ocupacion: this.servicio.obtenerOcupacion().pipe(
        catchError(fallo => of({ fallo }))
      )
    }).subscribe({
      next: resultado => {
        if (Array.isArray(resultado.recaudacion)) {
          this.recaudacion = resultado.recaudacion;
        } else {
          this.recaudacion = [];
          this.error = this.mensajeError(resultado.recaudacion.fallo, 'recaudación');
        }

        if (Array.isArray(resultado.ocupacion)) {
          this.ocupacion = resultado.ocupacion;
        } else {
          this.ocupacion = [];
          const errorOcupacion = this.mensajeError(resultado.ocupacion.fallo, 'ocupación');
          this.error = this.error ? this.error + ' ' + errorOcupacion : errorOcupacion;
        }

        this.cargando = false;
      },
      error: () => {
        this.error = 'No se han podido cargar los informes. Comprueba que el servidor está iniciado.';
        this.cargando = false;
      }
    });
  }

  private mensajeError(fallo: any, apartado: string): string {
    if (fallo.status === 0) return 'No hay conexión con Spring Boot.';
    if (fallo.status === 401) return 'La sesión ha caducado. Vuelve a iniciar sesión.';
    if (fallo.status === 403) return 'Tu usuario no tiene permisos de ADMIN para consultar los informes.';
    return 'No se ha podido cargar ' + apartado + ' (HTTP ' + fallo.status + ').';
  }

  get totalRecaudado(): number {
    return this.recaudacion.reduce((total, dia) => total + Number(dia.recaudacion || 0), 0);
  }

  get totalTickets(): number {
    return this.recaudacion.reduce((total, dia) => total + Number(dia.numTickets || 0), 0);
  }

  anchoBarra(valor: number): number {
    const maximo = Math.max(...this.recaudacion.map(dia => Number(dia.recaudacion || 0)), 1);
    return Math.max(3, (Number(valor || 0) / maximo) * 100);
  }
}
