import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Promocion } from '../models/promocion';

@Injectable({ providedIn: 'root' })
export class PromocionServicio {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8080/api/v1/promociones';

  listar(): Observable<Promocion[]> {
    return this.http.get<Promocion[]>(this.apiUrl);
  }
}
