import { parseRuby } from '../lib/ruby';

/**
 * Renders {漢字|よみ} markup as <ruby>. Wrapped in one span so flex/grid parents
 * treat the whole phrase as a single item.
 */
export function Ruby({ text }: { text: string }) {
  return (
    <span class="rb">
      {parseRuby(text).map((p, i) =>
        typeof p === 'string' ? (
          p
        ) : (
          <ruby key={i}>
            {p.base}
            <rt>{p.ruby}</rt>
          </ruby>
        ),
      )}
    </span>
  );
}
