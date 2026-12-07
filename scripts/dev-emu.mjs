// Levanta los emuladores de Firebase y la app en modo desarrollo, y guarda los datos de prueba en
// .emulador/ para la próxima vez: solos cada 30 segundos y al cerrar con Ctrl+C.
//
// Los emuladores corren aparte (sin consola propia visible), así el Ctrl+C de la terminal no los corta
// a mitad de la exportación: lo recibe este script, que guarda primero y después los cierra.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { request } from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const firebaseBin = require.resolve('firebase-tools/lib/bin/firebase.js');
const viteBin = path.join(path.dirname(require.resolve('vite/package.json')), 'bin', 'vite.js');

const carpeta = path.resolve('.emulador');
const HUB_PORT = 4400; // fijado también en firebase.json
const CADA_MS = 30_000;
const esWindows = process.platform === 'win32';

const hayDatos = existsSync(path.join(carpeta, 'firebase-export-metadata.json'));
console.log(hayDatos ? 'Cargando los datos de prueba guardados en .emulador/' : 'Empezando con los emuladores vacíos.');
console.log('Los datos se guardan solos cada 30 segundos. Para salir, apretá Ctrl+C y esperá el "Listo".\n');

// --- Emuladores ---
const emuladores = spawn(
  process.execPath,
  [firebaseBin, 'emulators:start', '--project', 'demo-pasalista', '--only', 'auth,firestore', ...(hayDatos ? [`--import=${carpeta}`] : [])],
  { detached: true, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] },
);
const RUIDO = /Received export request|Export complete|Exporting data to/;
for (const [origen, destino] of [
  [emuladores.stdout, process.stdout],
  [emuladores.stderr, process.stderr],
]) {
  let resto = '';
  origen.setEncoding('utf8');
  origen.on('data', (texto) => {
    const lineas = (resto + texto).split('\n');
    resto = lineas.pop() ?? '';
    for (const l of lineas) if (!RUIDO.test(l)) destino.write(`${l}\n`);
  });
}

let saliendo = false;
let emuladoresVivos = true;
emuladores.on('exit', (codigo) => {
  emuladoresVivos = false;
  if (!saliendo) {
    console.error(`\nLos emuladores se cerraron solos (código ${codigo}). Revisá los mensajes de arriba.`);
    void salir(1, false);
  }
});

function hub(metodo, ruta, cuerpo) {
  return new Promise((resolve, reject) => {
    const datos = cuerpo ? JSON.stringify(cuerpo) : undefined;
    const req = request(
      {
        host: '127.0.0.1',
        port: HUB_PORT,
        path: ruta,
        method: metodo,
        headers: datos ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(datos) } : {},
      },
      (res) => {
        let texto = '';
        res.setEncoding('utf8');
        res.on('data', (t) => (texto += t));
        res.on('end', () =>
          res.statusCode === 200 ? resolve(texto) : reject(new Error(`${res.statusCode} ${texto}`)),
        );
      },
    );
    req.on('error', reject);
    req.end(datos);
  });
}

async function esperarEmuladores() {
  for (;;) {
    if (!emuladoresVivos) return false;
    try {
      const lista = JSON.parse(await hub('GET', '/emulators'));
      if (lista.auth && lista.firestore) return true;
    } catch {
      // todavía no arrancó el hub
    }
    await new Promise((r) => setTimeout(r, 500));
  }
}

// --- Guardado: una exportación a la vez ---
let listos = false;
let cola = Promise.resolve();
let avisoFallo = false;
function guardar() {
  cola = cola.then(async () => {
    if (!listos || !emuladoresVivos) return false;
    try {
      await hub('POST', '/_admin/export', { path: carpeta, initiatedBy: 'dev-emu' });
      avisoFallo = false;
      return true;
    } catch (e) {
      if (!avisoFallo) console.error(`\nNo se pudieron guardar los datos de prueba: ${e.message}`);
      avisoFallo = true;
      return false;
    }
  });
  return cola;
}

// --- App ---
let vite = null;
const listo = await esperarEmuladores();
if (listo && !saliendo) {
  listos = true;
  setInterval(guardar, CADA_MS);
  vite = spawn(process.execPath, [viteBin, '--mode', 'emulators'], { stdio: 'inherit' });
  vite.on('exit', () => {
    vite = null;
    if (!saliendo) void salir(0, true);
  });
}

// --- Salida ---
function cerrarEmuladores() {
  if (!emuladoresVivos) return Promise.resolve();
  return new Promise((resolve) => {
    emuladores.once('exit', () => resolve());
    if (esWindows) {
      spawnSync('taskkill', ['/PID', String(emuladores.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      emuladores.kill('SIGINT');
      setTimeout(() => {
        if (emuladoresVivos) emuladores.kill('SIGKILL');
      }, 15_000).unref();
    }
  });
}

async function salir(codigo, conGuardado) {
  if (saliendo) return;
  saliendo = true;
  if (conGuardado && listos && emuladoresVivos) {
    console.log('\nGuardando los datos de prueba…');
    const ok = await guardar();
    console.log(ok ? 'Listo, quedaron guardados en .emulador/' : 'No se pudieron guardar los últimos cambios.');
  }
  if (vite) vite.kill();
  await cerrarEmuladores();
  process.exit(codigo);
}

let senales = 0;
for (const senal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(senal, () => {
    senales += 1;
    if (senales === 1) {
      void salir(0, true);
      return;
    }
    // Segundo Ctrl+C: salir ya, sin esperar.
    if (vite) vite.kill('SIGKILL');
    if (emuladoresVivos) {
      if (esWindows) spawnSync('taskkill', ['/PID', String(emuladores.pid), '/T', '/F'], { stdio: 'ignore' });
      else emuladores.kill('SIGKILL');
    }
    process.exit(1);
  });
}
