
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API, Promocion } from '../models/api';

@Injectable({
  providedIn: 'root'
})
export class PromocionServicio {

  private http = inject(HttpClient);

  listar(): Observable<Promocion[]> {
    return this.http.get<Promocion[]>(API + '/promociones');
  }
}
