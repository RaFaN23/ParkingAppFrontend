
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  API, EntradaTicketRespuesta, ImporteTicket, PagoTicketRespuesta,
  Pagina, TicketDetalle, TicketListado
} from '../models/api';

export interface FiltroTickets {
  estado?: string;
  matricula?: string;
  desde?: string;
  hasta?: string;
  page?: number;
  size?: number;
  sort?: string;
}

@Injectable({
  providedIn: 'root'
})
export class TicketServicio {

  private http = inject(HttpClient);

  private apiUrl = API + '/tickets';

  listar(filtro: FiltroTickets = {}): Observable<Pagina<TicketListado>> {
    let params = new HttpParams()
      .set('page', filtro.page ?? 0)
      .set('size', filtro.size ?? 10)
      .set('sort', filtro.sort ?? 'horaEntrada,desc');

    if (filtro.estado) { params = params.set('estado', filtro.estado); }
    if (filtro.matricula) { params = params.set('matricula', filtro.matricula.trim().toUpperCase()); }
    if (filtro.desde) { params = params.set('desde', filtro.desde); }
    if (filtro.hasta) { params = params.set('hasta', filtro.hasta); }

    return this.http.get<Pagina<TicketListado>>(this.apiUrl, { params });
  }

  detalle(id: number): Observable<TicketDetalle> {
    return this.http.get<TicketDetalle>(this.apiUrl + '/' + id);
  }

  importeActual(matricula: string): Observable<ImporteTicket> {
    return this.http.get<ImporteTicket>(this.apiUrl + '/' + matricula.trim().toUpperCase() + '/importe');
  }

  registrarEntrada(matricula: string, tipoPlaza: string): Observable<EntradaTicketRespuesta> {
    return this.http.post<EntradaTicketRespuesta>(this.apiUrl + '/entrada', {
      matricula: matricula.trim().toUpperCase(),
      tipoPlaza
    });
  }

  pagar(matricula: string): Observable<PagoTicketRespuesta> {
    return this.http.post<PagoTicketRespuesta>(this.apiUrl + '/pagar', {
      matricula: matricula.trim().toUpperCase()
    });
  }

  aplicarPromocion(idTicket: number, idPromocion: number): Observable<unknown> {
    return this.http.post(this.apiUrl + '/' + idTicket + '/descuentos', { idPromocion });
  }
}
