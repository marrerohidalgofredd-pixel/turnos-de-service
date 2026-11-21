import { describe, expect, it } from "vitest";
import { franjasDisponibles, horasDelDia, lugaresRestantes, personasEnSala, type Turno } from "@/lib/slots";

const turno = (cambios: Partial<Turno> = {}): Turno => ({
  id: crypto.randomUUID(),
  nombre: "Ana",
  vehiculo: "Fiat Cronos",
  servicioId: "aceite",
  fecha: "2026-11-09",
  hora: 9,
  espera: false,
  chicos: 0,
  ...cambios,
});

describe("Los 4 casos centrales del briefing", () => {
  it("CASO 1: reservar en una hora con 3 lugares baja exactamente a 2", () => {
    expect(lugaresRestantes([], "2026-11-09", 9)).toBe(3);
    expect(lugaresRestantes([turno()], "2026-11-09", 9)).toBe(2);
  });

  it("CASO 2: una hora con 3 reservas queda en 0 y las demás conservan 3", () => {
    const turnos = [turno({ id: "1" }), turno({ id: "2" }), turno({ id: "3" })];
    expect(lugaresRestantes(turnos, "2026-11-09", 9)).toBe(0);
    expect(franjasDisponibles(turnos, "2026-11-09", new Date(2026, 10, 9, 7)).find((f) => f.hora === 9)?.lugares).toBe(0);
    expect(lugaresRestantes(turnos, "2026-11-09", 10)).toBe(3);
  });

  it("CASO 3: sábado termina exactamente a las 12 y domingo tiene 0 franjas", () => {
    expect(horasDelDia("2026-11-07")).toEqual([8, 9, 10, 11, 12]);
    expect(horasDelDia("2026-11-08")).toEqual([]);
  });

  it("CASO 4: sala suma 1 reservante + 2 chicos = 3; cancelar deja 0 y devuelve el lugar", () => {
    const espera = turno({ espera: true, chicos: 2 });
    const deja = turno({ espera: false, chicos: 5 });
    expect(personasEnSala([espera, deja], "2026-11-09")).toBe(3);
    const cancelados = [espera, deja].filter((t) => t.id !== espera.id);
    expect(personasEnSala(cancelados, "2026-11-09")).toBe(0);
    expect(lugaresRestantes(cancelados, "2026-11-09", 9)).toBe(2);
  });
});
