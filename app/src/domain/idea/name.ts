/**
 * Nombre corto de la idea, igual que `LV.intake.deriveName` de la clásica:
 * 1) lo que vaya entre comillas, 2) «se llama X», 3) un nombre propio al principio («Bicimarket es…»),
 * 4) si no, un resumen de la primera frase sin las palabras de relleno.
 */
import { capitalize, clean } from './text';

export interface DerivedName {
  readonly v: string;
  readonly auto: boolean;
  readonly from?: 'comillas' | 'nombre' | 'inicio' | 'resumen';
}

const NOT_A_NAME =
  /^(quiero|quisiera|me|mi|una?|unos|unas|el|la|los|las|estoy|voy|tengo|pienso|planeo|hola|buenas|esto|es|se|ya|creo|necesito|busco|ofrezco|vendo|hago|soy|nuestro|nuestra|este|esta|esa|ese|proyecto|idea|negocio|app|plataforma|servicio|empresa|tienda|curso|trading)$/i;

const firstWord = (text: string): string => text.split(' ')[0] ?? '';

export function deriveName(idea: string): DerivedName {
  const text = clean(idea);
  if (!text) return { v: '', auto: true };

  const quoted =
    /[«“"]([^»”"\n]{2,30})[»”"]/.exec(text) ?? /(?:^|\s)['‘]([^'’\n]{2,30})['’](?=[\s.,:;!?]|$)/.exec(text);
  const inQuotes = quoted?.[1];
  if (inQuotes !== undefined && inQuotes.split(' ').length <= 4 && !/[.!?]/.test(inQuotes)) {
    return { v: inQuotes.trim(), auto: true, from: 'comillas' };
  }

  const called =
    /(?:se llama|llamad[oa]|llamarse|llamaremos|nombre(?: del proyecto)?(?: es)?|marca|proyecto|startup)\s*[:«“"]?\s*([A-ZÁÉÍÓÚÑ][\wÁÉÍÓÚÑáéíóúñ&.-]{1,22}(?:\s[A-ZÁÉÍÓÚÑ][\wáéíóúñ&.-]{1,18}){0,2})/.exec(
      text,
    )?.[1];
  if (called !== undefined && !NOT_A_NAME.test(firstWord(called))) {
    return { v: called.trim(), auto: true, from: 'nombre' };
  }

  const atStart =
    /^([A-ZÁÉÍÓÚÑ][\wÁÉÍÓÚÑáéíóúñ&.-]{2,22}(?:\s[A-ZÁÉÍÓÚÑ][\wáéíóúñ&.-]{2,18})?)(?:\s+es\b|\s*[:—–,]|\s+-\s)/.exec(
      text,
    )?.[1];
  if (
    atStart !== undefined &&
    !NOT_A_NAME.test(firstWord(atStart)) &&
    (/[a-záéíóúñ][A-ZÁÉÍÓÚÑ]/.test(atStart) ||
      atStart.split(' ').length > 1 ||
      /^[A-ZÁÉÍÓÚÑ]{2,}$/.test(atStart) ||
      atStart.length >= 4)
  ) {
    return { v: atStart.trim(), auto: true, from: 'inicio' };
  }

  return { v: summarize(text), auto: true, from: 'resumen' };
}

function summarize(text: string): string {
  let y = (text.split(/[,.!?\n;:]/)[0] ?? '').trim();
  y = y.replace(
    /^(?:hola[,.]?\s*)?(?:(?:quiero|quisiera|me gustar[ií]a|voy a|pienso|planeo|estoy pensando en|tengo (?:la )?idea de|mi idea es|la idea es|queremos|vamos a)\s+)?(?:(?:crear|montar|lanzar|abrir|hacer|empezar|desarrollar|fundar|poner en marcha|iniciar|vender|ofrecer|ser)\s+)?(?:(?:una?|el|la|unos|unas|mi|nuestro|nuestra)\s+)?/i,
    '',
  );
  const beforeMoney = y;
  y = y.replace(/\s+(?:por|a|desde|cobrando|con|de)?\s*\d[\d.,]*\s*(?:€|euros?\b|k\b|mil\b).*$/i, '');
  if (y.split(/\s+/).length < 2) y = beforeMoney;

  const forWhom =
    /^(.{2,30}?)\s+para\s+que\s+(?:(?:los|las|el|la|tus|sus|mis|nuestros|nuestras|nuestro|nuestra)\s+)?(.+)$/i.exec(
      y,
    );
  if (forWhom) {
    const words = (forWhom[2] ?? '').split(/\s+/);
    let cut = words.findIndex(
      (w, i) =>
        i > 0 &&
        /^[a-záéíóúñ]{4,}(?:an|en)$/i.test(w) &&
        !/^(?:imagen|examen|origen|joven|volumen|resumen|almac[eé]n|orden|desorden|certamen|abdomen|crimen|r[eé]gimen|dictamen|polen|gluten)$/i.test(
          w,
        ),
    );
    if (cut < 0) cut = Math.min(words.length, 2);
    y = `${forWhom[1] ?? ''} para ${words.slice(0, Math.min(cut, 3)).join(' ')}`;
  }

  const clause =
    /\s+(?:que|donde|cobrar[ií]a|cobrar[ií]amos|a partir de|para que|y\s+\w+(?:ar|er|ir)(?:lo|la|los|las|se)?)\s/i.exec(
      y,
    );
  if (clause && y.slice(0, clause.index).split(/\s+/).length >= 3) y = y.slice(0, clause.index);

  const helps =
    /^(\S+(?:\s+\S+)?)\s+(?:que\s+(?:ayuda|ayude|permite|sirve|conecta|ensena|enseña)\s+a|para\s+ayudar\s+a)\s+(.+?)(?:\s+a\s+\S+(?:ar|er|ir)\b.*)?$/i.exec(
      y,
    );
  if (helps?.[2]) y = `${helps[1] ?? ''} para ${helps[2]}`;
  y = y.split(/\s+/).filter(Boolean).slice(0, 6).join(' ');
  if (y.length > 42) y = y.slice(0, 41).replace(/\s+\S*$/, '');
  y = y.replace(
    /\s+(?:con|a|por|y)\s+(?:cuota|precio|tarifa|suscripci[oó]n|comisi[oó]n)(?:\s+(?:de|del))?$/i,
    '',
  );

  const tail = /\s+(?:con|que|donde|hech[oa]s?|cobrando|vendiendo)\s/i.exec(y);
  if (tail && y.slice(0, tail.index).split(/\s+/).length >= 3) y = y.slice(0, tail.index);

  for (let i = 0; i < 4; i++) {
    const trimmed = y.replace(
      /\s+(?:de|del|y|con|en|a|para|por|los|las|el|la|que|toda|todo|un|una|mi|tu|su|hech[oa]s?)$/i,
      '',
    );
    if (trimmed === y) break;
    y = trimmed;
  }
  return y ? capitalize(y) : '';
}
