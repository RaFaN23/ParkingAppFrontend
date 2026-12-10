import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthServicio } from '../services/authServicio';

export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthServicio);
  const router = inject(Router);
  const usuario = auth.usuario();

  if (!auth.sesionIniciada()) {
    return router.createUrlTree(['/login']);
  }

  if (usuario?.rol !== 'ADMIN') {
    return router.createUrlTree(['/login']);
  }

  return true;
};
