export interface Abonado {
  id: number;
  matricula: string;
  fechaIni: string;
  fechaFin: string;
}

export interface NuevoAbonado {
  matricula: string;
  fechaIni: string;
  fechaFin: string;
}
