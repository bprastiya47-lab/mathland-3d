import type { MathQuestion } from '../types/game';

export const CLOCK_TOWER_HINT =
  'Jarum pendek menunjukkan jam, jarum panjang menunjukkan menit.';

const PERIMETER_REGEX = /Keliling\s+(\d+)\s*(?:×|x|\*|dikali)\s*(\d+)/gi;

export function cleanUiText(text: string): string {
  return text
    .replace(/(#\d+)\s*—\s*/g, '$1: ')
    .replace(/\s*—\s*/g, ', ')
    .replace(/–/g, '-');
}

export function sanitizeValueStrings<T>(val: T): T {
  if (typeof val === 'string') {
    return cleanUiText(val) as unknown as T;
  }
  if (Array.isArray(val)) {
    return val.map((item) => sanitizeValueStrings(item)) as unknown as T;
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = sanitizeValueStrings(v);
    }
    return out as T;
  }
  return val;
}

export function normalizeMathText(text: string): string {
  return cleanUiText(
    text.replace(
      PERIMETER_REGEX,
      'Keliling persegi panjang: panjang $1, lebar $2'
    )
  );
}

export function normalizeHintText(
  minigameId: string | null | undefined,
  hint: string
): string {
  if (minigameId === 'clock_tower') {
    return CLOCK_TOWER_HINT;
  }
  return normalizeMathText(hint);
}

export function normalizeQuestion(question: MathQuestion): MathQuestion {
  const sanitizedPayload = sanitizeValueStrings(question.payload);
  const rawExpr = sanitizedPayload?.expression;
  const nextPayload =
    typeof rawExpr === 'string'
      ? {
          ...sanitizedPayload,
          expression: normalizeMathText(rawExpr),
        }
      : sanitizedPayload;

  return {
    ...question,
    prompt_text: normalizeMathText(question.prompt_text),
    tts_text: normalizeMathText(question.tts_text),
    hint_text:
      question.minigame_id === 'clock_tower'
        ? CLOCK_TOWER_HINT
        : normalizeMathText(question.hint_text),
    payload: nextPayload,
  };
}
