# Turnos de service para familias

App en español rioplatense, todo guardado en el navegador (localStorage), usable en celular de 360px.

## Pantallas

1. **Inicio (/)** — tarjetas de servicios: nombre, nota de ayuda (si tiene), duración, "precio desde" ("Sin cargo" para Control de niveles). Botón "Reservar este service".
2. **Elegir horario (/horario)** — próximos 14 días en fila deslizable; domingos marcados "Cerrado". Por fecha, franjas de 1 hora (L-V 8 a 17, sábado 8 a 12) con lugares restantes; en cero muestra "Agotada" sin botón. Horas ya pasadas de hoy no aparecen. Botón "Elegir esta hora". Estados vacíos: sin servicio elegido, sin horas disponibles.
3. **Datos del turno (/datos)** — Nombre, Vehículo, "¿Esperás en el local o dejás el auto?" (dos opciones). "¿Cuántos chicos vienen?" solo si espera. Botón "Confirmar turno".
4. **Confirmación (/confirmacion)** — mensaje según elección (café y juegos / volvé cuando te avisemos), resumen, "Descargar .ics" y "Compartir por WhatsApp" con texto listo.
5. **Panel (/admin)** — pide clave. Selector de día, indicador grande "Personas que esperan hoy en la sala" (reservante + chicos solo de turnos que esperan), lista de turnos con "Cancelar turno". Estado vacío "Sin turnos este día".

## Reglas

- Cada hora arranca con 3 lugares; cada auto ocupa 1 lugar en su hora de entrada, sin importar la duración.
- Lugares restantes = 3 − turnos de esa fecha/hora, así cada fecha nueva arranca completa y cancelar devuelve el lugar al instante.
- Datos de ejemplo cargados al primer arranque: 4 servicios y 14 turnos (Peugeot 208, Fiat Cronos, Toyota Corolla, Chevrolet Tracker), mezcla espera/deja y una hora completa (agotada), en fechas relativas a hoy.

## Diseño

Identidad visual

#0F5C7ACopiar #0F5C7A#F2F8FACopiar #F2F8FA#16303BCopiar #16303B#F0705ACopiar #F0705A#FFFFFFCopiar #FFFFFF#7CC4D6Copiar #7CC4D6

Tipografía: Poppins (títulos) · Open Sans (texto)

Cartelera de sala de espera de ciudad costera: fondo arena claro, turquesa marino como color principal, coral para acentos, tipografía con carácter (títulos tipo cartel + texto legible), tarjetas separadas, íconos simples.

## Técnico

- Rutas TanStack separadas con head() propio; reserva en curso en un estado compartido; capa `src/lib/store.ts` sobre localStorage leída en useEffect (sin problemas de hidratación).
- Lógica pura (`src/lib/slots.ts`): grilla por día, cupos, horas pasadas, suma de personas en sala, generador .ics. Tests con vitest para cada criterio de aceptación.
- Clave del panel: constante `ADMIN_PASSWORD` en `src/lib/config.ts` (por defecto "taller2026"). Es un candado simple de navegador, no seguridad real, acorde al pedido de usar solo localStorage.
- README con cómo correr, qué es dato de ejemplo, cómo cambiar la clave y cómo reiniciar los datos.

## Lo que hacés vos

Compartir el proyecto con [partners@kodarvia.com](mailto:partners@kodarvia.com) se hace desde el botón Compartir de Lovable; yo no puedo enviarlo.