
import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { Icono } from '../compartido/icono';

interface Enlace {
  ruta: string;
  texto: string;
  icono: string;
}

interface Grupo {
  titulo: string;
  enlaces: Enlace[];
}

@Component({
  selector: 'app-barra-lateral',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, Icono],
  templateUrl: './barraLateral.html',
  styleUrl: './barraLateral.css'
})
export class BarraLateral {

  grupos: Grupo[] = [
    {
      titulo: 'GENERAL',
      enlaces: [
        { ruta: '/', texto: 'Panel principal', icono: 'panel' },
        { ruta: '/mapa', texto: 'Mapa de plazas', icono: 'mapa' }
      ]
    },
    {
      titulo: 'OPERACIONES',
      enlaces: [
        { ruta: '/tickets', texto: 'Tickets', icono: 'tickets' },
        { ruta: '/entradas', texto: 'Entradas', icono: 'entrada' },
        { ruta: '/salidas', texto: 'Salidas', icono: 'salida' }
      ]
    },
    {
      titulo: 'GESTIÓN',
      enlaces: [
        { ruta: '/tarifas', texto: 'Tarifas', icono: 'tarifas' },
        { ruta: '/promociones', texto: 'Promociones', icono: 'promociones' },
        { ruta: '/abonados', texto: 'Abonados', icono: 'abonados' },
        { ruta: '/informes', texto: 'Informes', icono: 'informes' }
      ]
    }
  ];
}
