
// Lógica de negocio del parking que se calcula en el cliente.

/** Matrícula española moderna: 4 números + 3 consonantes (sin vocales, Ñ ni Q). Igual que valida el backend. */
export const REGEX_MATRICULA = /^[0-9]{4}[BCDFGHJKLMNPRSTVWXYZ]{3}$/i;

/** "1234 bcd" -> "1234BCD": mayúsculas y sin espacios ni guiones. */
export function normalizarMatricula(texto: string): string {
  return texto.toUpperCase().replace(/[\s-]/g, '');
}

export function matriculaValida(texto: string): boolean {
  return REGEX_MATRICULA.test(normalizarMatricula(texto));
}

/**
 * Importe de una estancia. Réplica de ticketService.calcularImporte del backend:
 *  1. se restan los minutos de promoción,
 *  2. se restan los minutos de cortesía,
 *  3. se multiplica por el precio por minuto,
 *  4. se limita al tope máximo por cada bloque de 24 h empezado.
 *
 * El endpoint GET /tickets/{matricula}/importe NO tiene en cuenta las promociones, por eso el cajero
 * usa esta función para enseñar el total con descuentos antes de cobrar. El importe definitivo
 * lo calcula siempre el servidor al pagar.
 *
 * @param topeMaximo tope por 24 h; si no se conoce, no se aplica límite.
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

/** Minutos transcurridos desde una hora de entrada (los tickets activos no guardan los minutos). */
export function minutosDesde(horaEntrada: string, ahora: number = Date.now()): number {
  return Math.max(0, Math.floor((ahora - new Date(horaEntrada).getTime()) / 60000));
}
