
import { Routes } from '@angular/router';

import { Dashboard } from './components/dashboard/dashboard';
import { MapaPlazas } from './components/mapaPlazas/mapaPlazas';
import { Login } from './components/login/login';
import { authGuard } from './guards/authGuard';
import { Registro } from './components/registro/registro';
export const routes: Routes = [

  { path: 'login', component: Login },

  { path: '', component: Dashboard, canActivate: [authGuard] },

  { path: 'mapa', component: MapaPlazas, canActivate: [authGuard] },

  { path: '**', redirectTo: '' },

  { path: 'registro', component: Registro }
];
