import { describe, expect, it } from 'vitest';
import golden from './fixtures/precio-golden.json';
import { EST_DATA } from '../../src/data/estrategia.generated';
import {
  bandPos,
  nicePrice,
  presetBand,
  presetFits,
  priceAdvice,
  priceVerdict,
  recommendedPosition,
  tierOf,
  userBand,
} from '../../src/domain/compite/pricing';
import { cleanPrice } from '../../src/domain/compite/decisions';

interface GoldenCase {
  readonly id: string;
  readonly price: number | null;
  readonly pos: number | null;
  readonly tier: unknown;
}

const bandFor = (id: string) =>
  id === 'plana'
    ? { lo: 10, mid: 10, hi: 10 }
    : (EST_DATA.PRESETS[id]?.['band'] as { lo: number; hi: number });

describe('dónde queda tu precio: pruebas de oro contra la clásica', () => {
  const cases = golden as GoldenCase[];
  it('hay casos de todas las bandas', () => {
    expect(cases.length).toBeGreaterThan(200);
  });
  it.each(cases.map((c, i) => [i, c] as const))('caso %i', (_, c) => {
    const pos = c.price === null ? null : bandPos(c.price, bandFor(c.id));
    expect(pos).toBe(c.pos);
    expect(tierOf(pos)).toEqual(c.tier);
  });
});

describe('referencias de precio', () => {
  it('la banda del oficio trae unidad, tipo y fuente', () => {
    const band = presetBand('p_psi');
    expect(band).toMatchObject({ lo: 40, mid: 55, hi: 70, u: '€/sesión', t: 'p', src: ['trust'] });
    expect(presetBand('p_gest')).toBeNull();
    expect(presetBand(null)).toBeNull();
  });

  it('con tus precios apuntados sale tu propia banda (dato tuyo)', () => {
    expect(userBand([20, 12, 30], '€/h')).toMatchObject({ lo: 12, mid: 20, hi: 30, u: '€/h', t: 'u' });
    expect(userBand([10, 20, 30, 40], '')).toMatchObject({ mid: 25, u: '€' });
    // Uno solo, o todos iguales, no basta para una banda.
    expect(userBand([15], '€/h')).toBeNull();
    expect(userBand([15, 15], '€/h')).toBeNull();
  });

  it('precios redondos para proponer', () => {
    expect(nicePrice(7.3)).toBe(7.5);
    expect(nicePrice(37.4)).toBe(37);
    expect(nicePrice(212)).toBe(210);
    expect(nicePrice(1234)).toBe(1250);
  });

  it('un precio escrito se limpia', () => {
    expect(cleanPrice('19,90')).toBe(19.9);
    expect(cleanPrice('')).toBeNull();
    expect(cleanPrice(-3)).toBeNull();
    expect(cleanPrice('abc')).toBeNull();
  });
});

describe('el consejo depende del nivel de competencia, pero no decide por ti', () => {
  it('posición aconsejada', () => {
    expect(recommendedPosition('alta', false)).toBe('mid');
    expect(recommendedPosition('alta', true)).toBe('prem');
    expect(recommendedPosition('media', true)).toBe('mid');
    expect(recommendedPosition('baja', false)).toBe('prem');
  });

  it('tres opciones con sus tramos; solo una aconsejada', () => {
    const advice = priceAdvice(presetBand('p_psi'), 'alta', false);
    expect(advice.options.map((o) => [o.id, o.from, o.to])).toEqual([
      ['entry', 40, 47.5],
      ['mid', 47.5, 59.5],
      ['prem', 59.5, 70],
    ]);
    expect(advice.options.filter((o) => o.recommended).map((o) => o.id)).toEqual(['mid']);
    expect(advice.why).toMatch(/competencia es alta/);
    expect(advice.options[0]?.risk).toMatch(/guerra/);
  });

  it('sin banda, el consejo sigue pero sin cifras', () => {
    const advice = priceAdvice(null, 'baja', false);
    expect(advice.options.every((o) => o.from === null && o.start === null)).toBe(true);
    expect(advice.recommended).toBe('prem');
  });

  it('tu precio frente al mercado y al consejo', () => {
    const band = presetBand('p_psi');
    expect(priceVerdict(null, band, 'alta', 'mid')).toBeNull();
    expect(priceVerdict(52, band, 'alta', 'mid')).toMatchObject({ tier: { id: 'mid' }, matches: true });
    const cheap = priceVerdict(30, band, 'alta', 'mid');
    expect(cheap?.tier?.id).toBe('low');
    expect(cheap?.note).toMatch(/guerra de precios/);
    // Sin banda no se puede colocar: lo dice sin inventar.
    expect(priceVerdict(30, null, 'media', 'mid')).toEqual({ tier: null, note: '', matches: false });
  });
});

describe('la banda del oficio solo si encaja con tu idea', () => {
  it('psicología sí; clases particulares «online» no se confunden con psicología online', () => {
    expect(presetFits('p_psi', 'Terapia con psicólogos colegiados por videollamada')).toBe(true);
    expect(presetFits('p_psi', 'Clases particulares de matemáticas online para alumnos de ESO')).toBe(false);
    expect(presetFits('p_dis', 'Diseño de logos para pymes')).toBe(true);
    expect(presetFits(null, 'lo que sea')).toBe(false);
  });
});
