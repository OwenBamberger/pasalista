import { describe, expect, it } from 'vitest';
import { esSesionInvalida } from './authErrors';

describe('esSesionInvalida', () => {
  it('reconoce las sesiones que ya no sirven', () => {
    expect(esSesionInvalida('auth/invalid-refresh-token')).toBe(true);
    expect(esSesionInvalida('auth/user-token-expired')).toBe(true);
    expect(esSesionInvalida('auth/user-not-found')).toBe(true);
  });
  it('no confunde un problema de conexión con una sesión vencida', () => {
    expect(esSesionInvalida('auth/network-request-failed')).toBe(false);
    expect(esSesionInvalida(undefined)).toBe(false);
  });
});
