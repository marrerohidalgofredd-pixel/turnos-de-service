import { horasDelDia, proximosDias, type Servicio, type Turno } from "./slots";

export const SERVICIOS_EJEMPLO: Servicio[] = [
  { id: "aceite", nombre: "Cambio de aceite y filtros", duracion: 40, precioDesde: 100000 },
  { id: "caja-auto", nombre: "Cambio de aceite de caja automática", duracion: 60, precioDesde: 220000, ayuda: "Se recomienda cada 70.000 km" },
  { id: "dialisis", nombre: "Limpieza de caja con máquina de diálisis", duracion: 90, precioDesde: 320000, ayuda: "Saca casi por completo el aceite viejo" },
  { id: "niveles", nombre: "Control de niveles", duracion: 20, precioDesde: 0 },
];

const NOMBRES = ["Lucía", "Martín", "Sofía", "Diego", "Valentina", "Joaquín", "Camila", "Tomás", "Julieta", "Nicolás", "Florencia", "Matías", "Agustina", "Federico"];
const AUTOS = ["Peugeot 208", "Fiat Cronos", "Toyota Corolla", "Chevrolet Tracker"];

/** 14 turnos de ejemplo en los próximos días hábiles; la primera hora usada queda agotada. */
export function crearTurnosEjemplo(hoy: Date): Turno[] {
  const dias = proximosDias(hoy, 14).slice(1).filter((d) => horasDelDia(d).length > 0);
  const turnos: Turno[] = [];
  const push = (i: number, fecha: string, hora: number) =>
    turnos.push({
      id: `ej-${i}`,
      nombre: NOMBRES[i]!,
      vehiculo: AUTOS[i % 4]!,
      servicioId: SERVICIOS_EJEMPLO[i % 4]!.id,
      fecha,
      hora,
      espera: i % 3 !== 0,
      chicos: i % 3 !== 0 ? i % 3 : 0,
    });
  // Hora agotada: mañana hábil 9:00 con 3 turnos
  for (let i = 0; i < 3; i++) push(i, dias[0]!, 9);
  const resto = [10, 11, 8, 14, 15, 10, 9, 11, 16, 8, 10];
  for (let i = 3; i < 14; i++) push(i, dias[Math.floor((i - 3) / 3) % dias.length]!, resto[i - 3]!);
  return turnos;
}
