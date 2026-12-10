import { afterEach, describe, expect, it } from 'vitest';

import { logFieldFields } from '../components/Life/lifeLogFieldDraft';
import { isLifeCurrency, lifeCurrency, setLifeCurrency } from './lifeCurrency';

describe('the writer’s currency', () => {
  afterEach(() => setLifeCurrency(null));

  it('starts amounts with the language’s money until the writer chooses one, then with theirs', () => {
    expect([lifeCurrency('en'), lifeCurrency('fr'), lifeCurrency('es')]).toEqual(['$', '€', '€']);
    setLifeCurrency(' CHF ');
    expect([lifeCurrency('en'), lifeCurrency('fr')]).toEqual(['CHF', 'CHF']);
    expect(logFieldFields(undefined, 'en').unit).toBe('CHF');
    setLifeCurrency('');
    expect(lifeCurrency('en')).toBe('$');
  });

  it('takes empty text or up to eight characters without spaces', () => {
    expect(['', '€', 'CHF', 'R$', '12345678'].every(isLifeCurrency)).toBe(true);
    expect(['123456789', 'US $', ' '].some(isLifeCurrency)).toBe(false);
  });
});
