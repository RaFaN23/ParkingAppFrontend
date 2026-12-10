import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { TicketServicio } from '../../services/ticketServicio';
import { EntradaRespuesta } from '../../models/ticket';

@Component({
  selector: 'app-entradas',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './entradas.html',
  styleUrl: './entradas.css'
})
export class Entradas {
  private servicio = inject(TicketServicio);
  matricula = '';
  tipoPlaza = 'normal';
  cargando = false;
  error = '';
  resultado: EntradaRespuesta | null = null;

  registrar(): void {
    this.error = '';
    this.resultado = null;
    const matricula = this.matricula.trim().toUpperCase();
    if (!/^[0-9]{4}[BCDFGHJKLMNPRSTVWXYZ]{3}$/.test(matricula)) {
      this.error = 'Introduce una matrícula válida, por ejemplo 1234BCD.';
      return;
    }
    this.cargando = true;
    this.servicio.registrarEntrada({ matricula, tipoPlaza: this.tipoPlaza }).subscribe({
      next: respuesta => {
        this.resultado = respuesta;
        this.matricula = '';
        this.cargando = false;
      },
      error: (fallo: HttpErrorResponse) => {
        this.error = fallo.error?.detail ?? fallo.error?.message ?? 'No se ha podido registrar la entrada.';
        this.cargando = false;
      }
    });
  }
}
