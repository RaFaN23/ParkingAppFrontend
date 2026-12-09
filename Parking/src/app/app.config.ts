
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { providePrimeNG } from 'primeng/config';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import Aura from '@primeuix/themes/aura';

import { routes } from './app.routes';
import { authInterceptor } from './interceptors/authInterceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),

    providePrimeNG({
      ripple: true,
      license: 'eyJpZCI6IjNjNzUwMjcyLTgxYzItNDY0MC05NmM4LTk1N2Q4OGY1NGNmZiIsInByb2R1Y3QiOiJwcmltZXVpIiwidGllciI6ImNvbW11bml0eSIsInR5cGUiOiJkZXYiLCJpYXQiOjE3OTY3Nzc5NjIsImV4cCI6MTgyODMxMzk2Mn0.aICZtR-kr9EG2os3jyGW0LEdgx4FK7PfHSNGPmeY97vc0ZZEyISDXKi3gLhYWACrcrl2uHpbLu5puFc_rbRgCw',
      theme: {
        preset: Aura
      },
      translation: {
        accept: 'Aceptar',
        reject: 'Cancelar',
        dayNames: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
        dayNamesShort: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'],
        monthNames: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
        today: 'Hoy',
        clear: 'Limpiar'
      }
    })
  ]
};
