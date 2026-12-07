/** Errores de Auth que significan que la sesión guardada ya no sirve (no son problemas de conexión). */
const INVALIDA = new Set([
  'auth/invalid-refresh-token',
  'auth/user-token-expired',
  'auth/user-not-found',
  'auth/user-disabled',
  'auth/invalid-user-token',
]);

export function esSesionInvalida(code: string | undefined): boolean {
  return !!code && INVALIDA.has(code);
}
