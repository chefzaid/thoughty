import { describe, expect, it } from 'vitest';

import { getVisibilityButtonClass, nextToggledVisibility, visibilityButtonTitle } from './entryVisibility';
import { getTranslation } from './translations';

const t = (key: string) => getTranslation('en', key);

describe('entry visibility', () => {
  it('colors public green, selected people sky blue and private gray', () => {
    expect(getVisibilityButtonClass('public')).toContain('border-green-500');
    expect(getVisibilityButtonClass('selected', 'light')).toBe('border-sky-500 bg-sky-500/10 text-sky-700');
    expect(getVisibilityButtonClass('selected', 'dark')).toContain('text-sky-400');
    expect(getVisibilityButtonClass('private', 'light')).toContain('border-gray-300');
    expect(getVisibilityButtonClass('private')).toContain('border-gray-600');
  });

  it('switches private to public, and public or selected people back to private', () => {
    expect(nextToggledVisibility('private')).toBe('public');
    expect(nextToggledVisibility('public')).toBe('private');
    expect(nextToggledVisibility('selected')).toBe('private');
    expect(nextToggledVisibility(null)).toBe('private');
  });

  it('says why the switch is as it is', () => {
    expect(visibilityButtonTitle({ timeCapsule: {}, publicSharing: true, visibility: 'private' }, t)).toBe(t('timeCapsuleVisibilityLocked'));
    expect(visibilityButtonTitle({ timeCapsule: null, publicSharing: false, visibility: 'private' }, t)).toBe(t('featureOffPublicVisibility'));
    expect(visibilityButtonTitle({ timeCapsule: null, publicSharing: true, visibility: 'selected' }, t)).toBe(t('selectedTooltip'));
    expect(visibilityButtonTitle({ timeCapsule: null, publicSharing: true, visibility: 'public' }, t)).toBe(t('publicTooltip'));
    expect(visibilityButtonTitle({ timeCapsule: null, publicSharing: true, visibility: null }, t)).toBe(t('privateTooltip'));
  });
});
