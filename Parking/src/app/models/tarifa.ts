export interface Tarifa {
  idTarifa: number;
  minCortesia: number;
  precioPorMin: number;
  topeMaximo: number;
  fechaAplica: string;
}

export interface NuevaTarifa {
  minCortesia: number;
  precioPorMin: number;
  topeMaximo: number;
  fechaAplica: string;
}
