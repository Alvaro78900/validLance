import { describe, expect, it } from 'vitest';
import { DEFAULT_ROUTE, TABS, classicHref, hrefFor, parseHash, sameRoute } from '../../src/app/router';

describe('rutas', () => {
  it('cada pestaña tiene su enlace de ida y vuelta', () => {
    for (const tab of TABS) expect(parseHash(hrefFor({ kind: 'tab', tab }))).toEqual({ kind: 'tab', tab });
    expect(parseHash('#/ajustes')).toEqual({ kind: 'ajustes' });
  });

  it('un enlace desconocido o vacío lleva a Tu proyecto', () => {
    for (const hash of ['', '#', '#/', '#/nada', '#hub', '#/<script>'])
      expect(parseHash(hash)).toEqual(DEFAULT_ROUTE);
  });

  it('acepta enlaces con más partes', () => {
    expect(parseHash('#/valida/compite')).toEqual({ kind: 'tab', tab: 'valida' });
    expect(parseHash('#valida?x=1')).toEqual({ kind: 'tab', tab: 'valida' });
  });

  it('compara rutas', () => {
    expect(sameRoute({ kind: 'tab', tab: 'lanza' }, { kind: 'tab', tab: 'lanza' })).toBe(true);
    expect(sameRoute({ kind: 'tab', tab: 'lanza' }, { kind: 'ajustes' })).toBe(false);
  });

  it('el enlace a la versión clásica sale de la dirección de la nueva', () => {
    expect(classicHref('valida', '/validLance/nueva/')).toBe('/validLance/#valida');
    expect(classicHref('', '/validLance/nueva/')).toBe('/validLance/');
  });
});
