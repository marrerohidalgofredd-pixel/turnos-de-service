import { describe, expect, it } from "vitest";
import { aplicarOperaciones, estadoAl, fusionarOperaciones, LIMITE_HISTORIAL, type Operacion } from "@/lib/historial";
import type { Turno } from "@/lib/slots";

const turno = (id: string, hora = 9): Turno => ({
  id,
  nombre: id,
  vehiculo: "Fiat Cronos",
  servicioId: "aceite",
  fecha: "2026-11-09",
  hora,
  espera: true,
  chicos: 0,
});

const reservar = (id: string, timestamp: number, hora = 9): Operacion => ({
  id: `op-${id}`,
  tipo: "reservar",
  turno: turno(id, hora),
  timestamp,
  actor: "prueba",
});

const reiniciar = (n: number, timestamp: number): Operacion => ({
  id: `reset-${n}`,
  tipo: "reiniciar",
  turnos: [turno(`turno-${n}`)],
  timestamp,
  actor: "prueba",
});

function deshacer(registro: Operacion[], timestamp: number): Operacion[] {
  const objetivo = aplicarOperaciones(registro).objetivoDeshacer;
  if (!objetivo) return registro;
  return [...registro, { id: `undo-${timestamp}`, tipo: "deshacer", objetivo, timestamp, actor: "prueba" }];
}

describe("historial persistente y concurrencia", () => {
  it("deshacer una reserva devuelve el lugar y rehacer lo vuelve a ocupar", () => {
    const base = reservar("a", 1);
    const deshecho = deshacer([base], 2);
    expect(aplicarOperaciones(deshecho).turnos).toHaveLength(0);
    const rehecho = [...deshecho, { id: "redo-3", tipo: "rehacer", objetivo: "op-a", timestamp: 3, actor: "prueba" } satisfies Operacion];
    expect(aplicarOperaciones(rehecho).turnos.map((t) => t.id)).toEqual(["a"]);
  });

  it("conserva exactamente 50 pasos de deshacer", () => {
    let registro = Array.from({ length: 55 }, (_, i) => reiniciar(i, i + 1));
    for (let i = 0; i < LIMITE_HISTORIAL; i++) registro = deshacer(registro, 100 + i);
    expect(aplicarOperaciones(registro).turnos[0]?.id).toBe("turno-4");
    expect(aplicarOperaciones(registro).pasosDeshacer).toBe(0);
    expect(deshacer(registro, 200)).toHaveLength(registro.length);
  });

  it("una acción nueva invalida el rehacer anterior", () => {
    let registro = deshacer([reservar("a", 1)], 2);
    expect(aplicarOperaciones(registro).pasosRehacer).toBe(1);
    registro = [...registro, reservar("b", 3)];
    expect(aplicarOperaciones(registro).pasosRehacer).toBe(0);
  });

  it("resuelve cuatro reservas concurrentes para cupo 3 en el mismo orden en ambas pestañas", () => {
    const a = [reservar("a", 1), reservar("b", 1)];
    const b = [reservar("c", 1), reservar("d", 1)];
    const desdeA = aplicarOperaciones(fusionarOperaciones(a, b));
    const desdeB = aplicarOperaciones(fusionarOperaciones(b, a));
    expect(desdeA.turnos).toHaveLength(3);
    expect(desdeA.turnos).toEqual(desdeB.turnos);
    expect(desdeA.rechazadas).toEqual(desdeB.rechazadas);
    expect(desdeA.rechazadas).toHaveLength(1);
  });

  it("deshacer una cancelación restaura el mismo turno", () => {
    const cancelar: Operacion = { id: "cancel-a", tipo: "cancelar", turnoId: "a", timestamp: 2, actor: "prueba" };
    const registro = deshacer([reservar("a", 1), cancelar], 3);
    expect(aplicarOperaciones(registro).turnos.map((t) => t.id)).toEqual(["a"]);
  });

  it("reconstruye el estado al instante pedido sin cambiar el presente", () => {
    const registro = [reservar("a", 100), reservar("b", 200)];
    expect(estadoAl(registro, 150).map((t) => t.id)).toEqual(["a"]);
    expect(aplicarOperaciones(registro).turnos).toHaveLength(2);
  });

  it("ignores operaciones duplicadas, cancelaciones inexistentes e ids de turno repetidos", () => {
    const a = reservar("a", 1);
    const cancelarDosVeces: Operacion[] = [
      a,
      a,
      { id: "cancel-1", tipo: "cancelar", turnoId: "inexistente", timestamp: 2, actor: "prueba" },
      { id: "otra-op", tipo: "reservar", turno: turno("a"), timestamp: 3, actor: "prueba" },
    ];
    const resultado = aplicarOperaciones(cancelarDosVeces);
    expect(resultado.turnos).toHaveLength(1);
    expect(resultado.rechazadas).toEqual(["cancel-1", "otra-op"]);
  });

  it("ignora deshacer o rehacer con un objetivo que no está al tope", () => {
    const registro: Operacion[] = [
      reservar("a", 1),
      { id: "undo-invalido", tipo: "deshacer", objetivo: "otra", timestamp: 2, actor: "prueba" },
      { id: "redo-invalido", tipo: "rehacer", objetivo: "otra", timestamp: 3, actor: "prueba" },
    ];
    expect(aplicarOperaciones(registro).turnos).toHaveLength(1);
  });
});
