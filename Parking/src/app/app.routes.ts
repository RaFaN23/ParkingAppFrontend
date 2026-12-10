
import { Routes } from '@angular/router';

import { adminGuard } from './guards/adminGuard';

// Todas las pantallas del panel cuelgan de Shell y solo las ve un ADMIN.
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
    canActivate: [adminGuard],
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

  { path: '**', redirectTo: '' }

];
