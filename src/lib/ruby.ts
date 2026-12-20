// {漢字|よみ} ruby markup used in the data texts.

export type RubyPart = string | { base: string; ruby: string };

export function parseRuby(text: string): RubyPart[] {
  const parts: RubyPart[] = [];
  const re = /\{([^|{}]+)\|([^|{}]+)\}/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index! > last) parts.push(text.slice(last, m.index));
    parts.push({ base: m[1], ruby: m[2] });
    last = m.index! + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

/** Plain text with the readings dropped, for aria-labels and titles. */
export function stripRuby(text: string): string {
  return parseRuby(text)
    .map((p) => (typeof p === 'string' ? p : p.base))
    .join('');
}
