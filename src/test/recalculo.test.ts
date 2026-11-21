import { describe, expect, it } from "vitest";
import {
  CANTIDAD_PRUEBAS,
  crearTurnosSemilla,
  LIMITE_RECALCULO_MS,
  recalcularSemilla,
  SEMILLA_REVISION,
} from "@/lib/recalculo";

describe("recálculo con semilla", () => {
  it("procesa exactamente 24.000 pruebas por debajo de 1,5 segundos", () => {
    const resultado = recalcularSemilla();
    expect(resultado.semilla).toBe(SEMILLA_REVISION);
    expect(resultado.pruebas).toBe(CANTIDAD_PRUEBAS);
    expect(resultado.pruebas).toBe(24000);
    expect(resultado.duracionMs).toBeLessThan(LIMITE_RECALCULO_MS);
    expect(resultado.celdas).toBeGreaterThan(0);
    expect(resultado.checksum).toMatch(/^[0-9a-f]{8}$/);
  });

  it("la misma semilla reproduce exactamente turnos y checksum; otra cambia el resultado", () => {
    const a = recalcularSemilla(1234, 500);
    const b = recalcularSemilla(1234, 500);
    const c = recalcularSemilla(1235, 500);
    expect(a.checksum).toBe(b.checksum);
    expect(a.celdas).toBe(b.celdas);
    expect(c.checksum).not.toBe(a.checksum);
    expect(crearTurnosSemilla(1234, 2)).toEqual(crearTurnosSemilla(1234, 2));
  });
});
