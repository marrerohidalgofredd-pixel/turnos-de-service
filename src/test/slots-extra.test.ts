import { describe, expect, it } from "vitest";
import {
  formatoHora,
  formatoPrecio,
  fromISO,
  generarICS,
  proximosDias,
  toISO,
  type Servicio,
  type Turno,
} from "@/lib/slots";

const turno: Turno = {
  id: "turno-1",
  nombre: "Ana",
  vehiculo: "Fiat Cronos",
  servicioId: "aceite",
  fecha: "2026-11-09",
  hora: 9,
  espera: true,
  chicos: 2,
};
const servicio: Servicio = { id: "aceite", nombre: "Cambio de aceite y filtros", duracion: 40, precioDesde: 100000 };

describe("fechas, formatos y calendario", () => {
  it("convierte fechas locales sin correr el día y lista 14 jornadas", () => {
    const hoy = new Date(2026, 10, 21, 23, 30);
    const dias = proximosDias(hoy);
    expect(dias).toHaveLength(14);
    expect(dias[0]).toBe("2026-11-21");
    expect(dias[13]).toBe("2026-12-04");
    expect(toISO(fromISO("2026-11-21"))).toBe("2026-11-21");
  });

  it("formatea precios con valores exactos y horas con dos dígitos", () => {
    expect(formatoPrecio(0)).toBe("Sin cargo");
    expect(formatoPrecio(100000)).toBe("desde $100.000");
    expect(formatoHora(8)).toBe("08:00");
    expect(formatoHora(17)).toBe("17:00");
  });

  it("genera un .ics de 09:00 a 09:40 con el texto de espera", () => {
    const ics = generarICS(turno, servicio);
    expect(ics).toContain("DTSTART:20261109T090000");
    expect(ics).toContain("DTEND:20261109T094000");
    expect(ics).toContain("SUMMARY:Cambio de aceite y filtros - Fiat Cronos");
    expect(ics).toContain("DESCRIPTION:Espero en el local");
    expect(ics).toContain("UID:turno-1@turnos-service");
  });

  it("el .ics de quien deja el auto cambia la descripción y cruza la hora si dura 90 minutos", () => {
    const ics = generarICS({ ...turno, espera: false }, { ...servicio, duracion: 90 });
    expect(ics).toContain("DTEND:20261109T103000");
    expect(ics).toContain("DESCRIPTION:Dejo el auto");
  });
});
