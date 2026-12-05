import { describe, expect, it } from 'vitest';
import { isApiErrorTranslationKey } from './apiErrorTranslationKeys';

describe('isApiErrorTranslationKey', () => {
    it('knows the codes of the main table and of each grouped table', () => {
        expect(isApiErrorTranslationKey('apiError_AUTH_2FA_UNAVAILABLE')).toBe(true);
        expect(isApiErrorTranslationKey('apiError_LIFE_AREA_NOT_FOUND')).toBe(true);
    });

    it('refuses a code no table translates, and an inherited property name', () => {
        expect(isApiErrorTranslationKey('apiError_NOT_A_CODE')).toBe(false);
        expect(isApiErrorTranslationKey('toString')).toBe(false);
        expect(isApiErrorTranslationKey('')).toBe(false);
    });
});
