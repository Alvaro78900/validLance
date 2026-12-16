import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatDateTime, plural } from '../../src/lib/format';
import { modelLabel } from '../../src/lib/models';
import { canVibrate, isIos, isStandalone } from '../../src/lib/platform';
import { historyDepth, isOverlayStep } from '../../src/app/navigation';
import { MAX_TOASTS, dismissToast, runToastAction, showToast, toasts } from '../../src/state/toasts';

describe('dispositivo', () => {
  it('reconoce iPhone y iPad (también el que dice ser Mac)', () => {
    expect(isIos('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', 5)).toBe(true);
    expect(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe(true);
    expect(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe(false);
    expect(isIos('Mozilla/5.0 (Linux; Android 14)', 5)).toBe(false);
  });

  it('sabe si está instalada', () => {
    expect(isStandalone(true, undefined)).toBe(true);
    expect(isStandalone(false, true)).toBe(true);
    expect(isStandalone(false, undefined)).toBe(false);
  });

  it('sabe si puede vibrar', () => {
    expect(canVibrate({ vibrate: () => true })).toBe(true);
    expect(canVibrate({})).toBe(false);
  });
});

describe('textos', () => {
  it('nombres de modelos de negocio de la versión clásica', () => {
    expect(modelLabel('saas')).toBe('Software y apps (SaaS)');
    expect(modelLabel('desconocido')).toBeNull();
    expect(modelLabel(null)).toBeNull();
  });

  it('fechas y plurales', () => {
    expect(formatDateTime('2026-12-16T10:05:00Z', 'es-ES', 'UTC')).toMatch(/16 dic 2026.*10:05/);
    expect(formatDateTime('no es fecha')).toBe('');
    expect(plural(1, 'dato', 'datos')).toBe('1 dato');
    expect(plural(3, 'dato', 'datos')).toBe('3 datos');
  });
});

describe('historial', () => {
  it('lee cuántos pasos llevamos dentro de la app', () => {
    expect(historyDepth({ vlDepth: 3 })).toBe(3);
    expect(historyDepth(null)).toBe(0);
    expect(historyDepth({ vlDepth: 'x' })).toBe(0);
    expect(historyDepth({ vlDepth: -2 })).toBe(0);
    expect(isOverlayStep({ vlDepth: 1, vlOverlay: true })).toBe(true);
    expect(isOverlayStep({ vlDepth: 1 })).toBe(false);
  });
});

describe('avisos', () => {
  afterEach(() => {
    for (const t of toasts.value) dismissToast(t.id);
    vi.useRealTimers();
  });

  it('se cierran solos y como mucho hay 3 a la vez', () => {
    vi.useFakeTimers();
    for (let i = 0; i < 5; i++) showToast(`aviso ${String(i)}`);
    expect(toasts.value).toHaveLength(MAX_TOASTS);
    expect(toasts.value.map((t) => t.message)).toEqual(['aviso 2', 'aviso 3', 'aviso 4']);
    vi.advanceTimersByTime(4100);
    expect(toasts.value).toHaveLength(0);
  });

  it('el botón «Deshacer» se ejecuta una vez y cierra el aviso', () => {
    const run = vi.fn();
    showToast('Datos importados.', { action: { label: 'Deshacer', run } });
    const toast = toasts.value[0];
    expect(toast?.action?.label).toBe('Deshacer');
    if (toast) runToastAction(toast);
    expect(run).toHaveBeenCalledOnce();
    expect(toasts.value).toHaveLength(0);
  });
});
