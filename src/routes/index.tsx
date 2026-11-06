import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Clock, Droplets } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pasos, Vacio } from "@/components/SiteHeader";
import { setBorrador, useStore } from "@/lib/store";
import { formatoPrecio } from "@/lib/slots";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Reservá el service de tu auto" },
      { name: "description", content: "Elegí el service, la hora y si esperás en el local con la familia." },
      { property: "og:title", content: "Reservá el service de tu auto" },
      { property: "og:description", content: "Elegí el service, la hora y si esperás en el local con la familia." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const { listo, servicios } = useStore();
  const nav = useNavigate();
  return (
    <div>
      <Pasos actual={1} />
      <h1 className="font-display text-3xl font-extrabold leading-tight">¿Qué le hacemos al auto hoy?</h1>
      <p className="mt-1 text-muted-foreground">Elegí un service y después la hora que te quede cómoda.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {listo && servicios.length === 0 && <Vacio titulo="Todavía no hay servicios cargados" />}
        {servicios.map((s) => (
          <article key={s.id} className="flex flex-col rounded-2xl bg-card p-5 shadow-card">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-muted text-primary"><Droplets className="h-5 w-5" /></span>
              <div>
                <h2 className="font-display text-lg font-semibold leading-snug">{s.nombre}</h2>
                {s.ayuda && <p className="mt-1 text-sm text-accent">{s.ayuda}</p>}
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="flex items-center gap-1 text-muted-foreground"><Clock className="h-4 w-4" />{s.duracion} min</span>
              <span className="font-display font-bold text-primary">{formatoPrecio(s.precioDesde)}</span>
            </div>
            <Button className="mt-4 rounded-xl" size="lg" onClick={() => { setBorrador({ servicioId: s.id }); nav({ to: "/horario" }); }}>
              Reservar este service
            </Button>
          </article>
        ))}
      </div>
    </div>
  );
}
