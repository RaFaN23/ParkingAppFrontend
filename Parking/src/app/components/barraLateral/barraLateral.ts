
import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { AuthServicio } from '../../services/authServicio';
import { Icono } from '../compartido/icono';

interface Enlace {
  ruta: string;
  texto: string;
  icono: string;
  /** true = solo se marca como activo cuando la URL es exactamente esta (pantallas de inicio) */
  exacto?: boolean;
}

interface Grupo {
  titulo: string;
  enlaces: Enlace[];
}

// Menú de cada rol. Un rol que no esté aquí no ve ninguna opción.
const MENU_ADMIN: Grupo[] = [
  {
    titulo: 'GENERAL',
    enlaces: [
      { ruta: '/', texto: 'Panel principal', icono: 'panel', exacto: true },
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

const MENU_OPERADOR: Grupo[] = [
  {
    titulo: 'CABINA',
    enlaces: [
      { ruta: '/operador', texto: 'Barrera de entrada', icono: 'entrada', exacto: true },
      { ruta: '/operador/cajero', texto: 'Cajero', icono: 'tarifas' }
    ]
  },
  {
    titulo: 'CONTROL',
    enlaces: [
      { ruta: '/operador/mapa', texto: 'Mapa de plazas', icono: 'mapa' },
      { ruta: '/operador/tickets', texto: 'Tickets', icono: 'tickets' }
    ]
  }
];

const MENU_ABONADO: Grupo[] = [
  {
    titulo: 'MI ESPACIO',
    enlaces: [
      { ruta: '/abonado', texto: 'Disponibilidad', icono: 'panel', exacto: true },
      { ruta: '/abonado/tickets', texto: 'Mis tickets', icono: 'tickets' }
    ]
  }
];

@Component({
  selector: 'app-barra-lateral',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, Icono],
  templateUrl: './barraLateral.html',
  styleUrl: './barraLateral.css'
})
export class BarraLateral {

  private auth = inject(AuthServicio);

  // Las opciones del menú dependen del rol de la sesión
  grupos = computed<Grupo[]>(() => {
    switch (this.auth.usuario()?.rol) {
      case 'ADMIN': return MENU_ADMIN;
      case 'OPERADOR': return MENU_OPERADOR;
      case 'ABONADO': return MENU_ABONADO;
      default: return [];
    }
  });
}
