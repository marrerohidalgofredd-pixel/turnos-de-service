import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Pasos, Vacio } from "@/components/SiteHeader";
import { setBorrador, useStore } from "@/lib/store";
import { formatoHora, franjasDisponibles, fromISO, horasDelDia, proximosDias, toISO } from "@/lib/slots";

export const Route = createFileRoute("/horario")({
  head: () => ({
    meta: [
      { title: "Elegí el horario · Turnos de service" },
      { name: "description", content: "Horarios libres de las próximas dos semanas." },
      { property: "og:title", content: "Elegí el horario · Turnos de service" },
      { property: "og:description", content: "Horarios libres de las próximas dos semanas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Horario,
});

function Horario() {
  const { listo, servicios, turnos, borrador } = useStore();
  const nav = useNavigate();
  const [ahora, setAhora] = useState<Date | null>(null);
  const [fecha, setFecha] = useState<string>("");
  useEffect(() => { const d = new Date(); setAhora(d); setFecha(toISO(d)); }, []);
  if (!listo || !ahora) return null;
  const servicio = servicios.find((s) => s.id === borrador.servicioId);
  if (!servicio)
    return <Vacio titulo="Todavía no elegiste un service"><Link to="/" className="font-semibold text-primary underline">Elegí uno acá</Link></Vacio>;

  const dias = proximosDias(ahora, 14);
  const franjas = franjasDisponibles(turnos, fecha, ahora);
  const cerrado = horasDelDia(fecha).length === 0;

  return (
    <div>
      <Pasos actual={2} />
      <h1 className="font-display text-2xl font-extrabold">¿Cuándo venís?</h1>
      <p className="text-sm text-muted-foreground">{servicio.nombre}</p>
      <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-2">
        {dias.map((d) => {
          const dt = fromISO(d);
          const dom = dt.getDay() === 0;
          const sel = d === fecha;
          return (
            <button key={d} onClick={() => setFecha(d)}
              className={`flex w-16 shrink-0 flex-col items-center rounded-xl py-2 text-sm shadow-card ${sel ? "bg-primary text-primary-foreground" : "bg-card"} ${dom ? "opacity-60" : ""}`}>
              <span className="text-xs capitalize">{dt.toLocaleDateString("es-AR", { weekday: "short" })}</span>
              <span className="font-display text-xl font-bold">{dt.getDate()}</span>
              <span className="text-[10px]">{dom ? "Cerrado" : dt.toLocaleDateString("es-AR", { month: "short" })}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-4 grid gap-3">
        {cerrado ? <Vacio titulo="Los domingos estamos cerrados">Elegí otro día.</Vacio>
          : franjas.length === 0 ? <Vacio titulo="No quedan horas para este día">Probá con mañana.</Vacio>
          : franjas.map(({ hora, lugares }) => (
            <div key={hora} className="flex items-center justify-between rounded-2xl bg-card p-4 shadow-card">
              <div>
                <p className="font-display text-xl font-bold">{formatoHora(hora)}</p>
                <p className={`text-sm ${lugares === 0 ? "font-semibold text-destructive" : "text-muted-foreground"}`}>
                  {lugares === 0 ? "Agotada" : `${lugares} ${lugares === 1 ? "lugar" : "lugares"}`}
                </p>
              </div>
              {lugares > 0 && (
                <Button className="rounded-xl" onClick={() => { setBorrador({ ...borrador, fecha, hora }); nav({ to: "/datos" }); }}>
                  Elegir esta hora
                </Button>
              )}
            </div>
          ))}
      </div>
    </div>
  );
}
