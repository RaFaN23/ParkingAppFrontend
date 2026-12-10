import { Routes } from '@angular/router';
import { Dashboard } from './components/dashboard/dashboard';
import { MapaPlazas } from './components/mapaPlazas/mapaPlazas';
import { Login } from './components/login/login';
import { Registro } from './components/registro/registro';
import { adminGuard } from './guards/adminGuard';
import { Tickets } from './components/tickets/tickets';
import { Entradas } from './components/entradas/entradas';
import { Salidas } from './components/salidas/salidas';
import { Tarifas } from './components/tarifas/tarifas';
import { Promociones } from './components/promociones/promociones';
import { Abonados } from './components/abonados/abonados';
import { Informes } from './components/informes/informes';

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: 'registro', component: Registro },

  { path: '', component: Dashboard, canActivate: [adminGuard] },
  { path: 'mapa', component: MapaPlazas, canActivate: [adminGuard] },
  { path: 'tickets', component: Tickets, canActivate: [adminGuard] },
  { path: 'entradas', component: Entradas, canActivate: [adminGuard] },
  { path: 'salidas', component: Salidas, canActivate: [adminGuard] },
  { path: 'tarifas', component: Tarifas, canActivate: [adminGuard] },
  { path: 'promociones', component: Promociones, canActivate: [adminGuard] },
  { path: 'abonados', component: Abonados, canActivate: [adminGuard] },
  { path: 'informes', component: Informes, canActivate: [adminGuard] },

  { path: '**', redirectTo: '' }
];
