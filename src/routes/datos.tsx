import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Coffee, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Pasos, Vacio } from "@/components/SiteHeader";
import { agregarTurno, setBorrador, useStore } from "@/lib/store";
import { formatoHora, fromISO, lugaresRestantes } from "@/lib/slots";

export const Route = createFileRoute("/datos")({
  head: () => ({
    meta: [
      { title: "Tus datos · Turnos de service" },
      { name: "description", content: "Contanos quién viene y si esperás en el local." },
      { property: "og:title", content: "Tus datos · Turnos de service" },
      { property: "og:description", content: "Contanos quién viene y si esperás en el local." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Datos,
});

function Datos() {
  const { listo, servicios, turnos, borrador } = useStore();
  const nav = useNavigate();
  const [nombre, setNombre] = useState("");
  const [vehiculo, setVehiculo] = useState("");
  const [espera, setEspera] = useState<boolean | null>(null);
  const [chicos, setChicos] = useState(0);
  const [error, setError] = useState("");
  if (!listo) return null;
  const servicio = servicios.find((s) => s.id === borrador.servicioId);
  if (!servicio || !borrador.fecha || borrador.hora === undefined)
    return <Vacio titulo="Falta elegir service y horario"><Link to="/" className="font-semibold text-primary underline">Empezar</Link></Vacio>;
  const { fecha, hora } = borrador;

  function confirmar(e: React.FormEvent) {
    e.preventDefault();
    if (!nombre.trim() || !vehiculo.trim() || espera === null) return setError("Completá nombre, vehículo y si esperás.");
    if (lugaresRestantes(turnos, fecha!, hora!) === 0) return setError("Esa hora se acaba de llenar. Elegí otra.");
    const id = crypto.randomUUID();
    const resultado = agregarTurno({ id, nombre: nombre.trim(), vehiculo: vehiculo.trim(), servicioId: servicio!.id, fecha: fecha!, hora: hora!, espera, chicos: espera ? chicos : 0 });
    if (!resultado.ok) return setError("Otra pestaña acaba de ocupar el último lugar. Elegí otra hora.");
    setBorrador({ ultimoTurnoId: id });
    nav({ to: "/confirmacion" });
  }

  const opt = (sel: boolean) => `flex flex-1 flex-col items-center gap-1 rounded-xl border-2 p-4 text-sm font-semibold ${sel ? "border-primary bg-muted" : "border-border bg-card"}`;

  return (
    <form onSubmit={confirmar}>
      <Pasos actual={3} />
      <h1 className="font-display text-2xl font-extrabold">Datos del turno</h1>
      <p className="text-sm text-muted-foreground">
        {servicio.nombre} · {fromISO(fecha).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" })} · {formatoHora(hora)}
      </p>
      <div className="mt-5 space-y-4 rounded-2xl bg-card p-5 shadow-card">
        <div className="space-y-1.5"><Label htmlFor="n">Nombre</Label><Input id="n" value={nombre} onChange={(e) => setNombre(e.target.value)} /></div>
        <div className="space-y-1.5"><Label htmlFor="v">Vehículo</Label><Input id="v" placeholder="Ej: Fiat Cronos" value={vehiculo} onChange={(e) => setVehiculo(e.target.value)} /></div>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">¿Esperás en el local o dejás el auto?</legend>
          <div className="flex gap-3">
            <button type="button" className={opt(espera === true)} onClick={() => setEspera(true)}><Coffee className="h-6 w-6 text-accent" />Espero en el local</button>
            <button type="button" className={opt(espera === false)} onClick={() => setEspera(false)}><KeyRound className="h-6 w-6 text-primary" />Dejo el auto</button>
          </div>
        </fieldset>
        {espera === true && (
          <div className="space-y-1.5"><Label htmlFor="c">¿Cuántos chicos vienen?</Label>
            <Input id="c" type="number" min={0} max={10} value={chicos} onChange={(e) => setChicos(Math.max(0, Number(e.target.value) || 0))} /></div>
        )}
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button type="submit" size="lg" className="w-full rounded-xl">Confirmar turno</Button>
      </div>
    </form>
  );
}
