
import { Routes } from '@angular/router';

import { Dashboard } from './components/dashboard/dashboard';
import { MapaPlazas } from './components/mapaPlazas/mapaPlazas';

export const routes: Routes = [

  { path: '', component: Dashboard },

  { path: 'mapa', component: MapaPlazas },

  { path: '**', redirectTo: '' }

];
