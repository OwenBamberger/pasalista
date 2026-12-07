# Puesta en marcha: publicar Pasalista para usarla de verdad

Esta guía se hace **una sola vez**, desde la compu. Al final vas a tener un link
(`https://<tu-proyecto>.web.app`) que tu mamá abre en el celular e instala como una app.
Para cómo se usa la app, ver [GUIA-DE-USO.md](GUIA-DE-USO.md).

## 1. Qué es Firebase, en criollo

Pasalista no tiene un servidor propio: usa **Firebase**, un conjunto de servicios de Google.
Usamos tres:

| Servicio | Para qué | Analogía |
|---|---|---|
| **Authentication** | Guarda las cuentas (email y contraseña) | El portero |
| **Firestore** | Guarda los datos: cursos, alumnos, asistencia, notas | El archivo |
| **Hosting** | Publica la app en un link | La vidriera |

- **Es gratis.** El plan gratuito (*Spark*) alcanza de sobra para una docente, o para decenas. No pide
  tarjeta. Si en algún momento la consola ofrece pasar al plan *Blaze*, no hace falta.
- **Los emuladores** (`npm run dev:emu`) son una copia de Firebase que corre en tu compu, para probar.
  Lo que cargaste ahí **no** pasa al proyecto real. Por eso el proyecto se llama `demo-pasalista`: es de mentira.
  Lo que cargues se guarda en la carpeta `.emulador/` solo, cada 30 segundos, y al cerrar con **Ctrl+C**
  (esperá a que diga "Listo"); `npm run dev:emu:limpio` arranca de cero.
- **Privacidad:** cada docente sólo puede leer y escribir sus propios datos. Lo controlan las reglas de
  `firestore.rules`, que se publican junto con la app.

## 2. Crear el proyecto

1. Entrá a <https://console.firebase.google.com> con tu cuenta de Google y tocá **Crear un proyecto**.
2. Nombre: por ejemplo `Pasalista`. Firebase propone un **ID** (por ejemplo, `pasalista-1a2b3`). Anotalo,
   porque el link de la app va a ser `https://<ID>.web.app`. Lo podés editar en ese paso, por ejemplo a
   `pasalista-marta`, pero después no se puede cambiar.
3. **Google Analytics:** desactivalo, no hace falta. Crear proyecto.

## 3. Activar el inicio de sesión con email

Menú de la izquierda → **Compilación → Authentication** → **Comenzar** → pestaña **Método de acceso** →
**Correo electrónico/contraseña** → activar el primer interruptor → **Guardar**.

## 4. Crear la base de datos

Menú → **Compilación → Firestore Database** → **Crear base de datos**:

- **Ubicación:** `southamerica-east1 (São Paulo)`, la más cercana a Argentina. **No se puede cambiar después.**
- **Modo:** *producción*. No te preocupes por las reglas que muestra: las reemplazamos al publicar.

## 5. Registrar la app web y copiar su configuración

1. Volvé a la página principal del proyecto (ícono de la casita) y tocá el ícono **`</>`** (*Web*).
2. Apodo: `Pasalista`. **No** marques "Configurar Firebase Hosting" (lo hacemos desde la compu). Registrar app.
3. Aparece un bloque de código con `const firebaseConfig = { apiKey: "...", authDomain: "...", ... }`.
   Necesitás cuatro valores: `apiKey`, `authDomain`, `projectId` y `appId`.
   Si cerraste esa pantalla, están en ⚙️ **Configuración del proyecto → General → Tus apps**.
4. En la carpeta del proyecto (`C:\Users\owenb\Desktop\pasalista`), creá el archivo `.env.local` copiando el de ejemplo:

   ```bash
   copy .env.example .env.local
   ```

5. Abrilo con un editor de texto y completalo así (con tus valores, sin comillas):

   ```
   VITE_FIREBASE_API_KEY=AIzaSy...
   VITE_FIREBASE_AUTH_DOMAIN=pasalista-marta.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=pasalista-marta
   VITE_FIREBASE_APP_ID=1:1234567890:web:abc123...
   ```

   Estos valores **no son secretos**: van dentro de la app y cualquiera que la abra puede verlos.
   Lo que protege los datos son las reglas. Igual, `.env.local` no se sube a GitHub (está en `.gitignore`).

## 6. Conectar la compu con el proyecto

En una terminal, dentro de la carpeta del proyecto:

```bash
npx firebase login
```

Se abre el navegador para que elijas tu cuenta de Google y le des permiso. Después:

```bash
npx firebase use --add
```

Elegí tu proyecto con las flechas y Enter. Cuando pida un alias (*"What alias do you want to use?"*), escribí
`default`. Esto modifica `.firebaserc` para que `deploy` publique en tu proyecto. Los tests no se ven
afectados, porque siempre usan `demo-pasalista`.

## 7. Publicar

```bash
npm run deploy
```

Esto arma la app (`npm run build`) y sube dos cosas: la app al Hosting y las reglas de seguridad a Firestore.
Al terminar muestra:

```
Hosting URL: https://pasalista-marta.web.app
```

**Ese es el link para tu mamá.** También funciona `https://pasalista-marta.firebaseapp.com`.

## 8. Probar

1. Abrí el link en la compu y creá una cuenta de prueba (o directamente la de tu mamá, con su email).
2. En la consola de Firebase, en **Authentication → Usuarios**, tiene que aparecer la cuenta, y en
   **Firestore Database**, una colección `users`.
3. Instalá la app en su celular siguiendo la [guía de uso](GUIA-DE-USO.md#1-instalar-la-app-en-el-celular).

Si creaste una cuenta de prueba, la podés borrar desde **Authentication → Usuarios → ⋮ → Borrar cuenta**.

## 9. Actualizar la app en el futuro

Cada vez que haya cambios nuevos en `main`:

```bash
git pull
```

```bash
npm install
```

```bash
npm run deploy
```

En el celular no hay que hacer nada: la próxima vez que abra la app con conexión, se actualiza sola.
Si no ve el cambio, que la cierre del todo y la vuelva a abrir. Los datos no se pierden al actualizar.

## 10. Si algo sale mal

| Síntoma | Causa y solución |
|---|---|
| Al crear la cuenta: *"auth/operation-not-allowed"* | Falta el paso 3 (activar Correo electrónico/contraseña). |
| Pantalla en blanco o *"invalid-api-key"* | Falta `.env.local` o tiene un valor mal copiado. Corregilo y volvé a correr `npm run deploy`. |
| `deploy` dice *"Invalid project id: demo-pasalista"* o falla por permisos | Falta el paso 6 (`npx firebase use --add`). |
| `deploy` dice que Firestore no existe | Falta el paso 4 (crear la base de datos). |
| No llega el mail de *"¿Olvidaste tu contraseña?"* | Mirar en Spam. Lo envía `noreply@<proyecto>.firebaseapp.com`. |
| En el celular sigue la versión vieja | Cerrar la app del todo y volver a abrirla con conexión. |

## 11. Datos y respaldos

- Los datos quedan en la cuenta de Google con la que creaste el proyecto. Se pueden ver (¡y editar!) en
  **Firestore Database**. Mejor no tocarlos a mano.
- Para tener una copia en papel o en Excel, usá **Descargar PDF** y **Planilla** en las estadísticas de cada curso.
- El celular guarda una copia local para funcionar sin conexión. Si se pierde el celular, los datos están en
  Firebase: alcanza con instalar la app en otro y entrar con la misma cuenta.
