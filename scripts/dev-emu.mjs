// Levanta los emuladores de Firebase y la app en modo desarrollo, guardando los datos de prueba
// en .emulador/ al salir (Ctrl+C) y cargándolos la próxima vez. Así la cuenta y los cursos de
// prueba no se pierden entre una sesión y otra.
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';

const carpeta = '.emulador';
const hayDatos = existsSync(`${carpeta}/firebase-export-metadata.json`);
const args = [
  'firebase',
  'emulators:exec',
  '--project',
  'demo-pasalista',
  '--ui',
  `--export-on-exit=${carpeta}`,
  ...(hayDatos ? [`--import=${carpeta}`] : []),
  '"vite --mode emulators"',
];

console.log(hayDatos ? `Cargando los datos de prueba guardados en ${carpeta}/` : 'Empezando con los emuladores vacíos.');
console.log('Para salir y guardar los datos, apretá Ctrl+C (una sola vez) y esperá a que termine.\n');

const hijo = spawn('npx', args, { stdio: 'inherit', shell: true });

// Ctrl+C le llega también a los emuladores, que exportan y se cierran solos: acá sólo hay que esperarlos.
process.on('SIGINT', () => {});
process.on('SIGTERM', () => hijo.kill('SIGTERM'));
hijo.on('exit', (codigo) => process.exit(codigo ?? 0));
