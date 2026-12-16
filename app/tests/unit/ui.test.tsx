import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { ErrorBoundary } from '../../src/ui/ErrorBoundary';
import { SWIPE_CLOSE_DISTANCE, shouldCloseAfterSwipe } from '../../src/ui/Sheet';
import { readErrorLog } from '../../src/state/errors';

function Broken(): never {
  throw new Error('fallo de prueba');
}

describe('pantalla de error amable', () => {
  it('si una pantalla falla, enseña el aviso en vez de una pantalla en blanco y lo apunta', async () => {
    render(
      <ErrorBoundary where="prueba">
        <Broken />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert').textContent).toContain('Algo ha fallado en esta pantalla');
    expect(screen.getByText(/Tus datos están a salvo/)).toBeTruthy();
    expect(screen.getByRole('link', { name: /versión clásica/ }).getAttribute('href')).toBe('/');
    const log = await readErrorLog();
    expect(log.some((e) => e.where === 'prueba' && e.message === 'fallo de prueba')).toBe(true);
  });

  it('«Reintentar» vuelve a intentarlo', () => {
    let fail = true;
    function Sometimes() {
      if (fail) throw new Error('una vez');
      return <p>Funciona</p>;
    }
    render(
      <ErrorBoundary where="prueba">
        <Sometimes />
      </ErrorBoundary>,
    );
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: /Reintentar/ }));
    expect(screen.getByText('Funciona')).toBeTruthy();
  });
});

describe('hoja deslizable', () => {
  it('se cierra si arrastras lo suficiente o rápido, y no si vas hacia arriba', () => {
    expect(shouldCloseAfterSwipe(SWIPE_CLOSE_DISTANCE, 1000)).toBe(true);
    expect(shouldCloseAfterSwipe(40, 50)).toBe(true);
    expect(shouldCloseAfterSwipe(40, 400)).toBe(false);
    expect(shouldCloseAfterSwipe(-200, 100)).toBe(false);
    expect(shouldCloseAfterSwipe(0, 0)).toBe(false);
  });
});
