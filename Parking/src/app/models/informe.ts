export interface RecaudacionDia {
  dia: string;
  numTickets: number;
  recaudacion: number;
}

export interface OcupacionPlanta {
  planta: number;
  totalPlazas: number;
  plazasOcupadas: number;
  porcentajeOcupacion: number;
  estanciaMedia: number;
}
