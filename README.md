# Pasalista

Aplicación para docentes: asistencia diaria de los alumnos de todos sus cursos, inasistencias del docente,
clases no dadas (paro, feriado), notas cuatrimestrales y estadísticas exportables a PDF.

Es una **app web instalable (PWA)**: se abre desde un link y se agrega a la pantalla de inicio del celular o la
computadora. **Funciona sin conexión**: se puede pasar lista sin internet y los cambios se envían solos cuando
vuelve la conexión.

El diseño completo, las decisiones y la hoja de ruta están en [`docs/PLAN.md`](docs/PLAN.md).

## Qué hace hoy (Fases 0 a 3)

- Cuenta con email y contraseña; la sesión queda iniciada en el dispositivo hasta cerrarla.
- Cursos con color, horarios semanales con vigencia (cambiar el horario a partir de una fecha sin perder el
  historial), cálculo de clases previstas ("cada hora cuenta como una clase" o "cada día cuenta como una clase"),
  archivar y restaurar.
- Alumnos: agregar de a uno o **pegar una lista** (por ejemplo, copiada de Google Classroom), orden alfabético o
  manual (arrastrando), fecha de alta y de baja.
- Asistencia diaria: todos presentes por defecto, tocar para marcar ausente; docente ausente con causa;
  clase suspendida por paro, feriado u otro motivo.
- Calendario del curso coloreado por estado, para revisar o corregir días anteriores.
- Página principal con las clases de hoy (pendiente / tomada), las clases que quedaron sin registrar,
  un mini-calendario del mes y la lista de cursos.
- Notas: planilla editable con columnas configurables (pre-notas con la escala que quiera cada curso, notas
  numéricas y promedio).
- Estadísticas por curso (año o cuatrimestre) con PDF y planilla CSV, y estadísticas generales de todos los cursos.
- Calendario general con todos los cursos y el receso invernal, que resta clases en todos los cursos por igual.
- Clases extra, clases movidas a otro día y duplicar un curso para el año siguiente.

## Desarrollo

Requisitos: Node 20+ y Java 11+ (para los emuladores de Firebase).

```bash
npm install
```

### Con los emuladores (sin proyecto real)

Levanta los emuladores de Auth y Firestore y la app en modo desarrollo. No hace falta ninguna cuenta de Firebase:

```bash
npm run dev:emu
```

La app queda en http://localhost:5173 y la consola de los emuladores en http://localhost:4000.

### Con un proyecto real de Firebase

1. Crear un proyecto en la [consola de Firebase](https://console.firebase.google.com/).
2. Activar **Authentication → Email/contraseña** y crear una base **Firestore**.
3. Registrar una app web y copiar su configuración en `.env.local` (ver `.env.example`).
4. Poner el ID del proyecto en `.firebaserc` y publicar las reglas y la app:

```bash
npx firebase login
```

```bash
npm run deploy
```

## Tests

```bash
npm test              # lógica de dominio (horarios, unidades, estadísticas, notas, recesos, listas)
npm run test:rules    # reglas de seguridad de Firestore, contra el emulador
npm run test:e2e      # flujos completos en un celular emulado, incluido el modo sin conexión
```

Para `test:e2e` hace falta un Chromium de Playwright (`npx playwright install chromium`), o indicar uno ya
instalado con la variable `CHROMIUM_PATH`.

## Estructura

```
src/
  domain/      lógica pura y testeada: tipos, fechas, horarios, unidades, pendientes, estadísticas, notas, períodos
  export/      generación de PDF (jsPDF, se carga sólo al usarlo) y CSV
  data/        Firestore: referencias, escrituras (sin await: funcionan offline), providers y hooks
  lib/         inicialización de Firebase y estado de sincronización
  components/  menú lateral, calendarios mensual y anual, diálogos y campos reutilizables
  pages/       pantallas (inicio, cursos, asistencia, calendario, alumnos, notas, estadísticas, configuración, perfil)
tests/
  rules/       tests de reglas de Firestore
  e2e/         tests de Playwright
firestore.rules  sólo cada docente puede leer y escribir sus datos
```
