import { environment } from '../environments/environment';

export const API = environment.apiUrl;

export interface Pagina<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface TicketListado {
  id: number;
  matricula: string;
  horaEntrada: string;
  horaSalida: string | null;
  estado: string;
  minutos: number;
  importe: number;
  numeroPlaza: number;
}

// Promoción aplicada a un ticket (descuentoDTO del backend)
export interface DescuentoAplicado {
  nombrePromocion: string;
  tipoPromocion: string;
  minutosAplicados: number;
}

export interface TicketDetalle {
  id: number;
  matricula: string;
  horaEntrada: string;
  horaSalida: string | null;
  estado: string;
  minutos: number;
  numeroPlaza: number;
  planta: number;
  minCortesia: number;
  precioPorMin: number;
  descuentos: DescuentoAplicado[];
  descuento: number;
  importeDescuento: number;
  importe: number;
}

export interface EntradaTicketRespuesta {
  id: number;
  matricula: string;
  horaEntrada: string;
  estado: string;
  numeroPlaza: number;
  planta: number;
  tipoPlaza: string;
  idTarifa: number;
}

export interface ImporteTicket {
  matricula: string;
  minutos: number;
  importe: number;
}

export interface PagoTicketRespuesta {
  id: number;
  matricula: string;
  horaEntrada: string;
  horaSalida: string;
  estado: string;
  minutos: number;
  descuento: number;
  importeDescuento: number;
  importe: number;
  numeroPlaza: number;
  /** true si el vehículo tenía un abono vigente: en ese caso no se cobra nada. */
  abonado?: boolean;
}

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

export interface Promocion {
  id: number;
  nombre: string;
  tipo: string;
  minDescuento: number;
}

export interface AbonadoListado {
  id: number;
  matricula: string;
  fechaIni: string;
  fechaFin: string;
  titulares: string[];
}

export interface NuevoAbonado {
  matricula: string;
  fechaIni: string;
  fechaFin: string;
}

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
  estanciaMedia: number | null;
}

export interface PlazasLibresGrupo {
  planta: number;
  tipo: string;
  plazasLibres: number;
}
