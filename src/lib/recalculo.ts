import { horasDelDia, toISO, type Turno } from "./slots";

export const SEMILLA_REVISION = 20261121;
export const CANTIDAD_PRUEBAS = 24000;
export const LIMITE_RECALCULO_MS = 1500;

export type ResultadoRecalculo = {
  semilla: number;
  pruebas: number;
  celdas: number;
  checksum: string;
  duracionMs: number;
};

function aleatorio(estado: { valor: number }): number {
  estado.valor = (Math.imul(estado.valor, 1664525) + 1013904223) >>> 0;
  return estado.valor / 4294967296;
}

/** Carga sintética estable: mismos 24.000 turnos en cada ejecución. */
export function crearTurnosSemilla(semilla = SEMILLA_REVISION, cantidad = CANTIDAD_PRUEBAS): Turno[] {
  const dias = Array.from({ length: 14 }, (_, i) => toISO(new Date(2026, 10, 23 + i)))
    .filter((fecha) => horasDelDia(fecha).length > 0);
  const estado = { valor: semilla >>> 0 };
  const turnos: Turno[] = [];
  for (let i = 0; i < cantidad; i++) {
    const fecha = dias[Math.floor(aleatorio(estado) * dias.length)]!;
    const horas = horasDelDia(fecha);
    turnos.push({
      id: `carga-${semilla}-${i}`,
      nombre: `Prueba ${i}`,
      vehiculo: `Vehículo ${i % 4}`,
      servicioId: `servicio-${i % 4}`,
      fecha,
      hora: horas[Math.floor(aleatorio(estado) * horas.length)]!,
      espera: aleatorio(estado) > 0.35,
      chicos: Math.floor(aleatorio(estado) * 4),
    });
  }
  return turnos;
}

/** Recorrido O(n): acumula cupos y sala sin filtrar repetidamente la lista. */
export function recalcularSemilla(semilla = SEMILLA_REVISION, cantidad = CANTIDAD_PRUEBAS): ResultadoRecalculo {
  const inicio = performance.now();
  const turnos = crearTurnosSemilla(semilla, cantidad);
  const celdas = new Map<string, { reservas: number; personas: number }>();
  let hash = 2166136261;
  for (let i = 0; i < turnos.length; i++) {
    const turno = turnos[i]!;
    const clave = `${turno.fecha}T${turno.hora}`;
    const celda = celdas.get(clave) ?? { reservas: 0, personas: 0 };
    celda.reservas++;
    if (turno.espera) celda.personas += 1 + turno.chicos;
    celdas.set(clave, celda);
    hash = Math.imul(hash ^ i ^ celda.reservas ^ celda.personas, 16777619) >>> 0;
  }
  return {
    semilla,
    pruebas: turnos.length,
    celdas: celdas.size,
    checksum: hash.toString(16).padStart(8, "0"),
    duracionMs: performance.now() - inicio,
  };
}
