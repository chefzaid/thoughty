import { invalidPropertiesLikeApi, parseLikeApi } from '@/common/validation/dto-validation.test-helpers';
import { PublishAnnouncementDto, SetAppLimitDto, SetMaintenanceDto, toPlainText } from './admin-settings.dto';

describe('admin settings DTOs', () => {
  it('keeps text as typed, line breaks included, without control or direction characters', () => {
    expect(toPlainText({ value: '  <b>Hi</b>\r\nthere\u0007‮ ' })).toBe('<b>Hi</b>\nthere');
    expect(toPlainText({ value: 3 })).toBe(3);
  });

  it('takes an announcement in any language, with an optional severity, end and note', async () => {
    await expect(parseLikeApi(PublishAnnouncementDto, { en: ' Hi ', fr: '', severity: 'warning', endsAt: '2026-12-06T10:00:00Z', note: 'n' })).resolves.toEqual(
      expect.objectContaining({ en: 'Hi', fr: '', severity: 'warning' }),
    );
    expect(await invalidPropertiesLikeApi(PublishAnnouncementDto, { en: 'x'.repeat(501), fr: 3, severity: 'loud', endsAt: 'Sunday', note: 'n'.repeat(501) })).toEqual(
      ['en', 'fr', 'severity', 'endsAt', 'note'],
    );
    expect(await invalidPropertiesLikeApi(PublishAnnouncementDto, { fr: 'Salut' })).toEqual(['en']);
    await expect(parseLikeApi(PublishAnnouncementDto, { en: '', fr: '', es: ' Hola ' })).resolves.toEqual(expect.objectContaining({ es: 'Hola' }));
    expect(await invalidPropertiesLikeApi(PublishAnnouncementDto, { en: '', fr: '', es: 'x'.repeat(501) })).toEqual(['es']);
    expect(await invalidPropertiesLikeApi(PublishAnnouncementDto, { en: '', fr: '', es: 3 })).toEqual(['es']);
  });

  it('takes maintenance on or off with an optional message, and a limit as a whole number', async () => {
    expect(await invalidPropertiesLikeApi(SetMaintenanceDto, { readOnly: true, message: null })).toEqual([]);
    expect(await invalidPropertiesLikeApi(SetMaintenanceDto, { readOnly: 'yes', message: 'm'.repeat(501) })).toEqual(['readOnly', 'message']);
    expect(await invalidPropertiesLikeApi(SetAppLimitDto, { value: 3 })).toEqual([]);
    expect(await invalidPropertiesLikeApi(SetAppLimitDto, { value: 2.5 })).toEqual(['value']);
  });
});
