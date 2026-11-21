import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Coffee, Eye, EyeOff, KeyRound, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Vacio } from "@/components/SiteHeader";
import { RevisionTecnica } from "@/components/RevisionTecnica";
import { cambiarClave, claveActual, cancelarTurno, reiniciarDatos, setAdmin, useStore } from "@/lib/store";
import { formatoHora, personasEnSala, toISO } from "@/lib/slots";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Panel del encargado · Turnos de service" },
      { name: "description", content: "Turnos del día y personas esperando en la sala." },
      { property: "og:title", content: "Panel del encargado · Turnos de service" },
      { property: "og:description", content: "Turnos del día y personas esperando en la sala." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Admin,
});

function Admin() {
  const { listo, admin, turnos, servicios, registro, historial } = useStore();
  const [clave, setClave] = useState("");
  const [err, setErr] = useState(false);
  const [ver, setVer] = useState(false);
  const [fecha, setFecha] = useState("");
  useEffect(() => setFecha(toISO(new Date())), []);
  if (!listo) return null;

  if (!admin)
    return (
      <form className="mx-auto mt-8 max-w-sm space-y-3 rounded-2xl bg-card p-6 shadow-card"
        onSubmit={(e) => { e.preventDefault(); if (clave === claveActual()) setAdmin(true); else setErr(true); }}>
        <h1 className="font-display text-xl font-bold">Panel del encargado</h1>
        <div className="relative">
          <Input type={ver ? "text" : "password"} placeholder="Clave" value={clave} onChange={(e) => setClave(e.target.value)} aria-label="Clave" className="pr-10" />
          <button type="button" onClick={() => setVer(!ver)} aria-label={ver ? "Ocultar clave" : "Ver clave"} className="absolute inset-y-0 right-0 grid w-10 place-items-center text-muted-foreground hover:text-foreground">
            {ver ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {err && <p className="text-sm text-destructive">Clave incorrecta</p>}
        <Button type="submit" className="w-full rounded-xl">Entrar</Button>
      </form>
    );

  const delDia = turnos.filter((t) => t.fecha === fecha).sort((a, b) => a.hora - b.hora);
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-extrabold">Panel del encargado</h1>
        <Input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="w-auto" aria-label="Día" />
      </div>
      <div className="mt-4 rounded-3xl bg-board p-6 text-primary-foreground shadow-card">
        <p className="flex items-center gap-2 text-sm opacity-90"><Users className="h-4 w-4" />Personas que esperan hoy en la sala</p>
        <p className="font-display text-6xl font-extrabold" data-testid="sala">{personasEnSala(turnos, fecha)}</p>
      </div>
      <div className="mt-4 space-y-3">
        {delDia.length === 0 ? <Vacio titulo="Sin turnos este día" /> : delDia.map((t) => (
          <div key={t.id} className="flex items-center justify-between gap-3 rounded-2xl bg-card p-4 shadow-card">
            <div className="min-w-0">
              <p className="font-display font-semibold">{formatoHora(t.hora)} · {t.nombre}</p>
              <p className="truncate text-sm text-muted-foreground">{t.vehiculo} · {servicios.find((s) => s.id === t.servicioId)?.nombre}</p>
              <p className="mt-1 flex items-center gap-1 text-xs font-semibold">
                {t.espera ? <><Coffee className="h-3.5 w-3.5 text-accent" />Espera{t.chicos > 0 && ` con ${t.chicos} ${t.chicos === 1 ? "chico" : "chicos"}`}</> : <><KeyRound className="h-3.5 w-3.5 text-primary" />Deja el auto</>}
              </p>
            </div>
            <Button variant="outline" size="sm" className="shrink-0 rounded-xl" onClick={() => cancelarTurno(t.id)}>Cancelar turno</Button>
          </div>
        ))}
      </div>
      <RevisionTecnica registro={registro} historial={historial} />
      <CambiarClave />
      <div className="mt-8 flex justify-between text-sm">
        <button className="text-muted-foreground underline" onClick={() => { if (confirm("¿Volver a los datos de ejemplo?")) reiniciarDatos(); }}>Reiniciar datos de ejemplo</button>
        <button className="text-muted-foreground underline" onClick={() => setAdmin(false)}>Salir</button>
      </div>
    </div>
  );
}

function CambiarClave() {
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  return (
    <form className="mt-8 space-y-3 rounded-2xl bg-card p-5 shadow-card"
      onSubmit={(e) => {
        e.preventDefault();
        if (actual !== claveActual()) return setMsg({ ok: false, t: "La clave actual no coincide" });
        if (nueva.trim().length < 4) return setMsg({ ok: false, t: "La nueva clave debe tener al menos 4 caracteres" });
        cambiarClave(nueva.trim());
        setActual(""); setNueva("");
        setMsg({ ok: true, t: "Clave cambiada" });
      }}>
      <h2 className="font-display text-lg font-semibold">Cambiar clave del panel</h2>
      <Input type="password" placeholder="Clave actual" aria-label="Clave actual" value={actual} onChange={(e) => setActual(e.target.value)} />
      <Input type="password" placeholder="Nueva clave" aria-label="Nueva clave" value={nueva} onChange={(e) => setNueva(e.target.value)} />
      {msg && <p className={`text-sm ${msg.ok ? "text-primary" : "text-destructive"}`}>{msg.t}</p>}
      <Button type="submit" variant="outline" className="rounded-xl">Guardar nueva clave</Button>
    </form>
  );
}
