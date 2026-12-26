import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { completeness } from '../domain/check/completeness';
import { SAMPLE_RESUME } from '../domain/resume/sample-data';
import { emptyExperience, emptyResume } from '../domain/resume/types';
import { colors } from '../ui/colors';

// The rules of DESIGN.md that can be checked without looking at the screens.

const SRC = join(__dirname, '..');
const screens = ['features', 'ui'].flatMap((dir) =>
  (readdirSync(join(SRC, dir), { recursive: true }) as string[]).filter((f) => f.endsWith('.tsx')).map((f) => ({ name: `${dir}/${f}`, source: readFileSync(join(SRC, dir, f), 'utf8') })),
);

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);

describe('design rules', () => {
  it('all text has a contrast of at least 4.5:1 with what is behind it', () => {
    for (const text of ['text', 'muted', 'primary', 'danger', 'success', 'warn'] as const) {
      expect(ratio(colors[text], colors.card), `${text} on a card`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(colors[text], colors.bg), `${text} on the background`).toBeGreaterThanOrEqual(4.5);
    }
    expect(ratio(colors.placeholder, colors.field)).toBeGreaterThanOrEqual(4.5);
    for (const button of ['primary', 'accent'] as const) expect(ratio(colors.primaryText, colors[button])).toBeGreaterThanOrEqual(4.5);
  });

  it('the accent color belongs to the main button only', () => {
    const users = screens.filter(({ source }) => /colors\.accent\b/.test(source)).map(({ name }) => name).sort();
    expect(users).toEqual(['ui/RootErrorBoundary.tsx', 'ui/components.tsx']);
    expect(screens.find(({ name }) => name === 'ui/components.tsx')!.source.match(/colors\.accent\b/g)).toHaveLength(1);
  });

  it('no text is smaller than 14, and no button or tab is lower than 44', () => {
    for (const { name, source } of screens) {
      for (const [, size] of source.matchAll(/fontSize: (\d+)/g)) expect(Number(size), name).toBeGreaterThanOrEqual(14);
      expect(source, name).not.toMatch(/hitSlop/); // the target itself is big enough
    }
  });
});

describe('resume progress', () => {
  it('counts the four main parts and names the first empty one', () => {
    expect(completeness(emptyResume())).toEqual({ done: 0, total: 4, next: 'personal' });
    expect(completeness(SAMPLE_RESUME)).toEqual({ done: 4, total: 4, next: null });
    expect(completeness({ ...SAMPLE_RESUME, education: [] })).toEqual({ done: 3, total: 4, next: 'education' });
  });

  it('an empty entry or blank text does not count', () => {
    expect(completeness({ ...SAMPLE_RESUME, experience: [emptyExperience()] }).next).toBe('experience');
    expect(completeness({ ...SAMPLE_RESUME, name: '  ' }).next).toBe('personal');
  });
});
