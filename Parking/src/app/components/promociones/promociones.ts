import { Component, OnInit, inject } from '@angular/core';
import { PromocionServicio } from '../../services/promocionServicio';
import { Promocion } from '../../models/promocion';

@Component({
  selector: 'app-promociones',
  standalone: true,
  templateUrl: './promociones.html',
  styleUrl: './promociones.css'
})
export class Promociones implements OnInit {
  private servicio = inject(PromocionServicio);
  promociones: Promocion[] = [];
  cargando = true;
  error = '';

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    this.servicio.listar().subscribe({
      next: datos => { this.promociones = datos ?? []; this.cargando = false; },
      error: () => { this.error = 'No se ha podido cargar el catálogo de promociones.'; this.cargando = false; }
    });
  }
}
