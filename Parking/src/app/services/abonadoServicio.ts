import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Abonado, NuevoAbonado } from '../models/abonado';

@Injectable({ providedIn: 'root' })
export class AbonadoServicio {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api/v1/abonados';

  listar(): Observable<Abonado[]> {
    return this.http.get<Abonado[]>(this.apiUrl);
  }

  crear(datos: NuevoAbonado): Observable<Abonado> {
    return this.http.post<Abonado>(this.apiUrl, datos);
  }
}
