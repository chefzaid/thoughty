import { readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { listFiles, listStylesheets, statements, withoutComments } from './test/stylesheets';

/**
 * A transition of `all` also animates sizes: when the window crosses a breakpoint, a button's padding, gap, width and
 * height ease to their new values, and for that time the page can be wider than the window (the menu's buttons made it
 * 587px wide at 390px). So every transition names what it animates (colors, shadows, transforms, opacity), and no
 * element uses Tailwind's `transition-all`, which is `transition-property: all`.
 */
const SRC = import.meta.dirname;
const TIME = /^-?[\d.]+m?s$/;
const TIMING_FUNCTION = /^(?:ease|ease-in|ease-out|ease-in-out|linear|step-start|step-end|(?:steps|cubic-bezier|linear)\(.*\))$/;
const NOT_A_PROPERTY = new Set(['allow-discrete', 'normal']);
const WIDE_KEYWORDS = new Set(['none', 'initial', 'inherit', 'unset', 'revert', 'revert-layer']);

/** A value split at its commas, leaving those inside parentheses (`cubic-bezier(0, 0, 1, 1)`). */
function topLevelItems(value) {
  const items = [''];
  let depth = 0;
  for (const char of value) {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (char === ',' && depth === 0) items.push('');
    else items[items.length - 1] += char;
  }
  return items.map((item) => item.trim()).filter(Boolean);
}

/** The words of one transition, keeping a function and its arguments together. */
function words(item) {
  return item.match(/[\w-]+\([^)]*\)|[^\s]+/g) ?? [];
}

/** The property one item of a `transition` shorthand animates: `all` when it names none. */
function transitionedProperty(item) {
  const named = words(item).find((word) => !TIME.test(word) && !TIMING_FUNCTION.test(word) && !NOT_A_PROPERTY.has(word));
  return named ?? 'all';
}

/** Every transition and transition-property declaration of a stylesheet, those inside `@media` and `@supports` too. */
function transitionDeclarations(css) {
  return statements(withoutComments(css)).flatMap(({ prelude, body }) => {
    if (body === null || prelude.startsWith('@keyframes')) return [];
    if (prelude.startsWith('@')) return transitionDeclarations(body);
    return statements(`${body};`)
      .filter((statement) => statement.body === null && /^transition(?:-property)?\s*:/.test(statement.prelude))
      .map((statement) => {
        const colon = statement.prelude.indexOf(':');
        return {
          selector: prelude.replaceAll(/\s+/g, ' '),
          property: statement.prelude.slice(0, colon).trim(),
          value: statement.prelude.slice(colon + 1).replace(/!\s*important\s*$/, '').trim(),
        };
      });
  });
}

/** The declarations among `css` that transition every property, as `selector { declaration }`. */
function transitionsOfAll(css) {
  return transitionDeclarations(css)
    .filter(({ value }) => !WIDE_KEYWORDS.has(value))
    .filter(({ property, value }) => topLevelItems(value).some((item) =>
      (property === 'transition' ? transitionedProperty(item) : item) === 'all'))
    .map(({ selector, property, value }) => `${selector} { ${property}: ${value} }`);
}

const stylesheets = listStylesheets(SRC).map((file) => ({ name: relative(SRC, file), css: readFileSync(file, 'utf8') }));
const scripts = listFiles(SRC, ['.ts', '.tsx'])
  .filter((file) => !/\.test(?:-helpers)?\.tsx?$/.test(file) && !file.includes(`${join(SRC, 'generated')}`))
  .map((file) => ({ name: relative(SRC, file), source: readFileSync(file, 'utf8') }));

describe('transitions', () => {
  it('reads a transition of all, named or left implicit, and lets named properties through', () => {
    const css = `
      .a { transition: all 0.2s ease; }
      .b { transition: 0.3s; }
      .c { transition: color 0.2s, background-color 0.2s cubic-bezier(0.4, 0, 0.2, 1); }
      .d { transition: opacity 0.2s, 0.2s ease-in; }
      .e { transition-property: color, all; }
      .f { transition-property: color, box-shadow; transition: none; }
      @media (max-width: 640px) { .g { transition: all 1s !important; } }
      .h { transition: transform 0.15s steps(4, end), opacity 0.2s allow-discrete; }`;
    expect(transitionsOfAll(css)).toEqual([
      '.a { transition: all 0.2s ease }',
      '.b { transition: 0.3s }',
      '.d { transition: opacity 0.2s, 0.2s ease-in }',
      '.e { transition-property: color, all }',
      '.g { transition: all 1s }',
    ]);
  });

  it('names what each stylesheet animates, so no size eases across a breakpoint', () => {
    expect(stylesheets.length).toBeGreaterThan(10);
    expect(stylesheets.flatMap(({ name, css }) => transitionsOfAll(css).map((rule) => `${name}: ${rule}`))).toEqual([]);
  });

  it('uses Tailwind’s `transition` (colors, opacity, shadows, transforms), never `transition-all`', () => {
    expect(scripts.filter(({ source }) => /(?:^|[\s"'`:!])transition-all(?![\w-])/.test(source)).map(({ name }) => name)).toEqual([]);
  });
});
