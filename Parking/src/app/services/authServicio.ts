
import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { PeticionLogin, PeticionRegistro, RespuestaLogin, UsuarioSesion } from '../models/auth';
import { API } from '../models/api';

const CLAVE_TOKEN = 'parking_token';

@Injectable({
  providedIn: 'root'
})
export class AuthServicio {

  private http = inject(HttpClient);
  private router = inject(Router);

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
        .filter(parte => parte.length > 0)
        .slice(0, 2)
        .map(parte => parte[0].toUpperCase())
        .join('')
    };
  });

  esAdmin = computed(() => this.usuario()?.rol === 'ADMIN');

  // Pantalla a la que va cada rol al entrar. null = rol que la aplicación no conoce.
  rutaInicio = computed<string | null>(() => {
    const rutas: Record<string, string> = { ADMIN: '/', OPERADOR: '/operador', ABONADO: '/abonado' };
    return rutas[this.usuario()?.rol ?? ''] ?? null;
  });

  // recordar = true guarda el token en localStorage (sigue al cerrar el navegador);
  // recordar = false lo guarda en sessionStorage (se borra al cerrar la pestaña)
  login(datos: PeticionLogin, recordar = true): Observable<RespuestaLogin> {
    return this.http.post<RespuestaLogin>(API + '/auth/login', datos).pipe(
      tap(respuesta => {
        this.limpiarAlmacenes();
        (recordar ? localStorage : sessionStorage).setItem(CLAVE_TOKEN, respuesta.token);
        this.token.set(respuesta.token);
      })
    );
  }

  registrar(datos: PeticionRegistro): Observable<unknown> {
    return this.http.post(API + '/auth/registro', datos);
  }

  // Borra la sesión sin cambiar de pantalla (lo usan los guards, que redirigen ellos mismos)
  limpiarSesion(): void {
    this.limpiarAlmacenes();
    this.token.set(null);
  }

  logout(): void {
    this.limpiarSesion();
    this.router.navigate(['/login']);
  }

  obtenerToken(): string | null {
    return this.token();
  }

  private limpiarAlmacenes(): void {
    localStorage.removeItem(CLAVE_TOKEN);
    sessionStorage.removeItem(CLAVE_TOKEN);
  }

  // Al arrancar, si el token guardado ya ha caducado se descarta
  private leerTokenGuardado(): string | null {
    const guardado = localStorage.getItem(CLAVE_TOKEN) ?? sessionStorage.getItem(CLAVE_TOKEN);
    const contenido = this.decodificar(guardado);
    if (!guardado || !contenido) {
      return null;
    }
    const caducado = typeof contenido['exp'] === 'number' && contenido['exp'] * 1000 < Date.now();
    if (caducado) {
      this.limpiarAlmacenes();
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
      const bytes = Uint8Array.from(atob(central), caracter => caracter.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      return null;
    }
  }
}
