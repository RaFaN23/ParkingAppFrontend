
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthServicio } from '../services/authServicio';

const URL_API = 'http://localhost:8080/api/';

export const authInterceptor: HttpInterceptorFn = (peticion, siguiente) => {

  const auth = inject(AuthServicio);
  const token = auth.obtenerToken();

  const llevaToken = token !== null
    && peticion.url.startsWith(URL_API)
    && !peticion.url.includes('/auth/');

  const peticionFinal = llevaToken
    ? peticion.clone({ setHeaders: { Authorization: 'Bearer ' + token } })
    : peticion;

  return siguiente(peticionFinal).pipe(
    catchError((error: HttpErrorResponse) => {
      // Token caducado o no válido: se cierra la sesión y se vuelve al login
      if (error.status === 401 && llevaToken) {
        auth.logout();
      }
      return throwError(() => error);
    })
  );
};
