
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API, OcupacionPlanta, RecaudacionDia } from '../models/api';

@Injectable({
  providedIn: 'root'
})
export class InformeServicio {

  private http = inject(HttpClient);

  private apiUrl = API + '/informes';

  recaudacion(desde: string, hasta: string): Observable<RecaudacionDia[]> {
    const params = new HttpParams().set('desde', desde).set('hasta', hasta);
    return this.http.get<RecaudacionDia[]>(this.apiUrl + '/recaudacion', { params });
  }

  ocupacion(): Observable<OcupacionPlanta[]> {
    return this.http.get<OcupacionPlanta[]>(this.apiUrl + '/ocupacion');
  }
}
