/** Las preguntas de la primera vez, en orden. Aparte y sin nada más, porque la navegación las necesita. */
export const QUESTIONS = ['experiencia', 'negocio', 'idea', 'tiempo', 'presupuesto', 'objetivo'] as const;
export type QuestionId = (typeof QUESTIONS)[number];
