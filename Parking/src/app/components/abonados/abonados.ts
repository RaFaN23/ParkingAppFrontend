import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { AbonadoServicio } from '../../services/abonadoServicio';
import { AbonadoListado } from '../../models/api';
import { aIsoFecha, descargarCsv, fechaCorta, fechaDesdeIso } from '../../util/formato';
import { mensajeError } from '../../util/errores';
import { Icono } from '../compartido/icono';
import { Modal } from '../compartido/modal';
import { Paginacion } from '../compartido/paginacion';

type Estado = 'activo' | 'porVencer' | 'vencido' | 'proximo';

interface FilaAbonado extends AbonadoListado {
  estado: Estado;
  diasRestantes: number;
}

@Component({
  selector: 'app-abonados',
  standalone: true,
  imports: [FormsModule, Icono, Modal, Paginacion],
  templateUrl: './abonados.html'
})
export class Abonados implements OnInit {

  private servicio = inject(AbonadoServicio);

  readonly fechaCorta = fechaCorta;
  readonly tamano = 8;

  todos = signal<AbonadoListado[]>([]);
  cargando = signal(true);
  error = signal('');
  aviso = signal('');

  pestana = signal<'' | Estado>('');
  busqueda = signal('');
  pagina = signal(0);

  filas = computed<FilaAbonado[]>(() => {
    const hoy = fechaDesdeIso(aIsoFecha(new Date())).getTime();
    return this.todos().map(a => {
      const ini = fechaDesdeIso(a.fechaIni).getTime();
      const fin = fechaDesdeIso(a.fechaFin).getTime();
      const dias = Math.round((fin - hoy) / 86400000);
      let estado: Estado = 'activo';
      if (hoy < ini) {
        estado = 'proximo';
      } else if (hoy > fin) {
        estado = 'vencido';
      } else if (dias <= 30) {
        estado = 'porVencer';
      }
      return { ...a, estado, diasRestantes: dias };
    });
  });

  cuantos = (e: Estado) => computed(() => this.filas().filter(f => f.estado === e).length);
  nActivos = this.cuantos('activo');
  nPorVencer = this.cuantos('porVencer');
  nVencidos = this.cuantos('vencido');

  filtradas = computed(() => {
    const texto = this.busqueda().trim().toLowerCase();
    const pest = this.pestana();
    return this.filas().filter(f => {
      // "Activos" incluye también los que vencen pronto: siguen en vigor
      const okPest = !pest || f.estado === pest || (pest === 'activo' && f.estado === 'porVencer');
      const okTexto = !texto
        || f.matricula.toLowerCase().includes(texto)
        || f.titulares.some(t => t.toLowerCase().includes(texto));
      return okPest && okTexto;
    });
  });

  visibles = computed(() => {
    const desde = this.pagina() * this.tamano;
    return this.filtradas().slice(desde, desde + this.tamano);
  });

  // Modal "nuevo abonado"
  modalAbierto = signal(false);
  guardando = signal(false);
  errorModal = signal('');
  matricula = signal('');
  fechaIni = signal(aIsoFecha(new Date()));
  fechaFin = signal('');

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.servicio.listar().subscribe({
      next: lista => {
        this.todos.set(lista);
        this.cargando.set(false);
      },
      error: fallo => {
        this.error.set(mensajeError(fallo, 'No se han podido cargar los abonados.'));
        this.cargando.set(false);
      }
    });
  }

  elegirPestana(valor: '' | Estado): void {
    this.pestana.set(valor);
    this.pagina.set(0);
  }

  buscar(texto: string): void {
    this.busqueda.set(texto);
    this.pagina.set(0);
  }

  etiqueta(e: Estado): string {
    return { activo: 'Activo', porVencer: 'Por vencer', vencido: 'Vencido', proximo: 'Próximo' }[e];
  }

  clase(e: Estado): string {
    return { activo: 'insignia-verde', porVencer: 'insignia-ambar', vencido: 'insignia-rojo', proximo: 'insignia-azul' }[e];
  }

  abrirModal(): void {
    this.matricula.set('');
    this.fechaIni.set(aIsoFecha(new Date()));
    const fin = new Date();
    fin.setFullYear(fin.getFullYear() + 1);
    this.fechaFin.set(aIsoFecha(fin));
    this.errorModal.set('');
    this.modalAbierto.set(true);
  }

  guardar(): void {
    const matricula = this.matricula().trim().toUpperCase();
    if (!/^[0-9]{4}[BCDFGHJKLMNPRSTVWXYZ]{3}$/.test(matricula)) {
      this.errorModal.set('La matrícula debe tener 4 números y 3 consonantes (ej. 1234BCD).');
      return;
    }
    if (!this.fechaIni() || !this.fechaFin() || this.fechaFin() < this.fechaIni()) {
      this.errorModal.set('La fecha de fin debe ser posterior a la de inicio.');
      return;
    }

    this.guardando.set(true);
    this.errorModal.set('');
    this.servicio.crear({ matricula, fechaIni: this.fechaIni(), fechaFin: this.fechaFin() }).subscribe({
      next: () => {
        this.guardando.set(false);
        this.modalAbierto.set(false);
        this.aviso.set('Abonado creado correctamente.');
        this.cargar();
      },
      error: fallo => {
        this.guardando.set(false);
        this.errorModal.set(mensajeError(fallo, 'No se ha podido crear el abonado.'));
      }
    });
  }

  exportar(): void {
    descargarCsv(
      'abonados.csv',
      ['Matrícula', 'Titulares', 'Inicio', 'Fin', 'Estado'],
      this.filtradas().map(f => [f.matricula, f.titulares.join(', '), f.fechaIni, f.fechaFin, this.etiqueta(f.estado)])
    );
  }
}
