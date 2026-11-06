import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarPlus, Coffee, KeyRound, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pasos, Vacio } from "@/components/SiteHeader";
import { useStore } from "@/lib/store";
import { formatoHora, fromISO, generarICS } from "@/lib/slots";

export const Route = createFileRoute("/confirmacion")({
  head: () => ({
    meta: [
      { title: "Turno confirmado · Turnos de service" },
      { name: "description", content: "Tu turno quedó reservado." },
      { property: "og:title", content: "Turno confirmado · Turnos de service" },
      { property: "og:description", content: "Tu turno quedó reservado." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Confirmacion,
});

function Confirmacion() {
  const { listo, servicios, turnos, borrador } = useStore();
  if (!listo) return null;
  const t = turnos.find((x) => x.id === borrador.ultimoTurnoId);
  const s = t && servicios.find((x) => x.id === t.servicioId);
  if (!t || !s) return <Vacio titulo="No hay un turno reciente"><Link to="/" className="font-semibold text-primary underline">Reservar uno</Link></Vacio>;
  const cuando = `${fromISO(t.fecha).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" })} a las ${formatoHora(t.hora)}`;
  const texto = `Turno de service: ${s.nombre} para el ${t.vehiculo}, el ${cuando}. ${t.espera ? `Esperamos en el local (${1 + t.chicos} personas).` : "Dejo el auto."}`;

  function ics() {
    const blob = new Blob([generarICS(t!, s!)], { type: "text/calendar" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "turno-service.ics";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div>
      <Pasos actual={4} />
      <div className="rounded-3xl bg-board p-6 text-primary-foreground shadow-card">
        {t.espera ? <Coffee className="h-10 w-10 text-accent" /> : <KeyRound className="h-10 w-10 text-accent" />}
        <h1 className="mt-3 font-display text-2xl font-extrabold">¡Listo, {t.nombre}!</h1>
        <p className="mt-2 text-lg">
          {t.espera ? "Mientras esperás, te convidamos un café y hay juegos para los chicos" : "Dejá el auto y volvé cuando te avisemos"}
        </p>
      </div>
      <div className="mt-4 rounded-2xl bg-card p-5 text-sm shadow-card">
        <p className="font-display font-semibold">{s.nombre}</p>
        <p className="text-muted-foreground">{t.vehiculo} · {cuando}</p>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Button size="lg" variant="outline" className="rounded-xl" onClick={ics}><CalendarPlus />Descargar .ics</Button>
        <Button size="lg" className="rounded-xl" asChild>
          <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer"><MessageCircle />Compartir por WhatsApp</a>
        </Button>
      </div>
      <Link to="/" className="mt-6 block text-center text-sm text-primary underline">Reservar otro service</Link>
    </div>
  );
}
