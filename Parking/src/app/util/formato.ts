
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const dos = (n: number) => String(n).padStart(2, '0');

export function euros(valor: number | null | undefined): string {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(valor ?? 0);
}

export function eurosCortos(valor: number | null | undefined): string {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency', currency: 'EUR', maximumFractionDigits: 0
  }).format(valor ?? 0);
}

// "2026-12-04T14:32:00" -> "04 dic · 14:32"
export function fechaHora(iso: string | null | undefined): string {
  if (!iso) {
    return '—';
  }
  const d = new Date(iso);
  return `${dos(d.getDate())} ${MESES[d.getMonth()]} · ${dos(d.getHours())}:${dos(d.getMinutes())}`;
}

export function horaCompleta(iso: string | null | undefined): string {
  if (!iso) {
    return '—';
  }
  const d = new Date(iso);
  return `${dos(d.getHours())}:${dos(d.getMinutes())}:${dos(d.getSeconds())}`;
}

// "2026-12-31" -> "31 dic 2026" (se separa a mano para evitar el salto de zona horaria)
export function fechaCorta(fecha: string | null | undefined): string {
  if (!fecha) {
    return '—';
  }
  const [anyo, mes, dia] = fecha.split('-').map(Number);
  return `${dos(dia)} ${MESES[mes - 1]} ${anyo}`;
}

export function duracion(minutos: number | null | undefined): string {
  const total = minutos ?? 0;
  const horas = Math.floor(total / 60);
  const resto = total % 60;
  if (horas === 0) {
    return `${resto} min`;
  }
  return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`;
}

export function numeroTicket(id: number): string {
  return 'TK-' + String(id).padStart(5, '0');
}

export function aIsoLocal(d: Date): string {
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}T${dos(d.getHours())}:${dos(d.getMinutes())}:${dos(d.getSeconds())}`;
}

export function aIsoFecha(d: Date): string {
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

export function fechaDesdeIso(fecha: string): Date {
  const [anyo, mes, dia] = fecha.split('-').map(Number);
  return new Date(anyo, mes - 1, dia);
}

export function inicioDelDia(fecha: Date = new Date()): string {
  return aIsoLocal(new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate(), 0, 0, 0));
}

export function finDelDia(fecha: Date = new Date()): string {
  return aIsoLocal(new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate(), 23, 59, 59));
}

export function etiquetaTipoPlaza(tipo: string): string {
  const etiquetas: Record<string, string> = {
    'normal': 'Estándar',
    'movilidad reducida': 'Movilidad reducida',
    'cargador electrico': 'Cargador eléctrico'
  };
  return etiquetas[tipo] ?? tipo;
}

export function simboloTipoPlaza(tipo: string): string {
  if (tipo === 'movilidad reducida') { return '♿'; }
  if (tipo === 'cargador electrico') { return '⚡'; }
  return 'P';
}

export function capitalizar(texto: string): string {
  return texto ? texto.charAt(0).toUpperCase() + texto.slice(1) : texto;
}

// Descarga un CSV con punto y coma (el separador que abre bien Excel en español)
export function descargarCsv(nombre: string, cabeceras: string[], filas: (string | number)[][]): void {
  const escapar = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const texto = [cabeceras, ...filas].map(fila => fila.map(escapar).join(';')).join('\n');
  const blob = new Blob(['﻿' + texto], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  URL.revokeObjectURL(url);
}
