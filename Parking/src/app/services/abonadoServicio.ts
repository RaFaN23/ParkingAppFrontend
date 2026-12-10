
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API, AbonadoListado, NuevoAbonado } from '../models/api';

@Injectable({
  providedIn: 'root'
})
export class AbonadoServicio {

  private http = inject(HttpClient);

  private apiUrl = API + '/abonados';

  listar(): Observable<AbonadoListado[]> {
    return this.http.get<AbonadoListado[]>(this.apiUrl);
  }

  crear(datos: NuevoAbonado): Observable<unknown> {
    return this.http.post(this.apiUrl, {
      ...datos,
      matricula: datos.matricula.trim().toUpperCase()
    });
  }
}
