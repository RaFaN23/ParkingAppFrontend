import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { TicketServicio } from '../../services/ticketServicio';
import { SalidaRespuesta } from '../../models/ticket';

@Component({
  selector: 'app-salidas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './salidas.html',
  styleUrl: './salidas.css'
})
export class Salidas {
  private servicio = inject(TicketServicio);
  matricula = '';
  cargando = false;
  error = '';
  resultado: SalidaRespuesta | null = null;

  pagar(): void {
    this.error = '';
    this.resultado = null;
    const matricula = this.matricula.trim().toUpperCase();
    if (!/^[0-9]{4}[BCDFGHJKLMNPRSTVWXYZ]{3}$/.test(matricula)) {
      this.error = 'Introduce una matrícula válida, por ejemplo 1234BCD.';
      return;
    }
    this.cargando = true;
    this.servicio.pagarTicket({ matricula }).subscribe({
      next: respuesta => {
        this.resultado = respuesta;
        this.matricula = '';
        this.cargando = false;
      },
      error: (fallo: HttpErrorResponse) => {
        this.error = fallo.error?.detail ?? fallo.error?.message ?? 'No se ha podido registrar la salida.';
        this.cargando = false;
      }
    });
  }
}
