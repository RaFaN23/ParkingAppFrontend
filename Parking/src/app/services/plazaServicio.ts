
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { RespuestaPlazas } from '../models/plaza';
import { API, PlazasLibresGrupo } from '../models/api';

@Injectable({
  providedIn: 'root'
})
export class PlazaServicio {

  private http = inject(HttpClient);

  private apiUrl = API + '/plazas';

  obtenerPlazas(): Observable<RespuestaPlazas> {
    return this.http.get<RespuestaPlazas>(this.apiUrl + '?page=0&size=200&sort=numero,asc');
  }

  obtenerPlazasParaMapa(): Observable<RespuestaPlazas> {
    return this.obtenerPlazas();
  }

  // Pública: plazas libres agrupadas por planta y tipo
  disponibilidad(): Observable<PlazasLibresGrupo[]> {
    return this.http.get<PlazasLibresGrupo[]>(this.apiUrl + '/disponibilidad');
  }

  // El backend devuelve un texto plano, no JSON
  cambiarEstado(id: number, estado: 'libre' | 'bloqueada'): Observable<string> {
    return this.http.patch(this.apiUrl + '/' + id + '/estado', { estado }, { responseType: 'text' });
  }
}
