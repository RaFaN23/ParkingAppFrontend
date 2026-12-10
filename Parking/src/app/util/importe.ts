
/** 4 números + 3 consonantes (sin vocales, Ñ ni Q), igual que valida el backend. */
export const REGEX_MATRICULA = /^[0-9]{4}[BCDFGHJKLMNPRSTVWXYZ]{3}$/i;

/** "1234 bcd" -> "1234BCD". */
export function normalizarMatricula(texto: string): string {
  return texto.toUpperCase().replace(/[\s-]/g, '');
}

export function matriculaValida(texto: string): boolean {
  return REGEX_MATRICULA.test(normalizarMatricula(texto));
}

/**
 * Importe de una estancia con la misma fórmula que el backend: resta promociones y cortesía,
 * multiplica por el precio por minuto y limita al tope por cada 24 h empezadas.
 * El cajero la usa para mostrar el total con descuentos; el definitivo lo calcula el servidor al pagar.
 */
export function calcularImporte(
  minutos: number,
  minutosPromocion: number,
  minCortesia: number,
  precioPorMin: number,
  topeMaximo?: number | null
): number {

  const facturables = Math.max(0, Math.max(0, minutos - minutosPromocion) - minCortesia);
  if (facturables === 0) {
    return 0;
  }

  let importe = precioPorMin * facturables;

  if (topeMaximo !== null && topeMaximo !== undefined) {
    importe = Math.min(importe, topeMaximo * Math.ceil(minutos / 1440));
  }

  return Math.round((importe + Number.EPSILON) * 100) / 100;
}

/** Minutos transcurridos desde la entrada (los tickets activos no guardan los minutos). */
export function minutosDesde(horaEntrada: string, ahora: number = Date.now()): number {
  return Math.max(0, Math.floor((ahora - new Date(horaEntrada).getTime()) / 60000));
}
