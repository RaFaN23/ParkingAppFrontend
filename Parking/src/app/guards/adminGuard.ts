
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthServicio } from '../services/authServicio';

// Todas las pantallas del panel son solo para ADMIN.
// Sin sesión -> login. Con sesión de otro rol -> se cierra la sesión y vuelve al login.
export const adminGuard: CanActivateFn = () => {

  const auth = inject(AuthServicio);
  const router = inject(Router);

  if (!auth.sesionIniciada()) {
    return router.createUrlTree(['/login']);
  }

  if (!auth.esAdmin()) {
    auth.limpiarSesion();
    return router.createUrlTree(['/login'], { queryParams: { motivo: 'sin-permiso' } });
  }

  return true;
};
