import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AbonadoServicio } from '../../services/abonadoServicio';
import { Abonado } from '../../models/abonado';

@Component({
  selector: 'app-abonados',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './abonados.html',
  styleUrl: './abonados.css'
})
export class Abonados implements OnInit {
  private servicio = inject(AbonadoServicio);
  abonados: Abonado[] = [];
  matricula = '';
  fechaIni = '';
  fechaFin = '';
  hoy = new Date().toISOString().slice(0, 10);
  cargando = false;
  guardando = false;
  error = '';
  mensaje = '';
  pagina = 1;
  porPagina = 8;

  get abonadosVisibles(): Abonado[] {
    const inicio = (this.pagina - 1) * this.porPagina;
    return this.abonados.slice(inicio, inicio + this.porPagina);
  }

  get totalPaginas(): number {
    return Math.max(1, Math.ceil(this.abonados.length / this.porPagina));
  }

  cambiarPagina(numero: number): void {
    if (numero >= 1 && numero <= this.totalPaginas) this.pagina = numero;
  }

  paginas(): number[] {
    return Array.from({ length: this.totalPaginas }, (_, indice) => indice + 1);
  }

  ngOnInit(): void {
    this.fechaIni = new Date().toISOString().slice(0, 10);
    this.fechaFin = this.fechaIni;
    this.cargar();
  }

  cargar(): void {
    this.error = '';
    this.cargando = true;
    this.servicio.listar().subscribe({
      next: datos => { this.abonados = datos ?? []; this.pagina = Math.min(this.pagina, this.totalPaginas); this.cargando = false; },
      error: (fallo: HttpErrorResponse) => {
        this.cargando = false;
        if (fallo.status === 404) this.error = 'El backend todavía no tiene disponible el listado de abonados.';
        else this.error = 'No se ha podido cargar el listado de abonados.';
      }
    });
  }

  crear(): void {
    this.error = '';
    this.mensaje = '';
    const matricula = this.matricula.trim().toUpperCase();
    if (!/^[0-9]{4}[BCDFGHJKLMNPRSTVWXYZ]{3}$/.test(matricula)) {
      this.error = 'Introduce una matrícula válida, por ejemplo 1234BCD.';
      return;
    }
    if (!this.fechaIni || !this.fechaFin || this.fechaIni > this.fechaFin) {
      this.error = 'La fecha de inicio no puede ser posterior a la fecha de fin.';
      return;
    }
    this.guardando = true;
    this.servicio.crear({ matricula, fechaIni: this.fechaIni, fechaFin: this.fechaFin }).subscribe({
      next: nuevo => {
        this.mensaje = 'El abono se ha creado correctamente.';
        this.matricula = '';
        this.guardando = false;
        this.abonados = [nuevo, ...this.abonados.filter(a => a.id !== nuevo.id)];
        this.pagina = 1;
        this.cargar();
      },
      error: (fallo: HttpErrorResponse) => {
        this.error = fallo.error?.detail ?? fallo.error?.message ?? 'No se ha podido crear el abono.';
        this.guardando = false;
      }
    });
  }
}
