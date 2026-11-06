import { useEffect, useState } from "react";
import { crearTurnosEjemplo, SERVICIOS_EJEMPLO } from "./seed";
import { ADMIN_PASSWORD } from "./config";
import type { Servicio, Turno } from "./slots";

const K_SERV = "ts.servicios";
const K_TURN = "ts.turnos";
const K_BORR = "ts.borrador";
const K_ADMIN = "ts.admin";
const EVT = "ts-change";

export type Borrador = {
  servicioId?: string;
  fecha?: string;
  hora?: number;
  ultimoTurnoId?: string;
};

function read<T>(k: string, fb: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : fb;
  } catch {
    return fb;
  }
}
function write(k: string, v: unknown) {
  localStorage.setItem(k, JSON.stringify(v));
  window.dispatchEvent(new Event(EVT));
}

export function asegurarDatos() {
  if (!localStorage.getItem(K_SERV)) localStorage.setItem(K_SERV, JSON.stringify(SERVICIOS_EJEMPLO));
  if (!localStorage.getItem(K_TURN)) localStorage.setItem(K_TURN, JSON.stringify(crearTurnosEjemplo(new Date())));
}

export function reiniciarDatos() {
  localStorage.removeItem(K_SERV);
  localStorage.removeItem(K_TURN);
  localStorage.removeItem(K_BORR);
  asegurarDatos();
  window.dispatchEvent(new Event(EVT));
}

type Snap = { listo: boolean; servicios: Servicio[]; turnos: Turno[]; borrador: Borrador; admin: boolean };

function snap(): Snap {
  return {
    listo: true,
    servicios: read<Servicio[]>(K_SERV, []),
    turnos: read<Turno[]>(K_TURN, []),
    borrador: read<Borrador>(K_BORR, {}),
    admin: sessionStorage.getItem(K_ADMIN) === "1",
  };
}

export function useStore() {
  const [s, setS] = useState<Snap>({ listo: false, servicios: [], turnos: [], borrador: {}, admin: false });
  useEffect(() => {
    asegurarDatos();
    const up = () => setS(snap());
    up();
    window.addEventListener(EVT, up);
    window.addEventListener("storage", up);
    return () => {
      window.removeEventListener(EVT, up);
      window.removeEventListener("storage", up);
    };
  }, []);
  return s;
}

export function setBorrador(b: Borrador) {
  write(K_BORR, b);
}

export function agregarTurno(t: Turno) {
  write(K_TURN, [...read<Turno[]>(K_TURN, []), t]);
}

export function cancelarTurno(id: string) {
  write(K_TURN, read<Turno[]>(K_TURN, []).filter((t) => t.id !== id));
}

export function setAdmin(ok: boolean) {
  if (ok) sessionStorage.setItem(K_ADMIN, "1");
  else sessionStorage.removeItem(K_ADMIN);
  window.dispatchEvent(new Event(EVT));
}

const K_CLAVE = "ts.clave";
export function claveActual(): string {
  return localStorage.getItem(K_CLAVE) || ADMIN_PASSWORD;
}
export function cambiarClave(nueva: string) {
  localStorage.setItem(K_CLAVE, nueva);
}
