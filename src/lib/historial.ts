import { CUPO_POR_HORA, type Turno } from "./slots";

export const LIMITE_HISTORIAL = 50;

type OperacionComun = {
  id: string;
  timestamp: number;
  actor: string;
};

export type OperacionBase =
  | (OperacionComun & { tipo: "reservar"; turno: Turno })
  | (OperacionComun & { tipo: "cancelar"; turnoId: string })
  | (OperacionComun & { tipo: "reiniciar"; turnos: Turno[] });

export type OperacionHistorial =
  | (OperacionComun & { tipo: "deshacer"; objetivo: string })
  | (OperacionComun & { tipo: "rehacer"; objetivo: string });

export type Operacion = OperacionBase | OperacionHistorial;

export type ResultadoHistorial = {
  turnos: Turno[];
  rechazadas: string[];
  pasosDeshacer: number;
  pasosRehacer: number;
  objetivoDeshacer?: string;
  objetivoRehacer?: string;
};

type Paso = {
  operacion: OperacionBase;
  antes: Turno[];
  despues: Turno[];
};

function comparar(a: Operacion, b: Operacion): number {
  return a.timestamp - b.timestamp || a.id.localeCompare(b.id);
}

/** Une registros de pestañas sin duplicar y con un orden idéntico en todas. */
export function fusionarOperaciones(...registros: Operacion[][]): Operacion[] {
  const unicas = new Map<string, Operacion>();
  for (const registro of registros) {
    for (const operacion of registro) unicas.set(operacion.id, operacion);
  }
  return [...unicas.values()].sort(comparar);
}

function aplicarBase(turnos: Turno[], operacion: OperacionBase): { turnos: Turno[]; aceptada: boolean } {
  if (operacion.tipo === "reiniciar") return { turnos: [...operacion.turnos], aceptada: true };
  if (operacion.tipo === "cancelar") {
    const existe = turnos.some((t) => t.id === operacion.turnoId);
    return existe
      ? { turnos: turnos.filter((t) => t.id !== operacion.turnoId), aceptada: true }
      : { turnos, aceptada: false };
  }
  const { turno } = operacion;
  const repetido = turnos.some((t) => t.id === turno.id);
  const ocupados = turnos.filter((t) => t.fecha === turno.fecha && t.hora === turno.hora).length;
  return !repetido && ocupados < CUPO_POR_HORA
    ? { turnos: [...turnos, turno], aceptada: true }
    : { turnos, aceptada: false };
}

/**
 * Reproduce el registro completo. Las reservas concurrentes se ordenan por
 * timestamp e id: con cupo 3, la cuarta queda rechazada igual en cada pestaña.
 * Deshacer/rehacer usa pilas LIFO persistentes de hasta 50 pasos.
 */
export function aplicarOperaciones(registro: Operacion[]): ResultadoHistorial {
  let turnos: Turno[] = [];
  const rechazadas: string[] = [];
  let deshacerPila: Paso[] = [];
  let rehacerPila: Paso[] = [];

  for (const operacion of fusionarOperaciones(registro)) {
    if (operacion.tipo === "deshacer") {
      const ultimo = deshacerPila.at(-1);
      if (ultimo?.operacion.id === operacion.objetivo) {
        deshacerPila.pop();
        turnos = ultimo.antes;
        rehacerPila.push(ultimo);
      }
      continue;
    }
    if (operacion.tipo === "rehacer") {
      const ultimo = rehacerPila.at(-1);
      if (ultimo?.operacion.id === operacion.objetivo) {
        rehacerPila.pop();
        turnos = ultimo.despues;
        deshacerPila.push(ultimo);
      }
      continue;
    }

    const antes = turnos;
    const resultado = aplicarBase(turnos, operacion);
    if (!resultado.aceptada) {
      rechazadas.push(operacion.id);
      continue;
    }
    turnos = resultado.turnos;
    deshacerPila.push({ operacion, antes, despues: turnos });
    if (deshacerPila.length > LIMITE_HISTORIAL) deshacerPila.shift();
    rehacerPila = [];
  }

  return {
    turnos,
    rechazadas,
    pasosDeshacer: deshacerPila.length,
    pasosRehacer: rehacerPila.length,
    ...(deshacerPila.length ? { objetivoDeshacer: deshacerPila.at(-1)!.operacion.id } : {}),
    ...(rehacerPila.length ? { objetivoRehacer: rehacerPila.at(-1)!.operacion.id } : {}),
  };
}

/** Reconstruye el estado sin alterar el presente. */
export function estadoAl(registro: Operacion[], timestamp: number): Turno[] {
  return aplicarOperaciones(registro.filter((operacion) => operacion.timestamp <= timestamp)).turnos;
}
