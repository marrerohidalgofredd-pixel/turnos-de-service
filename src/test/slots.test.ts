import { describe, expect, it } from "vitest";
import { franjasDisponibles, horasDelDia, lugaresRestantes, personasEnSala, type Turno } from "@/lib/slots";

const t = (p: Partial<Turno>): Turno => ({ id: Math.random().toString(), nombre: "A", vehiculo: "V", servicioId: "s", fecha: "2026-11-09", hora: 9, espera: false, chicos: 0, ...p });

describe("cupos y horarios", () => {
  it("una reserva baja de 3 a 2 lugares", () => {
    expect(lugaresRestantes([], "2026-11-09", 9)).toBe(3);
    expect(lugaresRestantes([t({})], "2026-11-09", 9)).toBe(2);
  });
  it("hora con 3 turnos queda en 0 y las demás siguen libres", () => {
    const ts = [t({}), t({}), t({})];
    expect(lugaresRestantes(ts, "2026-11-09", 9)).toBe(0);
    expect(lugaresRestantes(ts, "2026-11-09", 10)).toBe(3);
  });
  it("sábado termina a las 12 y domingo cerrado", () => {
    expect(Math.max(...horasDelDia("2026-11-07"))).toBe(12);
    expect(horasDelDia("2026-11-08")).toEqual([]);
    expect(horasDelDia("2026-11-09")).toEqual([8, 9, 10, 11, 12, 13, 14, 15, 16, 17]);
  });
  it("no ofrece horas pasadas de hoy; otra fecha arranca completa", () => {
    const ahora = new Date(2026, 10, 9, 13, 30);
    expect(franjasDisponibles([], "2026-11-09", ahora).map((f) => f.hora)).toEqual([14, 15, 16, 17]);
    expect(franjasDisponibles([t({})], "2026-11-10", ahora).every((f) => f.lugares === 3)).toBe(true);
  });
  it("sala suma reservante + chicos solo de quienes esperan ese día", () => {
    const ts = [t({ espera: true, chicos: 2 }), t({ espera: false, chicos: 5 }), t({ espera: true, chicos: 0, fecha: "2026-11-10" })];
    expect(personasEnSala(ts, "2026-11-09")).toBe(3);
    expect(personasEnSala(ts.slice(1), "2026-11-09")).toBe(0);
  });
});
