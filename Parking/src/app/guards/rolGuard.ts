
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthServicio } from '../services/authServicio';

/**
 * Deja pasar solo a los roles indicados. Sin sesión va al login; con otro rol conocido va a su
 * propia pantalla de inicio. El backend vuelve a comprobar los permisos en cada petición.
 */
export const rolGuard = (roles: string[]): CanActivateFn => () => {

  const auth = inject(AuthServicio);
  const router = inject(Router);

  if (!auth.sesionIniciada()) {
    return router.createUrlTree(['/login']);
  }

  const rol = auth.usuario()?.rol ?? '';
  if (roles.includes(rol)) {
    return true;
  }

  const inicio = auth.rutaInicio();
  if (inicio) {
    return router.createUrlTree([inicio]);
  }

  auth.limpiarSesion();
  return router.createUrlTree(['/login'], { queryParams: { motivo: 'sin-permiso' } });
};
