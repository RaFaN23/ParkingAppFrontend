
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthServicio } from '../services/authServicio';

// Protege un grupo de rutas para uno o varios roles.
//  - Sin sesión                       -> login.
//  - Rol permitido                    -> pasa.
//  - Rol conocido pero no permitido   -> se le lleva a SU pantalla de inicio (no se le echa de la app).
//  - Rol desconocido                  -> se cierra la sesión y vuelve al login.
// El backend vuelve a comprobar los permisos en cada petición: este guard solo mejora la experiencia.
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
