
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { PlazaServicio } from '../../services/plazaServicio';
import { Plaza, PlazaDominio } from '../../models/plaza';
import { etiquetaTipoPlaza } from '../../util/formato';
import { mensajeError } from '../../util/errores';
import { Icono } from '../compartido/icono';

@Component({
  selector: 'app-mapa-plazas',
  standalone: true,
  imports: [FormsModule, Icono],
  templateUrl: './mapaPlazas.html',
  styleUrl: './mapaPlazas.css'
})
export class MapaPlazas implements OnInit, OnDestroy {

  private plazaServicio = inject(PlazaServicio);
  private temporizador?: ReturnType<typeof setInterval>;

  readonly etiquetaTipo = etiquetaTipoPlaza;

  plantas = [-1, -2, -3];

  plazas = signal<Plaza[]>([]);
  planta = signal(-1);
  idSeleccionada = signal<number | null>(null);
  busqueda = signal('');

  cargando = signal(true);
  cambiando = signal(false);
  error = signal('');
  aviso = signal('');

  ocupadas = computed(() => this.plazas().filter(p => p.estado === 'ocupada').length);
  libres = computed(() => this.plazas().filter(p => p.estado === 'libre').length);
  bloqueadas = computed(() => this.plazas().filter(p => p.estado === 'bloqueada').length);
  porcentaje = computed(() =>
    this.plazas().length > 0 ? Math.round(this.ocupadas() / this.plazas().length * 100) : 0);

  delPlanta = computed(() =>
    this.plazas().filter(p => p.planta === this.planta()).sort((a, b) => a.numero - b.numero));

  libresPlanta = computed(() => this.delPlanta().filter(p => p.estado === 'libre').length);

  seleccionada = computed(() => this.plazas().find(p => p.id === this.idSeleccionada()) ?? null);

  ngOnInit(): void {
    this.cargar();

    // Refresco silencioso cada 15 s: respeta la planta y la plaza seleccionadas
    this.temporizador = setInterval(() => {
      this.plazaServicio.obtenerPlazas().subscribe({
        next: respuesta => this.plazas.set(respuesta.content)
      });
    }, 15000);
  }

  ngOnDestroy(): void {
    clearInterval(this.temporizador);
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');

    this.plazaServicio.obtenerPlazas().subscribe({
      next: respuesta => {
        this.plazas.set(respuesta.content);
        if (this.idSeleccionada() === null) {
          this.cambiarPlanta(this.planta());
        }
        this.cargando.set(false);
      },
      error: fallo => {
        this.error.set(mensajeError(fallo, 'No se han podido cargar las plazas del parking.'));
        this.cargando.set(false);
      }
    });
  }

  cambiarPlanta(planta: number): void {
    this.planta.set(planta);
    this.idSeleccionada.set(this.delPlanta()[0]?.id ?? null);
    this.aviso.set('');
  }

  seleccionar(plaza: Plaza): void {
    this.idSeleccionada.set(plaza.id);
    this.aviso.set('');
  }

  buscar(): void {
    const numero = Number(this.busqueda().trim());
    const plaza = this.plazas().find(p => p.numero === numero);
    if (!plaza) {
      this.aviso.set('No existe ninguna plaza con ese número.');
      return;
    }
    this.planta.set(plaza.planta);
    this.idSeleccionada.set(plaza.id);
    this.aviso.set('');
  }

  simbolo(plaza: Plaza): string {
    return PlazaDominio.desdeDto(plaza).simbolo();
  }

  textoEstado(estado: string): string {
    const textos: Record<string, string> = { libre: 'Libre', ocupada: 'Ocupada', bloqueada: 'Bloqueada' };
    return textos[estado] ?? estado;
  }

  alternarBloqueo(plaza: Plaza): void {
    const nuevo = plaza.estado === 'bloqueada' ? 'libre' : 'bloqueada';
    this.cambiando.set(true);
    this.aviso.set('');
    this.error.set('');

    this.plazaServicio.cambiarEstado(plaza.id, nuevo).subscribe({
      next: () => {
        this.cambiando.set(false);
        this.aviso.set(nuevo === 'bloqueada' ? 'Plaza bloqueada.' : 'Plaza desbloqueada.');
        this.cargar();
      },
      error: fallo => {
        this.cambiando.set(false);
        this.error.set(mensajeError(fallo, 'No se ha podido cambiar el estado de la plaza.'));
      }
    });
  }
}
