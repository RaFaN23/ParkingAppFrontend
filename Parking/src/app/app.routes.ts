
import { Routes } from '@angular/router';

import { authGuard } from './guards/authGuard';
import { rolGuard } from './guards/rolGuard';

// Todas las pantallas cuelgan de Shell (barra lateral + cabecera). Cada rol tiene su grupo de rutas:
//   ADMIN    -> /, /mapa, /tickets, ...
//   OPERADOR -> /operador/...
//   ABONADO  -> /abonado/...
// rolGuard manda a cada usuario a su propia pantalla si intenta entrar en la de otro rol.
// Cada pantalla se carga cuando se visita (loadComponent), así la primera carga pesa menos.
export const routes: Routes = [

  {
    path: 'login',
    loadComponent: () => import('./components/login/login').then(m => m.Login)
  },

  {
    path: 'registro',
    loadComponent: () => import('./components/registro/registro').then(m => m.Registro)
  },

  {
    path: '',
    loadComponent: () => import('./components/shell/shell').then(m => m.Shell),
    canActivate: [authGuard],
    children: [

      // ---------- ADMIN ----------
      {
        path: '',
        canActivate: [rolGuard(['ADMIN'])],
        children: [
          {
            path: '',
            data: { titulo: 'Panel principal' },
            loadComponent: () => import('./components/dashboard/dashboard').then(m => m.Dashboard)
          },
          {
            path: 'mapa',
            data: { titulo: 'Mapa de plazas' },
            loadComponent: () => import('./components/mapaPlazas/mapaPlazas').then(m => m.MapaPlazas)
          },
          {
            path: 'tickets',
            data: { titulo: 'Tickets' },
            loadComponent: () => import('./components/tickets/tickets').then(m => m.Tickets)
          },
          {
            path: 'entradas',
            data: { titulo: 'Entradas' },
            loadComponent: () => import('./components/entradas/entradas').then(m => m.Entradas)
          },
          {
            path: 'salidas',
            data: { titulo: 'Salidas' },
            loadComponent: () => import('./components/salidas/salidas').then(m => m.Salidas)
          },
          {
            path: 'tarifas',
            data: { titulo: 'Tarifas' },
            loadComponent: () => import('./components/tarifas/tarifas').then(m => m.Tarifas)
          },
          {
            path: 'promociones',
            data: { titulo: 'Promociones' },
            loadComponent: () => import('./components/promociones/promociones').then(m => m.Promociones)
          },
          {
            path: 'abonados',
            data: { titulo: 'Abonados' },
            loadComponent: () => import('./components/abonados/abonados').then(m => m.Abonados)
          },
          {
            path: 'informes',
            data: { titulo: 'Informes' },
            loadComponent: () => import('./components/informes/informes').then(m => m.Informes)
          }
        ]
      },

      // ---------- OPERADOR (cabina, barrera y cajero) ----------
      {
        path: 'operador',
        canActivate: [rolGuard(['OPERADOR'])],
        children: [
          {
            path: '',
            data: { titulo: 'Barrera de entrada' },
            loadComponent: () => import('./components/barreraEntrada/barreraEntrada').then(m => m.BarreraEntrada)
          },
          {
            path: 'cajero',
            data: { titulo: 'Cajero' },
            loadComponent: () => import('./components/cajero/cajero').then(m => m.Cajero)
          },
          {
            path: 'mapa',
            data: { titulo: 'Mapa de plazas' },
            loadComponent: () => import('./components/mapaPlazas/mapaPlazas').then(m => m.MapaPlazas)
          },
          {
            path: 'tickets',
            data: { titulo: 'Tickets' },
            loadComponent: () => import('./components/tickets/tickets').then(m => m.Tickets)
          }
        ]
      },

      // ---------- ABONADO ----------
      {
        path: 'abonado',
        canActivate: [rolGuard(['ABONADO'])],
        children: [
          {
            path: '',
            data: { titulo: 'Disponibilidad y tarifa' },
            loadComponent: () => import('./components/disponibilidad/disponibilidad').then(m => m.Disponibilidad)
          },
          {
            path: 'tickets',
            data: { titulo: 'Mis tickets' },
            loadComponent: () => import('./components/misTickets/misTickets').then(m => m.MisTickets)
          }
        ]
      }
    ]
  },

  { path: '**', redirectTo: '' }

];
