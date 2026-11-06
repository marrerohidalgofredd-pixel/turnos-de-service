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

El panel está en `/admin`. La clave por defecto es `taller2026`. Para cambiarla, editá `ADMIN_PASSWORD` en `src/lib/config.ts`.
Es un candado simple dentro del navegador, no una seguridad real.

## Reglas

- Cada hora tiene 3 lugares; cada auto ocupa un lugar en su hora de entrada.
- Lunes a viernes 8 a 17, sábados 8 a 12, domingos cerrado. No se ofrecen horas pasadas de hoy.
