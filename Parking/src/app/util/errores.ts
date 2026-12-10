
import { HttpErrorResponse } from '@angular/common/http';

// Convierte la respuesta de error del backend (errorRespuestaDTO) en un texto para mostrar
export function mensajeError(fallo: unknown, porDefecto = 'Ha ocurrido un error inesperado.'): string {
  if (!(fallo instanceof HttpErrorResponse)) {
    return porDefecto;
  }
  if (fallo.status === 0) {
    return 'No se puede conectar con el servidor.';
  }
  const cuerpo = fallo.error;
  if (cuerpo && Array.isArray(cuerpo.errores) && cuerpo.errores.length > 0) {
    return cuerpo.errores.join(' · ');
  }
  if (cuerpo && typeof cuerpo.mensaje === 'string') {
    return cuerpo.mensaje;
  }
  if (typeof cuerpo === 'string' && cuerpo.length > 0) {
    return cuerpo;
  }
  return porDefecto;
}
