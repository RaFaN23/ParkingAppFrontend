import { Component } from '@angular/core';

@Component({
  selector: 'app-cabecera',
  standalone: true,
  templateUrl: './cabecera.html',
  styleUrl: './cabecera.css'
})
export class Cabecera {
  fechaActual = new Date();
}
