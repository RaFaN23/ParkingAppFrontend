
import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { BarraLateral } from './components/barraLateral/barraLateral';
import { Cabecera } from './components/cabecera/cabecera';
import { AuthServicio } from './services/authServicio';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    BarraLateral,
    Cabecera
  ],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  auth = inject(AuthServicio);
}
