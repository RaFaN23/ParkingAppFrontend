import { Routes } from '@angular/router';
import { Dashboard } from './components/dashboard/dashboard';
import { MapaPlazas } from './components/mapaPlazas/mapaPlazas';
import { Login } from './components/login/login';
import { Registro } from './components/registro/registro';
import { authGuard } from './guards/authGuard';

export const routes: Routes = [
  { path: 'login', component: Login },

  { path: 'registro', component: Registro },

  { path: '', component: Dashboard, canActivate: [authGuard] },

  { path: 'mapa', component: MapaPlazas, canActivate: [authGuard] },

  { path: '**', redirectTo: '' },
];
