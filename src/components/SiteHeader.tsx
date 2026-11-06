import { Link } from "@tanstack/react-router";
import { Wrench } from "lucide-react";

export function SiteHeader() {
  return (
    <header className="bg-board text-primary-foreground">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
        <Link to="/" className="flex items-center gap-2 font-display text-lg font-bold">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-accent text-accent-foreground">
            <Wrench className="h-5 w-5" />
          </span>
          Turnos de service
        </Link>
        <Link to="/admin" className="text-sm opacity-80 hover:opacity-100">Encargado</Link>
      </div>
    </header>
  );
}

export function Pasos({ actual }: { actual: 1 | 2 | 3 | 4 }) {
  const n = ["Service", "Horario", "Datos", "Listo"];
  return (
    <ol className="mb-5 flex gap-1.5 text-xs">
      {n.map((t, i) => (
        <li key={t} className={`flex-1 rounded-full px-2 py-1 text-center font-semibold ${i + 1 <= actual ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
          {t}
        </li>
      ))}
    </ol>
  );
}

export function Vacio({ titulo, children }: { titulo: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-border bg-card p-8 text-center">
      <p className="font-display text-lg font-semibold">{titulo}</p>
      <div className="mt-2 text-sm text-muted-foreground">{children}</div>
    </div>
  );
}
