
import { EMPTY, Observable, catchError, filter, merge, switchMap, timer } from 'rxjs';

export interface OpcionesSondeo {
  /** Se llama con el error de una petición; el sondeo NO se corta y reintenta en el siguiente ciclo. */
  alError?: (fallo: unknown) => void;
  /** Emisiones extra que fuerzan una consulta inmediata (por ejemplo, tras guardar algo o cambiar un filtro). */
  disparador?: Observable<unknown>;
  /** false = la primera consulta espera un periodo completo (útil si la pantalla ya cargó los datos). Por defecto true. */
  inmediato?: boolean;
}

/**
 * Repite una petición cada `periodoMs` milisegundos para tener pantallas que se actualizan solas.
 *
 * - switchMap: si la consulta anterior sigue en curso, se cancela y se lanza la nueva (nunca se acumulan).
 * - catchError dentro del switchMap: un fallo puntual no mata el flujo, solo se avisa y se sigue.
 * - Mientras la pestaña está oculta los ciclos del temporizador se saltan (no se gasta red ni servidor);
 *   al volver a verla, la siguiente vuelta ya trae datos frescos.
 *
 * El llamador debe encadenar takeUntilDestroyed() para cerrar la suscripción con el componente.
 */
export function sondeo<T>(
  periodoMs: number,
  peticion: () => Observable<T>,
  opciones: OpcionesSondeo = {}
): Observable<T> {

  const { alError, disparador, inmediato = true } = opciones;

  const ciclo = timer(inmediato ? 0 : periodoMs, periodoMs).pipe(
    filter(vuelta => (vuelta === 0 && inmediato) || !document.hidden)
  );

  return merge(ciclo, disparador ?? EMPTY).pipe(
    switchMap(() => peticion().pipe(
      catchError(fallo => {
        alError?.(fallo);
        return EMPTY;
      })
    ))
  );
}
