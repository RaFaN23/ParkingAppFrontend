import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-barraLateral',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './barraLateral.html',
  styleUrl: './barraLateral.css'
})
export class BarraLateral {
}
