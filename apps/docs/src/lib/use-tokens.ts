import { useEffect, useState } from 'react';
import { useDesign, useDensity } from './design-store';

const read = (tokens: readonly string[]) => {
  const style = getComputedStyle(document.documentElement);
  return Object.fromEntries(tokens.map((token) => [token, style.getPropertyValue(token).trim()]));
};

/** The live value of each token on the root, re-read whenever the design,
 *  density, theme or accent changes — so a docs page shows the active
 *  design's numbers, not Frame's. */
export function useTokens(tokens: readonly string[]): Record<string, string> {
  const design = useDesign();
  const density = useDensity();
  const [values, setValues] = useState(() => read(tokens));
  const key = tokens.join('|');

  useEffect(() => {
    setValues(read(tokens));
    const observer = new MutationObserver(() => setValues(read(tokens)));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-accent', 'data-design', 'data-density', 'style'],
    });
    return () => observer.disconnect();
    // tokens is read through key so a new array with the same tokens doesn't re-subscribe
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, design, density]);

  return values;
}

const CONTROL_SIZES = ['--fk-control-h-sm', '--fk-control-h-md', '--fk-control-h-lg'] as const;

/** The sm / md / lg control heights of the active design and density,
 *  written "24 / 30 / 34px". Pass `2` for sm / md only. */
export function useControlSizes(count: 2 | 3 = 3): string {
  const values = useTokens(CONTROL_SIZES);
  return `${CONTROL_SIZES.slice(0, count).map((token) => parseFloat(values[token]!) || '?').join(' / ')}px`;
}
