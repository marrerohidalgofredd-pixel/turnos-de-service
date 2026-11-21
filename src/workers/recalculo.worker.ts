import { recalcularSemilla, SEMILLA_REVISION, CANTIDAD_PRUEBAS } from "@/lib/recalculo";

type Pedido = { semilla?: number; cantidad?: number };
const contexto = globalThis as unknown as {
  onmessage: ((evento: MessageEvent<Pedido>) => void) | null;
  postMessage: (mensaje: unknown) => void;
};

contexto.onmessage = (evento) => {
  const { semilla = SEMILLA_REVISION, cantidad = CANTIDAD_PRUEBAS } = evento.data;
  contexto.postMessage({ tipo: "iniciado", pruebas: cantidad });
  const resultado = recalcularSemilla(semilla, cantidad);
  contexto.postMessage({ tipo: "terminado", resultado });
};
