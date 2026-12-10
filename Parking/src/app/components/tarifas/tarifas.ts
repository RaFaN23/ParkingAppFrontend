import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { TarifaServicio } from '../../services/tarifaServicio';
import { Tarifa } from '../../models/tarifa';

@Component({
  selector: 'app-tarifas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tarifas.html',
  styleUrl: './tarifas.css'
})
export class Tarifas implements OnInit {
  private servicio = inject(TarifaServicio);
  tarifas: Tarifa[] = [];
  minCortesia = 30;
  precioPorMin = 0.05;
  topeMaximo = 20;
  fechaAplica = '';
  cargando = false;
  guardando = false;
  error = '';
  mensaje = '';
  pagina = 1;
  porPagina = 8;

  get tarifasVisibles(): Tarifa[] {
    const inicio = (this.pagina - 1) * this.porPagina;
    return this.tarifas.slice(inicio, inicio + this.porPagina);
  }

  get totalPaginas(): number {
    return Math.max(1, Math.ceil(this.tarifas.length / this.porPagina));
  }

  cambiarPagina(numero: number): void {
    if (numero >= 1 && numero <= this.totalPaginas) this.pagina = numero;
  }

  paginas(): number[] {
    return Array.from({ length: this.totalPaginas }, (_, indice) => indice + 1);
  }

  ngOnInit(): void {
    this.fechaAplica = new Date().toISOString().slice(0, 10);
    this.cargar();
  }

  cargar(): void {
    this.error = '';
    this.cargando = true;
    this.servicio.listar().subscribe({
      next: datos => { this.tarifas = datos ?? []; this.pagina = Math.min(this.pagina, this.totalPaginas); this.cargando = false; },
      error: (fallo: HttpErrorResponse) => { this.error = fallo.status === 403 ? 'Tu usuario no tiene permisos para consultar las tarifas.' : (fallo.error?.detail ?? fallo.error?.message ?? 'No se han podido cargar las tarifas.'); this.cargando = false; }
    });
  }

  crear(): void {
    this.error = '';
    this.mensaje = '';
    if (this.minCortesia < 0 || this.precioPorMin < 0 || this.topeMaximo <= 0 || !this.fechaAplica) {
      this.error = 'Revisa los valores. El tope máximo debe ser mayor que cero.';
      return;
    }
    this.guardando = true;
    this.servicio.crear({
      minCortesia: Number(this.minCortesia),
      precioPorMin: Number(this.precioPorMin),
      topeMaximo: Number(this.topeMaximo),
      fechaAplica: this.fechaAplica
    }).subscribe({
      next: () => {
        this.mensaje = 'La nueva tarifa se ha guardado correctamente.';
        this.guardando = false;
        this.cargar();
      },
      error: (fallo: HttpErrorResponse) => {
        this.error = fallo.error?.detail ?? fallo.error?.message ?? 'No se ha podido guardar la tarifa.';
        this.guardando = false;
      }
    });
  }
}
