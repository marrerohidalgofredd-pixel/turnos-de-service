# Turnos de service

App para que una familia reserve el service del auto y avise si espera en el local, con panel para el encargado.

## Cómo correr

```bash
bun install
bun run dev      # abre http://localhost:8080
bunx vitest run  # pruebas de reglas de cupos y sala
```

## Datos

Todo se guarda en el navegador (localStorage). En el primer arranque se cargan **datos de ejemplo**:
- 4 servicios (`src/lib/seed.ts`).
- 14 turnos de ejemplo en los próximos días hábiles, con una hora agotada (mañana hábil 09:00).

Para volver a los datos de ejemplo: panel `/admin` → "Reiniciar datos de ejemplo".

## Clave del panel

El panel está en `/admin`.

**Clave de acceso inicial: `taller2026`**

Cómo cambiarla:
1. Desde la app: entrá al panel y usá "Cambiar clave del panel" (pide la clave actual y la nueva). Queda guardada en ese navegador.
2. Clave inicial para todos: editá `ADMIN_PASSWORD` en `src/lib/config.ts`.

Es un candado simple dentro del navegador, no una seguridad real.

## Reglas

- Cada hora tiene 3 lugares; cada auto ocupa un lugar en su hora de entrada.
- Lunes a viernes 8 a 17, sábados 8 a 12, domingos cerrado. No se ofrecen horas pasadas de hoy.

## Criterios de aceptación cubiertos

- Reservar en una hora con 3 lugares baja el contador a 2 sin recargar.
- Hora en cero muestra "Agotada" y no deja reservar; las demás siguen disponibles.
- Sábado sin horas después de las 12; domingo cerrado.
- "¿Cuántos chicos vienen?" aparece solo al elegir "Espero en el local".
- La confirmación cambia su texto según espera o deja el auto.
- El indicador del panel suma solo turnos que esperan ese día (reservante + chicos).
- Cancelar en /admin devuelve el lugar y actualiza el indicador.
- Cada auto ocupa un lugar en su hora de entrada aunque dure más.
- No se ofrecen horas pasadas de hoy; cada fecha nueva arranca con cupo completo.
- Los turnos se mantienen al recargar; usable en celular de 360px.
