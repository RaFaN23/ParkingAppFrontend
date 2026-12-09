
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthServicio } from '../services/authServicio';

export const authGuard: CanActivateFn = () => {

  const auth = inject(AuthServicio);
  const router = inject(Router);

  return auth.sesionIniciada() ? true : router.createUrlTree(['/login']);
};
