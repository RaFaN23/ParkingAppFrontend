import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { OcupacionPlanta, RecaudacionDia } from '../models/informe';

@Injectable({ providedIn: 'root' })
export class InformeServicio {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api/v1/informes';

  obtenerRecaudacion(): Observable<RecaudacionDia[]> {
    return this.http.get<RecaudacionDia[]>(this.apiUrl + '/recaudacion');
  }

  obtenerOcupacion(): Observable<OcupacionPlanta[]> {
    return this.http.get<OcupacionPlanta[]>(this.apiUrl + '/ocupacion');
  }
}
