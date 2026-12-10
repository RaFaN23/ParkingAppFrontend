
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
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

  // Pública: plazas libres agrupadas por planta y tipo (filtros opcionales por parámetros de la URL)
  disponibilidad(planta?: number, tipo?: string): Observable<PlazasLibresGrupo[]> {
    let params = new HttpParams();
    if (planta !== undefined) { params = params.set('planta', planta); }
    if (tipo) { params = params.set('tipo', tipo); }
    return this.http.get<PlazasLibresGrupo[]>(this.apiUrl + '/disponibilidad', { params });
  }

  // El backend devuelve un texto plano, no JSON
  cambiarEstado(id: number, estado: 'libre' | 'bloqueada'): Observable<string> {
    return this.http.patch(this.apiUrl + '/' + id + '/estado', { estado }, { responseType: 'text' });
  }
}
