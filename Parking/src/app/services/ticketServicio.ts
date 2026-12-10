import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EntradaRespuesta, RespuestaTickets, SalidaRespuesta } from '../models/ticket';

@Injectable({ providedIn: 'root' })
export class TicketServicio {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api/v1/tickets';

  listarTickets(filtros: {
    estado?: string;
    matricula?: string;
    page?: number;
    size?: number;
  } = {}): Observable<RespuestaTickets> {
    let params = new HttpParams()
      .set('page', filtros.page ?? 0)
      .set('size', filtros.size ?? 20)
      .set('sort', 'horaEntrada,desc');

    if (filtros.estado) params = params.set('estado', filtros.estado);
    if (filtros.matricula) params = params.set('matricula', filtros.matricula);

    return this.http.get<RespuestaTickets>(this.apiUrl, { params });
  }

  registrarEntrada(datos: { matricula: string; tipoPlaza: string }): Observable<EntradaRespuesta> {
    return this.http.post<EntradaRespuesta>(this.apiUrl + '/entrada', datos);
  }

  pagarTicket(datos: { matricula: string }): Observable<SalidaRespuesta> {
    return this.http.post<SalidaRespuesta>(this.apiUrl + '/pagar', datos);
  }

  aplicarDescuento(idTicket: number, idPromocion: number): Observable<{
    ticketId: number;
    promocionId: number;
    promocionNombre: string;
    minutosAplicados: number;
    totalMinutos: number;
    fechaAplicacion: string;
  }> {
    return this.http.post<{
      ticketId: number;
      promocionId: number;
      promocionNombre: string;
      minutosAplicados: number;
      totalMinutos: number;
      fechaAplicacion: string;
    }>(this.apiUrl + '/' + idTicket + '/descuentos', { idPromocion });
  }
}
