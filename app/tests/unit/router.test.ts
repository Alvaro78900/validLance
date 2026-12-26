import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ROUTE,
  classicHref,
  TABS,
  hrefFor,
  isMovedHash,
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
    expect(parseHash('#/ruta/compite')).toEqual({ kind: 'tab', tab: 'ruta', sub: 'compite' });
    expect(parseHash('#/ruta/compite?x=1')).toEqual({ kind: 'tab', tab: 'ruta', sub: 'compite' });
    expect(parseHash('#/ruta/nada')).toEqual({ kind: 'tab', tab: 'ruta' });
    expect(parseHash('#/agentes/compite')).toEqual({ kind: 'tab', tab: 'agentes' });
    expect(parseHash('#ruta?x=1')).toEqual({ kind: 'tab', tab: 'ruta' });
  });

  it('los enlaces de la barra de antes llevan a su sitio nuevo', () => {
    expect(parseHash('#/valida/precio')).toEqual({ kind: 'tab', tab: 'ruta', sub: 'precio' });
    expect(parseHash('#/valida')).toEqual({ kind: 'tab', tab: 'ruta' });
    expect(parseHash('#/lanza')).toEqual({ kind: 'tab', tab: 'ruta' });
    expect(isMovedHash('#/valida/precio')).toBe(true);
    expect(isMovedHash('#/ruta/precio')).toBe(false);
    expect(isMovedHash('')).toBe(false);
  });

  it('Agentes va en el centro, con Astro y Orión dentro', () => {
    expect(TABS[2]).toBe('agentes');
    expect(TABS[0]).toBe('proyecto');
    expect(parseHash('#/agentes/astro')).toEqual({ kind: 'tab', tab: 'agentes', sub: 'astro' });
    expect(parseHash('#/agentes/orion')).toEqual({ kind: 'tab', tab: 'agentes', sub: 'orion' });
  });

  it('las pantallas de dentro tienen su enlace de ida y vuelta', () => {
    const r = { kind: 'tab', tab: 'ruta', sub: 'compite' } as const;
    expect(hrefFor(r)).toBe('#/ruta/compite');
    expect(parseHash(hrefFor(r))).toEqual(r);
    expect(sameRoute(r, { kind: 'tab', tab: 'ruta' })).toBe(false);
  });

  it('las secciones ya pasadas se abren aquí; las demás, en la clásica', () => {
    expect(sectionHref('compite')).toBe('#/ruta/compite');
    expect(sectionHref('genera')).toMatch(/#genera$/);
  });

  it('compara rutas', () => {
    expect(sameRoute({ kind: 'tab', tab: 'comunidad' }, { kind: 'tab', tab: 'comunidad' })).toBe(true);
    expect(sameRoute({ kind: 'tab', tab: 'comunidad' }, { kind: 'ajustes' })).toBe(false);
  });

  it('el enlace a la versión clásica sale de la dirección de la nueva', () => {
    expect(classicHref('valida', '/validLance/nueva/')).toBe('/validLance/#valida');
    expect(classicHref('', '/validLance/nueva/')).toBe('/validLance/');
  });
});
