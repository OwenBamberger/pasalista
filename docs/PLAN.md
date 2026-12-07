# Pasalista — Análisis, sugerencias y plan

> Documento de diseño. Creado el 05/12/2026; actualizado el 06/12/2026 con las decisiones confirmadas.
>
> **Estado:** Fases 0 a 3 implementadas (base, asistencia, notas y estadísticas con PDF, calendario general con
> vacaciones, clases extra y movidas, duplicar curso, feriados sugeridos), más los ajustes después de la prueba
> (fechas, pantallas chicas, tamaño de letra, formato de nombres y PDF configurable). Próxima: Fase 4.

---

## 1. Resumen del producto

Pasalista es una app multi-docente (cualquier materia) para:

1. **Tomar asistencia diaria** por curso (alumnos y docente) y registrar clases no dadas (paro, feriado).
2. **Gestionar cursos**: alumnos, horarios con vigencia, colores, archivado.
3. **Registrar notas** cuatrimestrales configurables (conceptuales y numéricas).
4. **Obtener estadísticas** del curso y de cada alumno, exportables a PDF.
5. **Ver calendarios** (por curso, general mensual y anual).

Usuarios: tu madre y docentes amigos → cada docente tiene su cuenta y sólo ve sus datos.

---

## 2. Análisis: los puntos difíciles

La mayor parte de la app es CRUD estándar. La complejidad real está en cuatro lugares:

### 2.1 Horarios con historial (lo más delicado)
"Martes 17 hs, 1 h, del 10/03 al 05/12" es una **regla de recurrencia**, y cada martes concreto
es una **clase (sesión)**. Si se mezclan ambos conceptos, cambiar el horario en julio rompe el historial.

**Solución:**
- `franjas_horarias` (reglas) con **vigencia** (`vigente_desde`, `vigente_hasta`).
  Cambiar un horario a futuro = cerrar la franja vieja en la fecha X y crear una nueva desde X.
- `clases` (sesiones concretas) que **copian** fecha, hora y duración al generarse.
  Una clase pasada nunca se recalcula: su duración y estado quedan congelados.
- Al cambiar una regla, sólo se regeneran las clases **futuras que no tienen datos cargados**.
- Además: clases **extra/recuperación** puntuales y **mover una clase puntual** sin tocar la regla.

### 2.2 Cálculo de "clases" (unidades)
- Modo A (por defecto) "por hora": `unidades = ceil(minutos / 60)` → 15–60 min = 1; 61–120 = 2; 121–180 = 3…
- Modo B "por día": cada clase = 1 unidad, dure lo que dure.
- Hay que definir qué pasa con clases de **menos de 15 min** (propuesta: 1 unidad, o no permitirlo).
- Las unidades se guardan en cada clase al generarla (si se cambia el modo del curso, se recalcula todo,
  avisando).

**Decidido:** si un día vale 2 unidades y el alumno falta, son **2 inasistencias** (la falta pesa lo mismo que la clase,
así el porcentaje es coherente con las clases reales).

Implementación: las unidades **no** se guardan; se calculan desde la duración guardada de cada clase y el modo del curso
(`src/domain/units.ts`). Así, cambiar el modo de conteo recalcula todo de forma consistente.

### 2.3 Variables de conteo (definiciones precisas)
| Variable | Definición |
|---|---|
| Clases previstas | Σ unidades de todas las clases programadas del período (incluye paros, feriados y faltas docentes) |
| Clases reales (dadas) | Σ unidades de clases con estado "dada" |
| Clases no dadas por paro/feriado | Σ unidades con estado "suspendida" + motivo |
| Inasistencias docentes | Σ unidades con estado "docente ausente" + causa |
| Inasistencias de un alumno | Σ unidades de clases **dadas** en que estuvo ausente |
| % asistencia alumno | (reales desde su alta − sus inasistencias) / reales desde su alta |

> Nota: la falta docente también resta de "reales" (la clase no se dio). Confirmar.

### 2.4 "Pendiente" vs "todos presentes"
Si la tabla arranca con todos presentes, hay que distinguir "no pasé lista" de "estaban todos".
**Solución:** cada clase tiene `asistencia_tomada_en` (timestamp). Se marca al tocar **"Confirmar asistencia"**.
- Pendientes de hoy = clases de hoy sin confirmar.
- Olvidadas = clases pasadas, no suspendidas, sin confirmar.

---

## 3. Sugerencias (más allá de lo pedido)

**Imprescindibles (afectan el modelo de datos, conviene decidir ya):**
1. **Fecha de alta/baja por alumno**: alumnos que entran o se van a mitad de año. Su % se calcula sólo
   sobre las clases en que estaba inscripto.
2. **Guardar sólo excepciones**: no guardar "presente" de cada alumno, sólo las ausencias. Menos datos,
   más rápido, más simple.
3. **Estados de alumno extensibles**: por ahora sólo Ausente (decidido: no hacen falta tardanzas ni faltas
   justificadas). El campo es un enum por si se agregan más adelante.
4. **Receso invernal** (decidido): se marca una vez en el **calendario general** como rango de fechas y aplica
   a **todos los cursos por igual**. Las clases que caen en el receso no existen: restan de las clases previstas
   y de las reales (a diferencia de paro/feriado, que cuentan en las previstas).
5. **Fechas como "fecha local"**, no timestamps (texto `yyyy-MM-dd` y `HH:mm`). Evita los clásicos bugs
   de zona horaria donde una clase del martes aparece el lunes.
6. **Ciclo lectivo**: cada curso pertenece a un año. Cuatrimestres con fechas configurables
   (para separar estadísticas por cuatrimestre).

**Muy recomendables:**
7. **Feriados nacionales precargados** (Argentina) como sugerencia: la app propone "¿Marcar 24/03 como
   feriado?" en lugar de que el docente lo cargue a mano. Siempre confirmable.
8. **Pre-notas sin escala fija** (decidido): la columna se llama "Pre-nota" con su cuatrimestre y el docente
   escribe las letras que quiera, porque cada curso puede usar una escala distinta (TAD/TMD, A/D, etc.).
9. **Plantilla de notas por defecto en el Perfil**: cada curso nuevo hereda las 4 columnas por defecto.
10. **Exportar a Excel/CSV** además de PDF (las escuelas suelen pedir planillas).
11. **"Duplicar curso"** para el año siguiente (mismos horarios/alumnos como punto de partida).
12. **Observaciones por clase** (decidido: sólo por clase, sin tema del día ni observaciones por alumno). No
    aparecen en estadísticas ni en el PDF; el calendario del curso marca los días que tienen una.
13. **Modo offline**: en muchas escuelas el wifi es malo. Al menos, que la toma de asistencia funcione sin
    conexión y sincronice después.
14. **Recuperar contraseña por email** (si no, cualquier olvido es un problema de soporte para vos).

**Privacidad / legal:**
15. Datos de menores → Ley 25.326 de Protección de Datos Personales. Guardar lo mínimo (nombre y apellido),
    aislamiento estricto por docente (reglas de seguridad de Firestore), backups, y opción de borrar la cuenta.

---

## 4. Importación desde Google Classroom

Decidido: sólo **Pegar lista**. Se copian los nombres desde la pestaña **Personas** de Classroom y se pegan uno por
línea; la app muestra una vista previa, detecta duplicados y permite corregir "Apellido, Nombre" antes de guardar.
Importar CSV/Sheets y la API de Classroom quedaron descartados.

---

## 5. Arquitectura

### 5.1 Plataforma: PWA
App web instalable (PWA) con React + TypeScript + Vite: un solo código para celular, tablet y PC, se instala
desde el navegador, sin costos de tiendas, y compartirla con otros docentes es mandar un link.

### 5.2 Decisión: Firebase en lugar de Supabase
La madre pasa lista desde el **celular** y la **conexión en las escuelas es mala**, así que el modo sin conexión es un
requisito del MVP. Por eso se eligió **Firebase (Auth + Firestore)**:
- Firestore trae caché persistente offline: las escrituras sin conexión se encolan en el dispositivo y se envían solas
  al volver la conexión. No hubo que escribir un motor de sincronización propio.
- El plan gratuito no se pausa por inactividad (Supabase sí, tras 7 días, por ejemplo en vacaciones).
- Los datos de cada docente son pocos: todas las estadísticas se calculan en el cliente.
- La sesión se guarda en IndexedDB: queda iniciada hasta cerrar sesión y la app abre sin conexión.

### 5.3 Stack
- **Frontend:** React + TypeScript + Vite; PWA con `vite-plugin-pwa` (precache de toda la app).
- **UI:** MUI (Material), menú lateral permanente en PC y desplegable en celular.
- **Fechas:** date-fns con locale `es`. Las fechas de clase se guardan como texto `yyyy-MM-dd` (fecha local).
- **Orden manual de alumnos:** dnd-kit (arrastrar, también con el dedo y con teclado).
- **Backend:** Firebase Auth (email y contraseña) + Firestore con reglas por docente.
- **Hosting:** Firebase Hosting.
- **Tests:** Vitest (lógica de dominio y reglas de Firestore con el emulador) y Playwright (flujos completos,
  incluido el modo sin conexión).
- Próximas fases: Recharts (gráficos), @react-pdf/renderer o pdfmake (PDF), SheetJS (Excel).

### 5.4 Lógica de dominio aislada
Toda la lógica crítica está en funciones puras con tests (`src/domain/`):
- `expandirClases(...)`: genera las clases desde las franjas y les une los registros (`schedule.ts`).
- `unidadesDeClase(duracionMin, modo)` (`units.ts`).
- `estadisticasCurso(...)` y `estadisticasAlumno(...)` (`stats.ts`).
- `clasesPendientes(...)` y `claseSugerida(...)` (`pending.ts`).
- `parsearLista(...)` para pegar listas de alumnos (`students.ts`).

---

## 6. Modelo de datos (Firestore)

```
users/{uid}                        nombre, modoConteoDefault, plantillaNotas (columnas para cursos nuevos),
                                   tamanoLetra ('chica'|'normal'|'grande'|'muyGrande')
users/{uid}/recesos/{id}           nombre, desde, hasta   (valen para todos los cursos)
users/{uid}/courses/{courseId}     nombre, materia, escuela, cicloLectivo, color, fechaInicio, fechaFin,
                                   modoConteo ('porHora'|'porDia'), ordenAlumnos ('alfabetico'|'manual'),
                                   archivadoEn, creadoEn, finPrimerCuatrimestre (por defecto 31/7),
                                   columnasNota: [{ id, nombre, tipo ('numerica'|'texto'), cuatrimestre, cuentaPromedio }],
                                   formatoNombre ('apellidoNombre'|'nombreApellido'), opcionesPdf (tablas y líneas del PDF)
  …/students/{id}                  apellido, nombre, posicion, fechaAlta, fechaBaja, notas: { [columnaId]: número | texto }
  …/slots/{id}                     diaSemana (1=lunes…7), horaInicio 'HH:mm', duracionMin,
                                   vigenteDesde, vigenteHasta   (null = sigue las fechas del curso)
  …/extras/{id}                    fecha, horaInicio, duracionMin, reemplazaA, reemplazaClave   (clases fuera del horario)
  …/sessions/{fecha}__{slotId}     fecha, horaInicio, duracionMin, origen ('regla'|'extra'), slotId,
  …/sessions/{fecha}__extra_{id}   estado ('dada'|'docenteAusente'|'suspendida'|'movida'), movidaA,
                                   motivoSuspension, causaAusenciaDocente, observaciones (texto libre, opcional),
                                   ausencias: { [studentId]: 'ausente' }, tomadaEn
```

Claves del diseño:
- **Las clases son virtuales hasta que se registran.** Se calculan expandiendo las franjas; el documento de la clase
  se crea recién al confirmar la asistencia (o marcar docente ausente / paro / feriado) y **copia la hora y la duración
  de ese día**. Así, cambiar un horario nunca altera el historial.
- **La clave de una clase es `fecha__slotId`** (no la hora): si se corrige la hora de una franja, los días ya
  registrados no se duplican.
- **Cambiar el horario a futuro** = cerrar la franja vieja el día anterior y crear una nueva desde la fecha elegida.
- **Sólo se guardan las ausencias**, dentro del documento de la clase: una sola escritura por clase (ideal sin conexión).
- Los registros que ya no corresponden a ninguna franja (franjas borradas, clases extra) se conservan igual.
- Los IDs se generan en el cliente, así crear cursos o alumnos funciona sin conexión.
- Reglas (`firestore.rules`): sólo el propio docente lee y escribe bajo `users/{uid}`.
- **Receso:** `expandirClases` excluye las clases que caen en un receso, en todos los cursos (no cuentan ni como
  previstas ni como dadas). Sus registros no se borran: si se elimina el receso, vuelven.
- **Clase extra:** un documento en `extras` que se suma a las clases del curso como cualquier otra.
- **Clase movida:** la original queda con `estado: 'movida'` (no cuenta en ningún total) y se crea una clase extra con
  `reemplazaA`. Deshacer = borrar la extra, que también borra el registro "movida".
- **Notas:** si `columnasNota` falta, se usan las 4 por defecto. Las pre-notas son texto libre (cada curso usa su escala).
- **Cuatrimestres:** las estadísticas se filtran por `finPrimerCuatrimestre` de cada curso.
- **Feriados:** se sugieren desde `domain/feriados.ts`; no se guardan hasta que el docente suspende las clases.

---

## 7. Pantallas

**Menú lateral:** Página principal · Mis cursos · Estadísticas · Calendario · Cursos archivados · Perfil.

1. **Login / registro / recuperar contraseña.**
2. **Página principal**
   - "Hoy": tarjetas de las clases de hoy (color del curso) → *Pendiente* / *✓ Tomada*.
   - "Te olvidaste de pasar lista": lista de (curso, fecha) pendientes, con acceso directo.
   - Mini-lista de cursos + botón "Nuevo curso".
   - Mini-calendario del mes con puntos de color por curso.
3. **Curso** (pestañas, como Classroom):
   - *Asistencia*: selector de fecha (por defecto, la clase de hoy o la próxima), tabla de alumnos con toggle
     presente/ausente, sección "Docente / clase" (dada · docente ausente + causa · suspendida + motivo),
     botón **Confirmar**.
   - *Calendario del curso*: clases pasadas y futuras coloreadas por estado; tocar un día abre su asistencia.
   - *Notas*: tabla editable tipo planilla; configurar columnas.
   - *Alumnos*: agregar, pegar lista, ordenar (alfabético / arrastrar), alta/baja.
   - *Configuración*: nombre, color, horarios (con historial de vigencias), modo de conteo, archivar.
   - Botón **Estadísticas**.
4. **Estadísticas del curso**
   - Resumen: previstas, reales, faltas docentes (por causa, con fechas), paros/feriados (con fechas).
   - Calendario coloreado del año.
   - Planilla de alumnos: asistencias, inasistencias (con fechas), % asistencia, notas, promedio.
   - Filtros por cuatrimestre. Exportar PDF / Excel.
5. **Estadísticas generales**: totales por curso, faltas docentes por causa (útil para la administración).
6. **Calendario anual**: todos los cursos, vista año/mes/semana.
7. **Cursos archivados**: restaurar, ver estadísticas (se siguen pudiendo editar).
8. **Perfil**: datos, tamaño de letra, modo de conteo por defecto, cambiar la contraseña, cerrar sesión y borrar la
   cuenta.

---

## 8. Plan por fases

### ✅ Fase 0 — Base
- Proyecto Vite + React + TS + MUI + PWA; oxlint; Vitest.
- Firebase (Auth + Firestore con caché offline), reglas de seguridad, emuladores para desarrollo y tests.
- Menú lateral, login, registro, recuperar contraseña, sesión persistente.
- Indicador de sincronización ("Guardado" / "Sincronizando…" / "Sin conexión · cambios sin enviar").

### ✅ Fase 1 — MVP de asistencia
- Cursos: crear, editar, color, archivar, restaurar, eliminar.
- Alumnos: agregar, **pegar lista** (con vista previa y duplicados), orden alfabético o manual, alta/baja con fecha.
- Horarios con vigencia: agregar, corregir, **cambiar a partir de una fecha**, historial; total de clases previstas.
- Asistencia diaria, también **sin conexión**: alumnos, docente ausente (con causa), paro/feriado/otro, deshacer.
- Calendario del curso coloreado por estado, para corregir días anteriores.
- Página principal: clases de hoy (pendiente / tomada), clases olvidadas, mini-calendario del mes y lista de cursos.

### ✅ Fase 2 — Notas y estadísticas
- Planilla de notas editable: por defecto Pre-nota 1.er cuatrimestre (texto libre), Nota 1.er cuatrimestre
  (numérica), Pre-nota 2.º cuatrimestre y Nota 2.º cuatrimestre; agregar, renombrar, reordenar y eliminar columnas,
  elegir cuáles cuentan para el promedio. "Usar como plantilla" para los cursos nuevos.
- Estadísticas del curso por año o cuatrimestre: cifras, faltas docentes por causa con fechas, paros y feriados,
  calendario anual coloreado y planilla por alumno (asistencias, inasistencias con fechas, %, notas, promedio).
- Exportar **PDF** (con calendario coloreado) y planilla **CSV** para Excel / Google Sheets.

### ✅ Fase 3 — Calendarios y pulido
- Calendario anual general con todos los cursos.
- Estadísticas generales: totales por curso, inasistencias del docente por causa y por día, CSV.
- Receso invernal en el calendario general: un rango para todos los cursos, resta de previstas y reales.
- Clases extra (desde el calendario del curso o la asistencia) y clases movidas a otro día, con deshacer.
- Duplicar curso para otro año (horarios vigentes, columnas de notas y, opcionalmente, alumnos).
- Feriados nacionales sugeridos (`domain/feriados.ts`): inamovibles, Carnaval y Viernes Santo calculados desde la
  Pascua, trasladables con la regla del art. 6 de la Ley 27.399 y una tabla por año con los traslados oficiales,
  puentes turísticos y feriados extraordinarios (2026 cargado; 2027 sin decreto todavía al 7/12/2026).
  Hay que agregar cada año los días que fije el Gobierno.

### ✅ Ajustes después de la prueba (fechas, vacaciones y pantallas chicas)
- Fechas en día/mes/año y horas en 24 h en toda la app (`CampoFecha` y `CampoHora`, con `@mui/x-date-pickers`),
  sin depender del idioma del navegador.
- "Receso" pasa a llamarse **Vacaciones** en pantalla (el modelo sigue usando `recesos`).
- Aviso de superposición de horarios con otros cursos (`domain/overlap.ts`) al crear un curso, agregar o mover una
  clase y agregar o cambiar un horario: se puede guardar igual.
- La materia del curso nuevo se completa con la del último creado. 20 colores en una fila deslizable.
- Flechas semitransparentes en todo lo que se desliza (pestañas, colores y tablas anchas).
- Arreglos a 320 px: los menús hacen salto de línea, el calendario se achica, y las filas de campos pasan a columna.
- Menú lateral con "Mostrar más / Mostrar menos" después de 8 cursos.
- Mis cursos: orden por nombre (natural: "3° B" antes que "10° A") o por horario, y tarjetas grandes o compactas
  (`domain/courseOrder.ts`, preferencias por dispositivo en `lib/prefs.ts`).
- Mayúscula inicial al pegar o agregar alumnos, y botón para ver la contraseña.

### ✅ Letra, nombres, PDF y feriados
- Tamaño de letra en Perfil (87,5 %, 100 %, 112,5 % y 125 % del tamaño base): `Profile.tamanoLetra`, copiado en
  el dispositivo para aplicarlo antes de cargar los datos.
- Formato de nombres por curso: `Course.formatoNombre` ('apellidoNombre' | 'nombreApellido'); no cambia el orden.
- PDF: "Clases previstas hasta hoy (fecha)", días con mayúscula, "Próxima" y "Vacaciones" en la leyenda.
- Modificar PDF: `Course.opcionesPdf` (`domain/pdfOptions.ts`) guarda las tablas apagadas y las líneas quitadas.
- Aviso de feriado en la página principal con Suspender (escritura en lote) u Omitir.

### ✅ Sesión vencida y datos del emulador
- `npm run dev:emu` guarda los datos de prueba en `.emulador/` al cerrar con Ctrl+C y los vuelve a cargar;
  `npm run dev:emu:limpio` empieza de cero.
- Si la sesión deja de valer (cuenta borrada, emulador reiniciado), la app la cierra y avisa "Tu sesión venció".
  Los errores de red no cierran la sesión: la app sigue andando sin conexión.

### ✅ Observaciones, cuenta y vistas del calendario
- Horarios con hora de fin ("08:00 a 09:00") en Inicio, Mis cursos, Asistencia y Calendario. Los formularios de
  horarios siguen con la duración en minutos.
- En Asistencia, "Vale N clases" aparece al pasar el puntero (o con un toque largo) sobre el horario.
- Observaciones por clase (`SessionDoc.observaciones`), con un punto sobre el número en el calendario del curso.
- Calendario general con vistas Año, Mes y Semana; la elegida se recuerda mientras dure la sesión.
- Perfil: cambiar la contraseña y borrar la cuenta con todos sus datos.

Descartado por decisión: importar CSV/Sheets y la API de Classroom, tema del día, observaciones por alumno,
empaquetado para tiendas, exportar todos los datos, más edición de la plantilla de notas y archivados de sólo
lectura. Publicar la app queda para cuando se decida.

**Recomendación de proceso:** que tu madre use la Fase 1 en un curso real cuanto antes. El feedback sobre la tabla de
asistencia (la pantalla que usará todos los días) vale más que cualquier funcionalidad extra.

---

## 9. Decisiones y preguntas

Decididas:
- Dispositivo principal: **celular, con conexión mala** → offline en el MVP.
- Una falta en un día que vale N clases cuenta como **N inasistencias**.
- Distribución: **link instalable (PWA)**, sin tiendas.
- Stack: **React + TypeScript** (experiencia del desarrollador).
- Receso invernal: se marca en el calendario general, vale para todos los cursos y **resta de las clases previstas
  y de las reales**.
- **Sin tardanzas ni faltas justificadas** por ahora.
- **Sin escala conceptual fija**: "Pre-nota" + cuatrimestre, con texto libre (cada curso puede usar otra escala).

Abiertas:
1. ¿La falta docente resta de las clases reales? (implementado: sí)
