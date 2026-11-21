# Turnos de service

App en español rioplatense para que una familia reserve el service del auto, avise si espera en el local con chicos y comparta la confirmación. Incluye un panel protegido para el encargado, historial de cambios, sincronización entre pestañas y una comprobación de carga en Web Worker.

## 1. Cómo correrla

Requisitos: Node.js 20+ o Bun, y un navegador actual.

```bash
# Instalar dependencias (elegir uno)
bun install
npm install

# Abrir la app en http://localhost:8080
npm run dev

# Suite Vitest + cobertura: comando pedido por la revisión
npm test

# Lo mismo con nombres detallados de cada prueba
npm run test:report
```

`npm test` ejecuta `vitest run --coverage`. Si la cobertura del motor baja del 80 % en líneas, funciones, sentencias o ramas, el comando falla. El informe navegable se genera en `coverage/index.html` y el resumen en `coverage/coverage-summary.json`.

URL de preview: https://id-preview--4751bbfd-3a2e-42db-b19a-421743013f9e.lovable.app

La URL pública definitiva se obtiene con **Publicar** en Lovable. Compartir el proyecto con **partners@kodarvia.com** se hace desde **Compartir** en Lovable; son acciones pendientes del titular del proyecto.

## 2. Pantallas

1. **Inicio (`/`)**: cuatro servicios en tarjetas, duración, precio “desde”, ayuda cuando corresponde y botón “Reservar este service”.
2. **Elegir horario (`/horario`)**: próximos 14 días, domingos cerrados, franjas de una hora con lugares restantes y estado “Agotada” sin botón.
3. **Datos del turno (`/datos`)**: nombre, vehículo, espera/deja el auto y cantidad de chicos solo cuando espera.
4. **Confirmación (`/confirmacion`)**: mensaje específico, resumen, descarga `.ics` y texto listo para WhatsApp.
5. **Panel (`/admin`)**: acceso con clave, selector de día, indicador de personas en sala, turnos y cancelación. Agrega deshacer/rehacer, reconstrucción «estado al…», prueba del Web Worker, cambio de clave y reinicio de datos de ejemplo.

Todos los caminos vacíos tienen mensaje: sin servicio, sin horario elegido, sin horas, sin turnos del día y sin turno reciente.

## 3. Clave del panel

**Clave inicial: `taller2026`**

- Para cambiarla en un navegador: `/admin` → “Cambiar clave del panel” → clave actual → nueva clave (mínimo 4 caracteres).
- Para cambiar la clave inicial del código: editar `ADMIN_PASSWORD` en `src/lib/config.ts` y volver a publicar.
- El cambio desde el panel se guarda como `ts.clave` en ese navegador.
- Es un candado simple del navegador, **no seguridad real** ni protección para datos sensibles.

## 4. Motor y valores exactos

### Servicios de ejemplo

| Servicio | Duración | Precio desde | Ayuda |
|---|---:|---:|---|
| Cambio de aceite y filtros | 40 min | $100.000 | — |
| Cambio de aceite de caja automática | 60 min | $220.000 | Se recomienda cada 70.000 km |
| Limpieza de caja con máquina de diálisis | 90 min | $320.000 | Saca casi por completo el aceite viejo |
| Control de niveles | 20 min | Sin cargo | — |

### Cupos y horarios

- `CUPO_POR_HORA = 3`.
- `lugaresRestantes = max(0, 3 - cantidadDeTurnosEnEsaFechaYHora)`.
- Cada auto ocupa **1 lugar solo en su hora de entrada**, aunque el servicio dure 40, 60 o 90 minutos.
- Lunes a viernes: entradas `08:00, 09:00, …, 17:00` (10 franjas).
- Sábados: `08:00, 09:00, 10:00, 11:00, 12:00` (5 franjas).
- Domingos: `0` franjas, cerrado.
- Si la fecha es hoy, solo se ofrecen horas con `hora > horaActual`; las horas ya pasadas no aparecen.
- Una fecha nueva arranca con cupo completo; cancelar devuelve un lugar sin recargar.

### Sala de espera

Para la fecha seleccionada:

`personasEnSala = suma(1 + chicos)` únicamente de turnos con `espera = true`.

Quien deja el auto no suma, aunque su registro tenga un valor de chicos anterior.

### Calendario

El `.ics` usa la fecha y hora elegidas y calcula `DTEND = DTSTART + duración del servicio`. Ejemplo comprobado: 09:00 + 40 min = 09:40; 09:00 + 90 min = 10:30.

## 5. Persistencia, historial y concurrencia

Todo permanece en el navegador; no hay backend ni sincronización entre dispositivos.

| Clave | Contenido |
|---|---|
| `ts.servicios` | Servicios |
| `ts.operaciones.v1` | Registro persistente y ordenado de reservas, cancelaciones, reinicios, deshacer y rehacer |
| `ts.turnos` | Espejo derivado del registro, usado también para migrar instalaciones anteriores |
| `ts.borrador.<id-de-pestaña>` | Borrador independiente por pestaña; evita que una pestaña expulse a otra al confirmar |
| `ts.clave` | Clave cambiada localmente |
| `ts.admin` | Sesión del panel en `sessionStorage` |

### Deshacer/rehacer: 50 pasos

- `LIMITE_HISTORIAL = 50`.
- Cada operación aceptada guarda estado anterior y posterior.
- Deshacer y rehacer usan pilas LIFO; una acción nueva invalida el rehacer pendiente.
- El historial forma parte del registro persistido y sigue disponible al recargar.
- Controles: `/admin` → “Revisión técnica” → **Deshacer** / **Rehacer**.

### Reconstrucción temporal

“Estado al…” filtra las operaciones con `operacion.timestamp <= instanteElegido` y vuelve a aplicar el motor. Es una consulta: **no modifica el presente**. “Volver al presente” limpia la consulta.

### Sincronización y conflictos

- `BroadcastChannel` y el evento `storage` transmiten el registro entre pestañas del mismo origen.
- Cada recepción hace la unión por `id` de operación, sin duplicados.
- Todas las pestañas ordenan por `(timestamp, id)` y aplican exactamente el mismo motor.
- Si varias reservas compiten por una hora, se aceptan hasta completar 3; la cuarta y siguientes quedan rechazadas. No gana simplemente “el último guardado”.
- La pantalla de datos vuelve a validar antes de guardar. Si otra pestaña completó la hora, muestra un aviso y no confirma.
- Los borradores tienen claves separadas por pestaña; los turnos sí se comparten.

## 6. Recálculo en Web Worker

La comprobación está en `/admin` → “Revisión técnica” → **Ejecutar 24.000 pruebas**.

- Semilla fija: `20261121`.
- Cantidad exacta: `24.000` turnos sintéticos.
- Objetivo: `duración < 1.500 ms`.
- El Worker genera los turnos y acumula cupos y sala en un recorrido `O(n)`; la interfaz no ejecuta ese bucle.
- Un latido cada 25 ms mide la mayor pausa de la interfaz. Mientras corre, aparece “Probar respuesta” para comprobar que los botones siguen activos.
- Resultado determinista de la semilla: `110 celdas`, checksum `6a3e88fa`.
- Última medición en Chromium móvil simulado: **0,074 s dentro del Worker**, **0,110 s total desde la pantalla**, **25,4 ms** de pausa máxima del latido.
- Los tiempos dependen del equipo; la cantidad y el checksum no. La prueba automática también exige el límite de 1,5 s.

## 7. Datos de ejemplo

Al primer arranque se cargan los 4 servicios y 14 turnos de ejemplo. Usan Peugeot 208, Fiat Cronos, Toyota Corolla y Chevrolet Tracker, mezclan espera/deja y dejan el próximo día hábil a las 09:00 con 3 turnos, es decir, agotada.

Para volver a ellos: `/admin` → **Reiniciar datos de ejemplo**. El reinicio es una operación más, por lo que puede deshacerse.

## 8. Pruebas y cobertura

Resultado de `npm test` en esta entrega:

| Métrica | Resultado |
|---|---:|
| Archivos de prueba | 6 aprobados |
| Pruebas | 24 aprobadas, 0 fallidas |
| Líneas del motor | **100 %** |
| Sentencias del motor | **100 %** |
| Funciones del motor | **100 %** |
| Ramas del motor | **98,27 %** |
| Umbral obligatorio | 80 % en las cuatro métricas |

El alcance de cobertura es exactamente `src/lib/slots.ts`, `src/lib/historial.ts` y `src/lib/recalculo.ts`. La interfaz y el acceso a APIs del navegador se verifican además con Playwright, no se contabilizan para inflar ese porcentaje.

El reporte de la ejecución se guarda en `artifacts/vitest-reporte.txt` dentro del proyecto y se adjunta como `Reporte_Vitest.txt`.

### Los 4 casos centrales explícitos

Como el mensaje de revisión no incluyó otro briefing con esos cuatro casos, se documentan estos cuatro casos centrales del briefing original:

1. **Cupo:** 3 lugares iniciales → una reserva → exactamente 2.
2. **Agotada:** 3 reservas en la misma hora → 0 lugares; la hora siguiente conserva 3.
3. **Fin de semana:** sábado `[8, 9, 10, 11, 12]`; domingo `[]`.
4. **Sala y cancelación:** una persona que espera + 2 chicos = 3; quien deja el auto no suma; al cancelar ese turno la sala queda en 0 y el lugar vuelve.

Están en `src/test/briefing.test.ts`, con esos valores literales.

## 9. Criterios de aceptación y verificación

| Criterio | Estado | Cómo se verificó |
|---|---|---|
| Reservar con 3 lugares baja a 2 sin recargar | Aprobado | Caso 1 de `briefing.test.ts`; reserva real con Playwright |
| Hora en 0 dice “Agotada”, bloquea y las demás siguen | Aprobado | Caso 2 y `slots.test.ts`; semilla con 09:00 agotada |
| Sábado hasta 12 y domingo cerrado | Aprobado | Caso 3, valores literales `[8..12]` y `[]` |
| “Chicos” solo aparece si espera | Aprobado | Flujo de datos revisado en navegador |
| Confirmación cambia según espera/deja | Aprobado | Textos y `.ics` de ambas variantes en `slots-extra.test.ts` |
| Sala suma reservante + chicos solo si espera | Aprobado | Caso 4 y prueba de unidades |
| Cancelar devuelve lugar y actualiza sala | Aprobado | Caso 4; cancelación real en `/admin` |
| Un auto ocupa un lugar en su hora aunque dure más | Aprobado | `lugaresRestantes` por fecha/hora; `.ics` independiente de cupo |
| No ofrece horas pasadas; fecha nueva con cupo completo | Aprobado | `slots.test.ts` con hora actual 13:30 → `[14,15,16,17]` |
| Turnos persisten al recargar | Aprobado | Playwright: cancelar, recargar y comprobar mismo estado |
| Usable en celular de 360 px | Aprobado | Playwright a 360 px; ancho final 360, sin desborde |
| README, datos de ejemplo y cambio de clave | Aprobado | Este README y PDF adjunto |
| `npm test` y cobertura mínima 80 % | Aprobado | 24/24; 100 % líneas, 98,27 % ramas |
| Worker con 24.000 pruebas en menos de 1,5 s | Aprobado | Vitest + panel: 0,074 s; interfaz receptiva |
| 50 pasos de deshacer/rehacer | Aprobado | `historial.test.ts`: 55 acciones, 50 deshacer; botones en panel |
| Reconstrucción «estado al…» | Aprobado | Prueba temporal + panel: instante previo a carga inicial → 0 turnos |
| Sincronización y resolución de conflictos | Aprobado | Dos pestañas; cancelación reflejada; una ganadora y ocupación final exacta 3 |
| Proyecto compartido con partners@kodarvia.com | Pendiente del usuario | Se realiza desde Compartir en Lovable |
| URL pública publicada | Pendiente del usuario | Se realiza desde Publicar en Lovable |

## 10. Verificación manual recomendada al revisor

1. Ejecutar `npm test` y abrir `coverage/index.html`.
2. Entrar a `/admin` con `taller2026`.
3. Elegir el próximo día hábil: 09:00 debe estar agotada en la pantalla pública de horarios.
4. Cancelar un turno, pulsar **Deshacer** y luego **Rehacer**.
5. Elegir un instante anterior a la carga inicial en «Estado al…»: debe mostrar 0 turnos; luego volver al presente.
6. Ejecutar las 24.000 pruebas y comparar semilla, tiempo y checksum.
7. Abrir dos pestañas, reservar el mismo último lugar y comprobar que solo una confirma.

## 11. Respuesta lista para enviar a revisión

Hola, Lautaro. Gracias por la devolución. Dejé los puntos técnicos incorporados y documentados:

- `npm test` ejecuta Vitest con cobertura y umbrales del 80 %. Resultado adjunto: 24 pruebas aprobadas; 100 % de líneas, sentencias y funciones, y 98,27 % de ramas del motor. Los cuatro casos centrales están identificados como CASO 1 a CASO 4 en `src/test/briefing.test.ts`.
- En `/admin`, con clave inicial `taller2026`, la sección “Revisión técnica” permite ejecutar las 24.000 pruebas de la semilla `20261121`. La medición de esta entrega fue 0,074 s, con checksum `6a3e88fa` y la interfaz activa.
- El mismo panel incluye 50 pasos de deshacer/rehacer y reconstrucción «estado al…». El historial persiste al recargar.
- Las pestañas se sincronizan mediante un registro común ordenado; las reservas que exceden el cupo se rechazan de forma determinista. Verifiqué dos pestañas compitiendo por el último lugar: una confirmó y la ocupación final fue exactamente 3.

Adjunto el README actualizado y el reporte completo de Vitest. El README detalla comandos, arquitectura, fórmulas, valores y verificación de cada criterio.
