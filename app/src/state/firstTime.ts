/** Lo que vas contestando la primera vez. Aguanta una recarga; se borra al crear el proyecto. */
import { signal } from '@preact/signals';
import {
  firstExtras,
  firstPanel,
  QUESTIONS,
  type Answers,
  type QuestionId,
} from '../domain/project/firstTime';
import { classic, fromPanel, writeClassic } from './classic';

const KEY = 'vl-primera-vez';

function load(): Answers {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? '{}');
    if (typeof saved !== 'object' || saved === null) return {};
    return Object.fromEntries(
      Object.entries(saved).filter(
        ([k, v]) =>
          (k === 'otro' && typeof v === 'string') ||
          ((QUESTIONS as readonly string[]).includes(k) && (v === null || typeof v === 'string')),
      ),
    );
  } catch {
    return {};
  }
}

export const answers = signal<Answers>(load());

function keep(next: Answers): void {
  answers.value = next;
  try {
    if (Object.keys(next).length) sessionStorage.setItem(KEY, JSON.stringify(next));
    else sessionStorage.removeItem(KEY);
  } catch {
    // Sin sitio donde guardarlo, sigue en memoria.
  }
}

export function answer(question: QuestionId, value: string | null, otro = ''): void {
  const { otro: before, ...rest } = answers.value;
  const custom = question === 'negocio' ? (value === 'otro' ? otro.trim() : '') : (before ?? '');
  keep({ ...rest, [question]: value, ...(custom ? { otro: custom } : {}) });
}

export function forgetAnswers(): void {
  keep({});
}

/** Crea el proyecto con lo contestado. */
export function createProject(now: Date = new Date()): Promise<boolean> {
  const given = answers.value;
  const { agentIdea } = classic.value;
  return writeClassic(
    fromPanel((panel) => firstPanel(panel, given, now.getTime(), agentIdea), firstExtras(given, now)),
    { done: '', where: 'crear tu proyecto' },
  );
}
