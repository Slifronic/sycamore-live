// Typed check-in codes, forgiving on input (Postel's law). A volunteer can type
// or paste "abc 123", "ABC-123", "abc123", a fullwidth code, or the whole
// check-in link, and it becomes the six characters the server looks up.
// The server's normalizeCheckinCode (src/lib/vol-data.ts) still runs on every
// request; this file only shapes what the input shows and sends.

export const CODE_LENGTH = 6;

/** Pulls the code out of a pasted check-in link, if that's what was pasted. */
function fromLink(raw: string): string | null {
  const m = raw.match(/[?&]code=([^&#\s]+)/i);
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]!);
  } catch {
    return m[1]!;
  }
}

/**
 * Trims, ignores case, drops spaces, dashes and anything else that isn't a
 * letter or a digit, and keeps the first six. NFKC folds fullwidth characters
 * (ＡＢＣ１２３) into the plain ones first.
 */
export function normalizeCode(raw: string): string {
  const text = raw.normalize('NFKC');
  const fromUrl = fromLink(text);
  return (fromUrl ?? text).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH);
}

/** Whether the value is a complete code (six characters after normalising). */
export const isCompleteCode = (code: string) => normalizeCode(code).length === CODE_LENGTH;
