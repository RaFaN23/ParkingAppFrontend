
import { Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-paginacion',
  standalone: true,
  template: `
    <div class="paginacion">
      <span>{{ resumen() }}</span>
      <div class="paginas">
        <button type="button" [disabled]="pagina() === 0" (click)="ir(pagina() - 1)" aria-label="Anterior">←</button>
        @for (p of numeros(); track p) {
          <button type="button" [class.activa]="p === pagina()" (click)="ir(p)">{{ p + 1 }}</button>
        }
        <button type="button" [disabled]="pagina() >= totalPaginas() - 1" (click)="ir(pagina() + 1)" aria-label="Siguiente">→</button>
      </div>
    </div>
  `
})
export class Paginacion {

  pagina = input.required<number>();          // empieza en 0
  tamano = input.required<number>();
  total = input.required<number>();
  etiqueta = input('resultados');
  cambiar = output<number>();

  totalPaginas = computed(() => Math.max(1, Math.ceil(this.total() / this.tamano())));

  resumen = computed(() => {
    if (this.total() === 0) {
      return `0 ${this.etiqueta()}`;
    }
    const desde = this.pagina() * this.tamano() + 1;
    const hasta = Math.min((this.pagina() + 1) * this.tamano(), this.total());
    return `Mostrando ${desde}–${hasta} de ${this.total()} ${this.etiqueta()}`;
  });

  // Hasta 5 números de página alrededor de la actual
  numeros = computed(() => {
    const total = this.totalPaginas();
    const inicio = Math.max(0, Math.min(this.pagina() - 2, total - 5));
    const fin = Math.min(total, inicio + 5);
    return Array.from({ length: fin - inicio }, (_, i) => inicio + i);
  });

  ir(destino: number): void {
    if (destino >= 0 && destino < this.totalPaginas() && destino !== this.pagina()) {
      this.cambiar.emit(destino);
    }
  }
}
