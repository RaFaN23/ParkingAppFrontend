
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { RespuestaPlazas } from '../models/plaza';

@Injectable({
  providedIn: 'root'
})
export class PlazaServicio {

  private apiUrl = 'http://localhost:8080/api/v1/plazas';

  constructor(private http: HttpClient) {}

  obtenerPlazas(): Observable<RespuestaPlazas> {
    return this.http.get<RespuestaPlazas>(
      this.apiUrl + '?page=0&size=100'
    );
  }

  obtenerPlazasParaMapa(): Observable<RespuestaPlazas> {
    return this.http.get<RespuestaPlazas>(
      this.apiUrl + '?page=0&size=100'
    );
  }
}
