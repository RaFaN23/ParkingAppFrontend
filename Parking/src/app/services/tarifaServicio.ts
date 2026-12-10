
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API, NuevaTarifa, Tarifa } from '../models/api';

@Injectable({
  providedIn: 'root'
})
export class TarifaServicio {

  private http = inject(HttpClient);

  private apiUrl = API + '/tarifas';

  vigente(): Observable<Tarifa> {
    return this.http.get<Tarifa>(this.apiUrl + '/vigente');
  }

  listar(): Observable<Tarifa[]> {
    return this.http.get<Tarifa[]>(this.apiUrl);
  }

  crear(datos: NuevaTarifa): Observable<unknown> {
    return this.http.post(this.apiUrl, datos);
  }
}
