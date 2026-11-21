import { useEffect, useState } from "react";
import { crearTurnosEjemplo, SERVICIOS_EJEMPLO } from "./seed";
import { ADMIN_PASSWORD } from "./config";
import type { Servicio, Turno } from "./slots";
import {
  aplicarOperaciones,
  estadoAl,
  fusionarOperaciones,
  type Operacion,
  type ResultadoHistorial,
} from "./historial";

const K_SERV = "ts.servicios";
const K_TURN = "ts.turnos";
const K_BORR = "ts.borrador";
const K_ADMIN = "ts.admin";
const K_OPS = "ts.operaciones.v1";
const EVT = "ts-change";
const CANAL = "turnos-service-sync";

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

function leerRegistro(): Operacion[] {
  return fusionarOperaciones(read<Operacion[]>(K_OPS, []));
}

let canal: BroadcastChannel | null | undefined;
function obtenerCanal(): BroadcastChannel | null {
  if (canal === undefined) canal = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(CANAL);
  return canal;
}

function escribirEspejo(registro: Operacion[]) {
  localStorage.setItem(K_TURN, JSON.stringify(aplicarOperaciones(registro).turnos));
}

export function asegurarDatos() {
  if (!localStorage.getItem(K_SERV)) localStorage.setItem(K_SERV, JSON.stringify(SERVICIOS_EJEMPLO));
  if (!localStorage.getItem(K_OPS)) {
    const iniciales = read<Turno[]>(K_TURN, crearTurnosEjemplo(new Date()));
    const inicial: Operacion = {
      id: "carga-inicial",
      tipo: "reiniciar",
      turnos: iniciales,
      timestamp: Date.now(),
      actor: "sistema",
    };
    localStorage.setItem(K_OPS, JSON.stringify([inicial]));
  }
  escribirEspejo(leerRegistro());
}

/** Combina lo recibido con lo local; escribe solo si la unión aporta algo nuevo. */
function sincronizarRegistro(recibido: Operacion[], difundir = false): Operacion[] {
  const actual = leerRegistro();
  const fusionado = fusionarOperaciones(actual, recibido);
  if (JSON.stringify(fusionado) !== JSON.stringify(actual)) {
    localStorage.setItem(K_OPS, JSON.stringify(fusionado));
  }
  escribirEspejo(fusionado);
  if (difundir) obtenerCanal()?.postMessage(fusionado);
  window.dispatchEvent(new Event(EVT));
  return fusionado;
}

function operacionConOrden(operacion: Operacion, registro: Operacion[]): Operacion {
  const maximo = registro.reduce((max, op) => Math.max(max, op.timestamp), 0);
  return { ...operacion, timestamp: Math.max(operacion.timestamp, maximo + 1) };
}

function confirmarOperacion(operacion: Operacion): ResultadoHistorial {
  asegurarDatos();
  const registro = leerRegistro();
  const siguiente = fusionarOperaciones(registro, [operacionConOrden(operacion, registro)]);
  return aplicarOperaciones(sincronizarRegistro(siguiente, true));
}

function claveBorrador(): string {
  return `${K_BORR}.${obtenerActor()}`;
}

export function reiniciarDatos() {
  localStorage.setItem(K_SERV, JSON.stringify(SERVICIOS_EJEMPLO));
  localStorage.removeItem(K_BORR);
  localStorage.removeItem(claveBorrador());
  confirmarOperacion({
    id: crypto.randomUUID(),
    tipo: "reiniciar",
    turnos: crearTurnosEjemplo(new Date()),
    timestamp: Date.now(),
    actor: obtenerActor(),
  });
}

export function turnosEn(timestamp: number): Turno[] {
  return estadoAl(leerRegistro(), timestamp);
}

type Snap = {
  listo: boolean;
  servicios: Servicio[];
  turnos: Turno[];
  borrador: Borrador;
  admin: boolean;
  registro: Operacion[];
  historial: ResultadoHistorial;
};

const HISTORIAL_VACIO: ResultadoHistorial = {
  turnos: [],
  rechazadas: [],
  pasosDeshacer: 0,
  pasosRehacer: 0,
};

function snap(): Snap {
  const registro = leerRegistro();
  const historial = aplicarOperaciones(registro);
  return {
    listo: true,
    servicios: read<Servicio[]>(K_SERV, []),
    turnos: historial.turnos,
    borrador: read<Borrador>(claveBorrador(), read<Borrador>(K_BORR, {})),
    admin: sessionStorage.getItem(K_ADMIN) === "1",
    registro,
    historial,
  };
}

export function useStore() {
  const [s, setS] = useState<Snap>({
    listo: false,
    servicios: [],
    turnos: [],
    borrador: {},
    admin: false,
    registro: [],
    historial: HISTORIAL_VACIO,
  });
  useEffect(() => {
    asegurarDatos();
    const up = () => setS(snap());
    const almacenamiento = (evento: StorageEvent) => {
      if (evento.key === K_OPS && evento.newValue) {
        try {
          sincronizarRegistro(JSON.parse(evento.newValue) as Operacion[]);
        } catch {
          // Un valor externo inválido no debe romper la pestaña.
        }
      }
      up();
    };
    const mensaje = (evento: MessageEvent<Operacion[]>) => sincronizarRegistro(evento.data);
    const canalCompartido = obtenerCanal();
    up();
    window.addEventListener(EVT, up);
    window.addEventListener("storage", almacenamiento);
    canalCompartido?.addEventListener("message", mensaje);
    return () => {
      window.removeEventListener(EVT, up);
      window.removeEventListener("storage", almacenamiento);
      canalCompartido?.removeEventListener("message", mensaje);
    };
  }, []);
  return s;
}

export function setBorrador(b: Borrador) {
  write(claveBorrador(), b);
}

let actor: string | undefined;
function obtenerActor(): string {
  if (!actor) actor = crypto.randomUUID();
  return actor;
}

export function agregarTurno(t: Turno): { ok: boolean } {
  const resultado = confirmarOperacion({
    id: crypto.randomUUID(),
    tipo: "reservar",
    turno: t,
    timestamp: Date.now(),
    actor: obtenerActor(),
  });
  return { ok: resultado.turnos.some((turno) => turno.id === t.id) };
}

export function cancelarTurno(id: string) {
  confirmarOperacion({ id: crypto.randomUUID(), tipo: "cancelar", turnoId: id, timestamp: Date.now(), actor: obtenerActor() });
}

export function deshacerTurnos(): boolean {
  const actual = leerRegistro();
  const objetivo = aplicarOperaciones(actual).objetivoDeshacer;
  if (!objetivo) return false;
  confirmarOperacion({ id: crypto.randomUUID(), tipo: "deshacer", objetivo, timestamp: Date.now(), actor: obtenerActor() });
  return true;
}

export function rehacerTurnos(): boolean {
  const actual = leerRegistro();
  const objetivo = aplicarOperaciones(actual).objetivoRehacer;
  if (!objetivo) return false;
  confirmarOperacion({ id: crypto.randomUUID(), tipo: "rehacer", objetivo, timestamp: Date.now(), actor: obtenerActor() });
  return true;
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
