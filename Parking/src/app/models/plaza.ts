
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

// Tipos de plaza que acepta el backend, en el orden en que se muestran
export const TIPOS_PLAZA = ['normal', 'movilidad reducida', 'cargador electrico'];

/**
 * Clase de dominio: una plaza con su comportamiento. Cada tipo de plaza es una subclase
 * que redefine (polimorfismo) el símbolo y la etiqueta que se muestran en el mapa.
 */
export abstract class PlazaDominio {
  constructor(protected readonly datos: Plaza) {}

  get id(): number { return this.datos.id; }
  get numero(): number { return this.datos.numero; }
  get estado(): string { return this.datos.estado; }

  abstract get etiquetaTipo(): string;
  abstract get simboloLibre(): string;

  /** Símbolo que se dibuja en el mapa según el estado de la plaza. */
  simbolo(): string {
    if (this.estado === 'ocupada') { return '▬'; }
    if (this.estado === 'bloqueada') { return '×'; }
    return this.simboloLibre;
  }

  /** Crea la subclase adecuada a partir del DTO que devuelve la API. */
  static desdeDto(dto: Plaza): PlazaDominio {
    if (dto.tipo === 'movilidad reducida') { return new PlazaMovilidadReducida(dto); }
    if (dto.tipo === 'cargador electrico') { return new PlazaCargador(dto); }
    return new PlazaNormal(dto);
  }
}

export class PlazaNormal extends PlazaDominio {
  get etiquetaTipo(): string { return 'Normal'; }
  get simboloLibre(): string { return 'P'; }
}

export class PlazaMovilidadReducida extends PlazaDominio {
  get etiquetaTipo(): string { return 'Movilidad reducida'; }
  get simboloLibre(): string { return '♿'; }
}

export class PlazaCargador extends PlazaDominio {
  get etiquetaTipo(): string { return 'Cargador eléctrico'; }
  get simboloLibre(): string { return '⚡'; }
}
