export interface Ticket {
  id: number;
  matricula: string;
  horaEntrada: string;
  horaSalida: string | null;
  estado: string;
  minutos: number;
  importe: number;
  numeroPlaza: number;
  abonado?: boolean;
}

export interface RespuestaTickets {
  content: Ticket[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface EntradaRespuesta {
  id: number;
  matricula: string;
  horaEntrada: string;
  estado: string;
  numeroPlaza: number;
  planta: number;
  tipoPlaza: string;
  idTarifa: number;
}

export interface SalidaRespuesta {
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
  abonado?: boolean;
}
