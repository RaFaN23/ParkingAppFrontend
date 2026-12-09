
import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { PeticionLogin, RespuestaLogin, UsuarioSesion } from '../models/auth';

const CLAVE_TOKEN = 'parking_token';

@Injectable({
  providedIn: 'root',
})
export class AuthServicio {
  private http = inject(HttpClient);
  private router = inject(Router);

  private apiUrl = 'http://localhost:8080/api/v1/auth';

  private token = signal<string | null>(this.leerTokenGuardado());

  sesionIniciada = computed(() => this.token() !== null);

  usuario = computed<UsuarioSesion | null>(() => {
    const contenido = this.decodificar(this.token());
    if (!contenido) {
      return null;
    }
    const nombre: string = contenido['nombre'] ?? contenido['sub'] ?? '';
    return {
      email: contenido['sub'] ?? '',
      nombre,
      rol: contenido['rol'] ?? '',
      iniciales: nombre
        .split(' ')
        .filter((parte) => parte.length > 0)
        .slice(0, 2)
        .map((parte) => parte[0].toUpperCase())
        .join(''),
    };
  });

  login(datos: PeticionLogin): Observable<RespuestaLogin> {
    return this.http.post<RespuestaLogin>(this.apiUrl + '/login', datos).pipe(
      tap((respuesta) => {
        localStorage.setItem(CLAVE_TOKEN, respuesta.token);
        this.token.set(respuesta.token);
      }),
    );
  }

  logout(): void {
    localStorage.removeItem(CLAVE_TOKEN);
    this.token.set(null);
    this.router.navigate(['/login']);
  }

  obtenerToken(): string | null {
    return this.token();
  }

  // Al arrancar, si el token guardado ya ha caducado se descarta
  private leerTokenGuardado(): string | null {
    const guardado = localStorage.getItem(CLAVE_TOKEN);
    const contenido = this.decodificar(guardado);
    if (!guardado || !contenido) {
      return null;
    }
    const caducado = typeof contenido['exp'] === 'number' && contenido['exp'] * 1000 < Date.now();
    if (caducado) {
      localStorage.removeItem(CLAVE_TOKEN);
      return null;
    }
    return guardado;
  }

  // El token no está cifrado: la parte central es JSON codificado en Base64
  private decodificar(token: string | null): Record<string, any> | null {
    if (!token) {
      return null;
    }
    try {
      const central = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const bytes = Uint8Array.from(atob(central), (caracter) => caracter.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      return null;
    }
  }

  registrar(datos: {
    nombre: string;
    email: string;
    matricula: string;
    password: string;
  }): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(this.apiUrl + '/registro', datos);
  }
}
