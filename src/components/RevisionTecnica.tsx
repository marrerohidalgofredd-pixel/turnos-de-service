import { useEffect, useRef, useState } from "react";
import { Activity, CheckCircle2, History, Play, Redo2, RotateCcw, Undo2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deshacerTurnos, rehacerTurnos, turnosEn } from "@/lib/store";
import type { Operacion, ResultadoHistorial } from "@/lib/historial";
import { CANTIDAD_PRUEBAS, LIMITE_RECALCULO_MS, SEMILLA_REVISION, type ResultadoRecalculo } from "@/lib/recalculo";
import { formatoHora } from "@/lib/slots";

type ResultadoUI = ResultadoRecalculo & { pausaUI: number; totalUI: number };

export function RevisionTecnica({ registro, historial }: { registro: Operacion[]; historial: ResultadoHistorial }) {
  const [instante, setInstante] = useState("");
  const [corriendo, setCorriendo] = useState(false);
  const [resultado, setResultado] = useState<ResultadoUI | null>(null);
  const [error, setError] = useState("");
  const [pulsaciones, setPulsaciones] = useState(0);
  const workerRef = useRef<Worker | null>(null);
  const intervaloRef = useRef<number | null>(null);

  useEffect(() => () => {
    workerRef.current?.terminate();
    if (intervaloRef.current !== null) window.clearInterval(intervaloRef.current);
  }, []);

  const timestamp = instante ? new Date(instante).getTime() : null;
  const reconstruidos = timestamp === null ? [] : turnosEn(timestamp);

  function ejecutarWorker() {
    setCorriendo(true);
    setResultado(null);
    setError("");
    setPulsaciones(0);
    const worker = new Worker(new URL("../workers/recalculo.worker.ts", import.meta.url), { type: "module" });
    workerRef.current = worker;
    const inicioUI = performance.now();
    let ultimoLatido = inicioUI;
    let pausaUI = 0;
    intervaloRef.current = window.setInterval(() => {
      const ahora = performance.now();
      pausaUI = Math.max(pausaUI, ahora - ultimoLatido);
      ultimoLatido = ahora;
    }, 25);

    const terminar = () => {
      if (intervaloRef.current !== null) window.clearInterval(intervaloRef.current);
      intervaloRef.current = null;
      worker.terminate();
      workerRef.current = null;
      setCorriendo(false);
    };
    worker.onmessage = (evento: MessageEvent<{ tipo: string; resultado?: ResultadoRecalculo }>) => {
      if (evento.data.tipo !== "terminado" || !evento.data.resultado) return;
      setResultado({ ...evento.data.resultado, pausaUI, totalUI: performance.now() - inicioUI });
      terminar();
    };
    worker.onerror = () => {
      setError("No se pudo ejecutar el Worker en este navegador.");
      terminar();
    };
    worker.postMessage({ semilla: SEMILLA_REVISION, cantidad: CANTIDAD_PRUEBAS });
  }

  return (
    <section className="mt-8 rounded-3xl bg-card p-5 shadow-card" aria-labelledby="revision-tecnica">
      <div className="flex items-center gap-2">
        <Activity className="h-5 w-5 text-primary" />
        <h2 id="revision-tecnica" className="font-display text-lg font-semibold">Revisión técnica</h2>
      </div>

      <div className="mt-5 border-t border-border pt-5">
        <h3 className="flex items-center gap-2 font-display font-semibold"><History className="h-4 w-4 text-primary" />Historial y sincronización</h3>
        <p className="mt-1 text-sm text-muted-foreground">Registro compartido: {registro.length} operaciones · hasta 50 pasos. Las pestañas se actualizan solas y una reserva que supera el cupo se rechaza.</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" className="rounded-xl" disabled={!historial.objetivoDeshacer} onClick={() => deshacerTurnos()} data-testid="deshacer">
            <Undo2 />Deshacer ({historial.pasosDeshacer}/50)
          </Button>
          <Button type="button" variant="outline" className="rounded-xl" disabled={!historial.objetivoRehacer} onClick={() => rehacerTurnos()} data-testid="rehacer">
            <Redo2 />Rehacer ({historial.pasosRehacer})
          </Button>
        </div>
        {historial.rechazadas.length > 0 && <p className="mt-2 text-xs text-muted-foreground">{historial.rechazadas.length} operaciones rechazadas por cupo, duplicado u orden.</p>}
        <div className="mt-4 space-y-1.5">
          <Label htmlFor="estado-al">Reconstruir «estado al…»</Label>
          <Input id="estado-al" type="datetime-local" value={instante} onChange={(e) => setInstante(e.target.value)} />
        </div>
        {timestamp !== null && (
          <div className="mt-3 rounded-2xl bg-muted p-4" data-testid="estado-temporal">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold">{reconstruidos.length} turnos al {new Date(timestamp).toLocaleString("es-AR")}</p>
              <button type="button" className="text-xs text-primary underline" onClick={() => setInstante("")}>Volver al presente</button>
            </div>
            <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
              {reconstruidos.map((t) => <li key={t.id}>{formatoHora(t.hora)} · {t.nombre} · {t.vehiculo}</li>)}
            </ul>
          </div>
        )}
      </div>

      <div className="mt-5 border-t border-border pt-5">
        <h3 className="font-display font-semibold">Recálculo en Web Worker</h3>
        <p className="mt-1 text-sm text-muted-foreground">Semilla {SEMILLA_REVISION} · {CANTIDAD_PRUEBAS.toLocaleString("es-AR")} pruebas · objetivo menor a 1,5 s. El cálculo ocurre fuera de la interfaz.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" className="rounded-xl" disabled={corriendo} onClick={ejecutarWorker} data-testid="ejecutar-worker">
            <Play />{corriendo ? "Recalculando…" : "Ejecutar 24.000 pruebas"}
          </Button>
          {corriendo && <Button type="button" variant="outline" className="rounded-xl" onClick={() => setPulsaciones((n) => n + 1)}>Probar respuesta ({pulsaciones})</Button>}
        </div>
        {corriendo && <p className="mt-3 text-sm text-primary" role="status">La interfaz sigue activa mientras se procesa la semilla…</p>}
        {error && <p className="mt-3 flex items-center gap-2 text-sm text-destructive"><XCircle className="h-4 w-4" />{error}</p>}
        {resultado && (
          <div className="mt-3 rounded-2xl bg-muted p-4 text-sm" data-testid="resultado-worker">
            <p className={`flex items-center gap-2 font-semibold ${resultado.duracionMs < LIMITE_RECALCULO_MS ? "text-primary" : "text-destructive"}`}>
              {resultado.duracionMs < LIMITE_RECALCULO_MS ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              {resultado.duracionMs < LIMITE_RECALCULO_MS ? "Objetivo cumplido" : "Superó el objetivo"}: {(resultado.duracionMs / 1000).toFixed(3)} s
            </p>
            <p className="mt-2 text-muted-foreground">{resultado.pruebas.toLocaleString("es-AR")} pruebas · {resultado.celdas} celdas · checksum {resultado.checksum}</p>
            <p className="mt-1 text-xs text-muted-foreground">Total desde la pantalla: {(resultado.totalUI / 1000).toFixed(3)} s · mayor pausa del latido de interfaz: {resultado.pausaUI.toFixed(1)} ms</p>
          </div>
        )}
      </div>

      <p className="mt-5 flex items-start gap-2 text-xs text-muted-foreground"><RotateCcw className="mt-0.5 h-3.5 w-3.5 shrink-0" />El historial y el estado reconstruido se conservan al recargar. La clave y los datos siguen siendo locales de este navegador.</p>
    </section>
  );
}
