// IndexedDB falsa en memoria para las pruebas (jsdom no trae una).
import 'fake-indexeddb/auto';
import { cleanup } from '@testing-library/preact';
import { afterEach } from 'vitest';

// Cada prueba empieza con la página vacía.
afterEach(() => {
  cleanup();
});
