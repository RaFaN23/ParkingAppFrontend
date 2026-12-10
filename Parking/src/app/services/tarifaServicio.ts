import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { NuevaTarifa, Tarifa } from '../models/tarifa';

@Injectable({ providedIn: 'root' })
export class TarifaServicio {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api/v1/tarifas';

  listar(): Observable<Tarifa[]> {
    return this.http.get<Tarifa[]>(this.apiUrl);
  }

  crear(datos: NuevaTarifa): Observable<unknown> {
    return this.http.post(this.apiUrl, datos);
  }
}
