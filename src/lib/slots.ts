export const CUPO_POR_HORA = 3;

export type Servicio = {
  id: string;
  nombre: string;
  duracion: number;
  precioDesde: number;
  ayuda?: string;
};

export type Turno = {
  id: string;
  nombre: string;
  vehiculo: string;
  servicioId: string;
  fecha: string; // YYYY-MM-DD
  hora: number; // 8..17
  espera: boolean;
  chicos: number;
};

export function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function fromISO(s: string): Date {
  const [y = 0, m = 1, d = 1] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Horas de entrada del día: L-V 8..17, sábado 8..12, domingo cerrado. */
export function horasDelDia(fecha: string): number[] {
  const dow = fromISO(fecha).getDay();
  if (dow === 0) return [];
  const fin = dow === 6 ? 12 : 17;
  const out: number[] = [];
  for (let h = 8; h <= fin; h++) out.push(h);
  return out;
}

/** Próximos N días a partir de hoy. */
export function proximosDias(hoy: Date, n = 14): string[] {
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i);
    out.push(toISO(d));
  }
  return out;
}

export function lugaresRestantes(turnos: Turno[], fecha: string, hora: number): number {
  const usados = turnos.filter((t) => t.fecha === fecha && t.hora === hora).length;
  return Math.max(0, CUPO_POR_HORA - usados);
}

/** Franjas ofrecidas: excluye horas ya pasadas si la fecha es hoy. */
export function franjasDisponibles(turnos: Turno[], fecha: string, ahora: Date) {
  const esHoy = fecha === toISO(ahora);
  return horasDelDia(fecha)
    .filter((h) => !esHoy || h > ahora.getHours())
    .map((hora) => ({ hora, lugares: lugaresRestantes(turnos, fecha, hora) }));
}

export function personasEnSala(turnos: Turno[], fecha: string): number {
  return turnos
    .filter((t) => t.fecha === fecha && t.espera)
    .reduce((acc, t) => acc + 1 + (t.chicos || 0), 0);
}

export function formatoPrecio(n: number): string {
  if (n === 0) return "Sin cargo";
  return "desde $" + n.toLocaleString("es-AR");
}

export function formatoHora(h: number): string {
  return `${String(h).padStart(2, "0")}:00`;
}

export function generarICS(t: Turno, servicio: Servicio): string {
  const f = t.fecha.replace(/-/g, "");
  const ini = `${f}T${String(t.hora).padStart(2, "0")}0000`;
  const finDate = new Date(fromISO(t.fecha).getTime());
  finDate.setHours(t.hora, servicio.duracion, 0);
  const fin = `${toISO(finDate).replace(/-/g, "")}T${String(finDate.getHours()).padStart(2, "0")}${String(finDate.getMinutes()).padStart(2, "0")}00`;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Turnos Service//ES",
    "BEGIN:VEVENT",
    `UID:${t.id}@turnos-service`,
    `DTSTART:${ini}`,
    `DTEND:${fin}`,
    `SUMMARY:${servicio.nombre} - ${t.vehiculo}`,
    `DESCRIPTION:${t.espera ? "Espero en el local" : "Dejo el auto"}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
