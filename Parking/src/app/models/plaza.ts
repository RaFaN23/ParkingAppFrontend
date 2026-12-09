
export interface Plaza {
  id: number;
  numero: number;
  planta: number;
  tipo: string;
  estado: string;
}

export interface RespuestaPlazas {
  content: Plaza[];
  empty: boolean;
  first: boolean;
  last: boolean;
  number: number;
  numberOfElements: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
