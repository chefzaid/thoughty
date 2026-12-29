import { BadRequestException } from '@nestjs/common';
import { getMetadataStorage } from 'class-validator';
import { parseLikeApi } from '@/common/validation/dto-validation.test-helpers';
import { UpdateConfigDto, USER_CONFIG_KEYS } from './config.dto';

describe('UpdateConfigDto', () => {
  const validate = (body: Record<string, unknown>) => parseLikeApi(UpdateConfigDto, body);

  it('lists exactly the keys the DTO validates', () => {
    const validated = new Set(
      getMetadataStorage()
        .getTargetValidationMetadatas(UpdateConfigDto, '', true, false)
        .map((metadata) => metadata.propertyName),
    );
    expect([...validated].sort()).toEqual([...USER_CONFIG_KEYS].sort());
  });

  it('accepts the configuration the web sends, storing numbers and booleans as text', async () => {
    const result = await validate({
      theme: 'light',
      name: 'Jane',
      bio: '',
      email: 'jane@example.com',
      birthday: '1990-04-02',
      gender: '',
      avatarUrl: 'data:image/jpeg;base64,/9j/4AAQ==',
      fontFamily: 'serif',
      fontSize: 18,
      fontColor: '#112233',
      lineSpacing: 'relaxed',
      letterSpacing: 'wider',
      highContrast: true,
      ttsVoiceUri: '',
      language: 'fr',
      maxPinnedEntries: 3,
      defaultCommentPolicy: 'closed',
      readDates: false,
      streakCard: false,
      quietMode: true,
      comfortReads: false,
      entryLocation: true,
      lifeTracking: true,
      memoirSimpleMode: true,
      onboardingDone: true,
      openRouterModel: 'anthropic/claude-sonnet-4:beta',
      openRouterTagModel: '',
      openRouterWritingModel: '',
      openRouterChatModel: '',
      openRouterToneModel: '',
      openRouterSummaryModel: '',
      openRouterPromptModel: '',
      openRouterBookModel: '',
      autoTagMaxTags: '0',
      tagMetadata: '{}',
      entryTemplates: '[]',
      promptCardsDrawn: 'gratitude-3,smallJoys-12',
      subscriptionPlan: 'pro',
      paymentMethodLabel: 'Visa ending 1111',
    });

    expect(result).toMatchObject({
      fontSize: '18',
      highContrast: 'true',
      maxPinnedEntries: '3',
      readDates: 'false',
      streakCard: 'false',
      quietMode: 'true',
      comfortReads: 'false',
      entryLocation: 'true',
      lifeTracking: 'true',
      memoirSimpleMode: 'true',
      onboardingDone: 'true',
    });
  });

  it.each([
    ['fontFamily', ['system', 'serif', 'modern', 'mono', 'legible']],
    ['lineSpacing', ['normal', 'relaxed', 'loose']],
    ['letterSpacing', ['normal', 'wide', 'wider']],
    ['lifeYearStartMonth', ['1', '4', '9', '12']],
  ])('accepts every %s step', async (key, values) => {
    for (const value of values) {
      await expect(validate({ [key]: value })).resolves.toMatchObject({ [key]: value });
    }
  });

  it('accepts the prompt cards drawn, or none', async () => {
    await expect(validate({ promptCardsDrawn: 'people-1,places-12,smallJoys-7' })).resolves.toBeDefined();
    await expect(validate({ promptCardsDrawn: '' })).resolves.toBeDefined();
  });

  it('accepts an http(s) avatar and an empty one', async () => {
    await expect(validate({ avatarUrl: 'https://lh3.googleusercontent.com/a/x' })).resolves.toBeDefined();
    await expect(validate({ avatarUrl: '' })).resolves.toBeDefined();
  });

  it.each([
    'openRouterApiKey',
    'cloud_google_drive_access_token',
    'cloud_dropbox_refresh_token',
    'cloud_onedrive_sync_enabled',
    'cloud_google_drive_last_sync_hash',
    'io_dateFormat',
    'somethingElse',
    // Retired: a new entry starts with its diary's default visibility
    'defaultVisibility',
  ])('rejects the reserved or unknown key %s', async (key) => {
    await expect(validate({ theme: 'dark', [key]: 'x' })).rejects.toThrow(BadRequestException);
  });

  it.each([
    ['theme', 'purple'],
    ['language', 'de'],
    ['defaultCommentPolicy', 'friends'],
    ['subscriptionPlan', 'enterprise'],
    ['highContrast', 'yes'],
    ['streakCard', 'off'],
    ['quietMode', 'on'],
    ['quietMode', 1],
    ['comfortReads', 'no'],
    ['entryLocation', 'gps'],
    ['memoirSimpleMode', 'yes'],
    ['lifeTracking', 'on'],
    ['lifeYearStartMonth', '0'],
    ['lifeYearStartMonth', '13'],
    ['lifeYearStartMonth', 'April'],
    ['onboardingDone', 'done'],
    ['fontColor', 'red'],
    ['fontSize', '1e9'],
    ['fontFamily', 'comic'],
    ['lineSpacing', '2'],
    ['lineSpacing', 2],
    ['lineSpacing', ''],
    ['letterSpacing', 'huge'],
    ['letterSpacing', '0.1em'],
    ['birthday', 'tomorrow'],
    ['avatarUrl', 'javascript:alert(1)'],
    ['avatarUrl', 'data:image/svg+xml;base64,PHN2Zy8+'],
    ['name', 'x'.repeat(201)],
    ['tagMetadata', { work: { color: '#fff' } }],
    ['entryTemplates', ['a']],
    ['promptCardsDrawn', 'gratitude-3,'],
    ['promptCardsDrawn', 'gratitude 3'],
    ['promptCardsDrawn', ['gratitude-3']],
    ['promptCardsDrawn', `gratitude-1${',gratitude-1'.repeat(200)}`],
  ])('rejects an invalid %s', async (key, value) => {
    await expect(validate({ [key]: value })).rejects.toThrow(BadRequestException);
  });
});
