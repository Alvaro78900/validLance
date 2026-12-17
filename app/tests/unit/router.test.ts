import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ROUTE,
  TABS,
  classicHref,
  hrefFor,
  parseHash,
  sameRoute,
  sectionHref,
} from '../../src/app/router';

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
    expect(parseHash('#/valida/compite')).toEqual({ kind: 'tab', tab: 'valida', sub: 'compite' });
    expect(parseHash('#/valida/compite?x=1')).toEqual({ kind: 'tab', tab: 'valida', sub: 'compite' });
    expect(parseHash('#/valida/nada')).toEqual({ kind: 'tab', tab: 'valida' });
    expect(parseHash('#/lanza/compite')).toEqual({ kind: 'tab', tab: 'lanza' });
    expect(parseHash('#valida?x=1')).toEqual({ kind: 'tab', tab: 'valida' });
  });

  it('las pantallas de dentro tienen su enlace de ida y vuelta', () => {
    const r = { kind: 'tab', tab: 'valida', sub: 'compite' } as const;
    expect(hrefFor(r)).toBe('#/valida/compite');
    expect(parseHash(hrefFor(r))).toEqual(r);
    expect(sameRoute(r, { kind: 'tab', tab: 'valida' })).toBe(false);
  });

  it('las secciones ya pasadas se abren aquí; las demás, en la clásica', () => {
    expect(sectionHref('compite')).toBe('#/valida/compite');
    expect(sectionHref('genera')).toMatch(/#genera$/);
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
