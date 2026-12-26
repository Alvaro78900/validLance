/**
 * Iconos de línea dibujados aquí mismo (sin librerías ni archivos externos).
 * Son decorativos: el texto o el aria-label del botón dice lo que hace.
 */
const PATHS = {
  project: ['M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z', 'M4 7.5 12 12l8-4.5', 'M12 12v9'],
  valida: ['M21 12a9 9 0 1 1-9-9', 'm8 11.5 3 3L21 4.5'],
  person: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M4.5 20.5a7.5 7.5 0 0 1 15 0'],
  // Orión: un planeta con su anillo.
  planet: [
    'M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z',
    'M7.2 8.4C3.9 9.9 1.8 12.2 2.3 13.6c.7 2 6.2 1.5 12-.9s9.6-5.9 8.8-7.9c-.5-1.3-3-1.5-6.3-.7',
  ],
  send: ['M4.5 12 20 4.5 14.5 20l-3-6.5-7-1.5Z', 'm11.5 13.5 4-4.5'],
  chat: ['M4 5h16v11H10l-5 4v-4H4z'],
  // Astro en el centro, una órbita y un agente girando.
  agents: [
    'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
    'M20.5 12A8.5 8.5 0 1 1 15.6 4.3',
    'M19 3.6a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8Z',
  ],
  lanza: [
    'M4.5 19.5 9 15',
    'M14.5 4.5c2.5-.5 4.5-.5 5 0s.5 2.5 0 5L13 16l-5-5 6.5-6.5Z',
    'M8 11 4.5 10l3-3H11',
    'M13 16l1 3.5 3-3V13',
  ],
  people: [
    'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
    'M2.5 20a6.5 6.5 0 0 1 13 0',
    'M16 4.3a3.5 3.5 0 0 1 0 6.4',
    'M18 14a6.5 6.5 0 0 1 3.5 6',
  ],
  settings: [
    'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
    'M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z',
  ],
  minus: ['M5 12h14'],
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z', 'm16.2 16.2 4.3 4.3'],
  back: ['m15 5-7 7 7 7'],
  external: ['M14 4h6v6', 'M20 4 11 13', 'M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'],
  download: ['M12 4v11', 'm7 10 5 5 5-5', 'M4 20h16'],
  upload: ['M12 15V4', 'm7 9 5-5 5 5', 'M4 20h16'],
  trash: ['M4 7h16', 'M10 11v6', 'M14 11v6', 'M6 7l1 13h10l1-13', 'M9 7V4h6v3'],
  refresh: ['M20 11a8 8 0 0 0-14.5-4.5L4 8', 'M4 4v4h4', 'M4 13a8 8 0 0 0 14.5 4.5L20 16', 'M20 20v-4h-4'],
  offline: [
    'M3 3l18 18',
    'M8.5 16.5a5 5 0 0 1 7 0',
    'M5 12.5a10 10 0 0 1 4.5-2.4',
    'M14.5 10.1A10 10 0 0 1 19 12.5',
    'M2 8.8a15 15 0 0 1 4.2-2.6',
    'M10.7 5.1A15 15 0 0 1 22 8.8',
    'M12 20h.01',
  ],
  install: [
    'M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z',
    'M12 7v7',
    'm9 11 3 3 3-3',
    'M11 18.5h2',
  ],
  share: [
    'M12 3v12',
    'm8 7 4-4 4 4',
    'M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1',
  ],
  plusSquare: [
    'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z',
    'M12 8v8',
    'M8 12h8',
  ],
  close: ['M6 6l12 12', 'M18 6 6 18'],
  copy: ['M9 9h11v11H9z', 'M5 15H4V4h11v1'],
  alert: ['M12 3 2 20h20L12 3Z', 'M12 10v4', 'M12 17h.01'],
  lock: ['M6 11h12v10H6z', 'M8 11V7a4 4 0 0 1 8 0v4'],
  vibrate: ['M8 3h8v18H8z', 'M4 8v8', 'M20 8v8', 'M2 10v4', 'M22 10v4'],
  chevron: ['m9 5 7 7-7 7'],
  check: ['m5 12.5 4.5 4.5L19 7.5'],
  route: [
    'M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
    'M18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
    'M8 17h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7',
  ],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M12 7v5l3 2'],
  euro: ['M17 6.5A7 7 0 1 0 17 17.5', 'M4 10h9', 'M4 14h9'],
  pen: ['M4 20h4L19 9l-4-4L4 16v4Z', 'm13.5 6.5 4 4'],
  trend: ['M3 17 9 11l4 4 8-8', 'M15 7h6v6'],
  compare: ['M4 20V10', 'M10 20V4', 'M16 20v-7', 'M22 20H2'],
  star: ['M12 3.5 14.6 8.8l5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.5Z'],
  plus: ['M12 5v14', 'M5 12h14'],
  bulb: [
    'M9 18h6',
    'M10 21h4',
    'M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z',
  ],
  target: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', 'M12 12h.01'],
  eye: ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z'],
  // Modelos de negocio
  'm-saas': ['M3 5h18v14H3z', 'M3 9h18', 'm10 12-2 2.5 2 2.5', 'm14 12 2 2.5-2 2.5'],
  'm-trade': ['M3 20h18', 'm4 16 5-5 4 3 7-8', 'M16 6h4v4'],
  'm-serv': ['M4 8h16v11H4z', 'M9 8V5h6v3', 'M4 13h16'],
  'm-shop': ['M5 8h14l-1 12H6L5 8Z', 'M9 8a3 3 0 0 1 6 0'],
  'm-info': ['M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4z', 'M20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z'],
  'm-otro': [
    'M4 4h7v7H4z',
    'M13 13h7v7h-7z',
    'M17 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z',
    'M7.5 13 4 20h7l-3.5-7Z',
  ],
} as const;

export type IconName = keyof typeof PATHS;

export function isIconName(name: string): name is IconName {
  return name in PATHS;
}

export function Icon({ name, size = 22 }: { readonly name: IconName; readonly size?: number }) {
  return (
    <svg
      class="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
