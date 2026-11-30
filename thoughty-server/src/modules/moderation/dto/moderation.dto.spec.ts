import { invalidPropertiesLikeApi, parseLikeApi } from '@/common/validation/dto-validation.test-helpers';
import { ModerationDecisionDto } from './admin-moderation.dto';
import { LiftRestrictionDto } from './restriction-lift.dto';
import { ReportEntryDto } from './report.dto';

describe('moderation DTOs', () => {
  it('takes a reason from the list and an optional note of at most 500 characters, blank as none', async () => {
    await expect(parseLikeApi(ReportEntryDto, { reason: 'self_harm', note: '  Worried  ' })).resolves.toEqual({
      reason: 'self_harm',
      note: 'Worried',
    });
    await expect(parseLikeApi(ReportEntryDto, { reason: 'spam', note: '   ' })).resolves.toEqual({ reason: 'spam', note: null });
    await expect(invalidPropertiesLikeApi(ReportEntryDto, { reason: 'other', note: 'n'.repeat(500) })).resolves.toEqual([]);
    await expect(invalidPropertiesLikeApi(ReportEntryDto, { reason: 'rude', note: 'n'.repeat(501) })).resolves.toEqual([
      'reason',
      'note',
    ]);
    // Who reports is the signed-in reader, never a field
    await expect(invalidPropertiesLikeApi(ReportEntryDto, { reason: 'spam', reporterId: 3 })).resolves.toEqual(['reporterId']);
  });

  it('takes an outcome and the actions, each from its list or a full date', async () => {
    await expect(
      invalidPropertiesLikeApi(ModerationDecisionDto, {
        outcome: 'uphold',
        reason: 'hate',
        privateBy: '2026-12-02T23:59:59.000Z',
        hide: 'removed',
        suspendUntil: '2026-12-29T23:59:59.000Z',
        ban: false,
      }),
    ).resolves.toEqual([]);
    await expect(
      invalidPropertiesLikeApi(ModerationDecisionDto, {
        outcome: 'warn',
        reason: 'rude',
        privateBy: 'soon',
        hide: 'gone',
        suspendUntil: '2026-13-40',
        ban: 'yes',
      }),
    ).resolves.toEqual(['outcome', 'reason', 'privateBy', 'hide', 'suspendUntil', 'ban']);
    // The admin is the signed-in caller, never a field
    await expect(invalidPropertiesLikeApi(ModerationDecisionDto, { outcome: 'dismiss', adminId: 1 })).resolves.toEqual([
      'adminId',
    ]);
  });

  it('lifts only with a note of at most 500 characters, trimmed, and nothing else', async () => {
    await expect(parseLikeApi(LiftRestrictionDto, { note: '  Appeal upheld  ' })).resolves.toEqual({ note: 'Appeal upheld' });
    await expect(invalidPropertiesLikeApi(LiftRestrictionDto, { note: 'n'.repeat(500) })).resolves.toEqual([]);
    for (const body of [{}, { note: '   ' }, { note: 'n'.repeat(501) }, { note: 3 }]) {
      await expect(invalidPropertiesLikeApi(LiftRestrictionDto, body)).resolves.toEqual(['note']);
    }
    // The admin is the one signed in, and the writer is the path's
    await expect(invalidPropertiesLikeApi(LiftRestrictionDto, { note: 'n', adminId: 1 })).resolves.toEqual(['adminId']);
  });
});
