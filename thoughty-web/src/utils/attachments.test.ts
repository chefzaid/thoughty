import { describe, expect, it } from 'vitest';
import { DEFAULT_APP_LIMITS, setAppLimits } from './appLimits';
import { getTranslation, translations, type TranslationKey } from './translations';
import {
  ALLOWED_ATTACHMENT_TYPES,
  attachmentRejectionReason,
  maxAttachmentBytes,
  isVideoAttachment,
  getAttachmentKindLabel,
  hasInlineAttachmentPreview,
  isAudioAttachment,
  isImageAttachment,
  isPdfAttachment,
  isTextAttachment,
} from './attachments';

const MIB = 1024 * 1024;

describe('attachment utils', () => {
  it('detects supported preview attachment kinds', () => {
    expect(isImageAttachment('image/jpeg')).toBe(true);
    expect(isAudioAttachment('audio/mpeg')).toBe(true);
    expect(isPdfAttachment('application/pdf')).toBe(true);
    expect(isTextAttachment('text/plain')).toBe(true);
    expect(isTextAttachment('text/html')).toBe(false);
    expect(hasInlineAttachmentPreview('text/plain')).toBe(true);
    expect(hasInlineAttachmentPreview('text/html')).toBe(false);
    expect(hasInlineAttachmentPreview('application/octet-stream')).toBe(false);
  });

  it('names each kind of attachment in the reader’s language', () => {
    const t = (key: string) => translations.fr[key as TranslationKey];
    expect(getAttachmentKindLabel('image/png', t)).toBe('Image');
    expect(getAttachmentKindLabel('audio/mpeg', t)).toBe('Audio');
    expect(getAttachmentKindLabel('video/mp4', t)).toBe('Vidéo');
    expect(getAttachmentKindLabel('application/pdf', t)).toBe('PDF');
    expect(getAttachmentKindLabel('text/plain', t)).toBe('Texte');
    expect(getAttachmentKindLabel('application/octet-stream', t)).toBe('Fichier');
  });

  it('gives videos their own 50 MB limit and an inline player', () => {
    expect(isVideoAttachment('video/quicktime')).toBe(true);
    expect(isVideoAttachment('audio/mp4')).toBe(false);
    expect(hasInlineAttachmentPreview('video/webm')).toBe(true);
    expect(maxAttachmentBytes('video/mp4')).toBe(50 * MIB);
    expect(maxAttachmentBytes('image/png')).toBe(5 * MIB);
    expect(ALLOWED_ATTACHMENT_TYPES).toEqual(expect.arrayContaining(['video/mp4', 'video/webm', 'video/quicktime']));
  });

  it('says why a file cannot be attached: its type, or its size for its kind', () => {
    expect(attachmentRejectionReason({ type: 'application/x-msdownload', size: 2 })).toBe('attachmentTypeNotAllowed');
    expect(attachmentRejectionReason({ type: 'image/png', size: 5 * MIB })).toBeNull();
    expect(attachmentRejectionReason({ type: 'image/png', size: 5 * MIB + 1 })).toBe('attachmentTooLarge');
    expect(attachmentRejectionReason({ type: 'video/mp4', size: 5 * MIB + 1 })).toBeNull();
    expect(attachmentRejectionReason({ type: 'video/mp4', size: 50 * MIB + 1 })).toBe('attachmentVideoTooLarge');
  });

  it('follows the limits in effect, and names them in its messages', () => {
    setAppLimits({ ...DEFAULT_APP_LIMITS, uploadFileMb: 2, uploadVideoMb: 10 });
    try {
      expect(maxAttachmentBytes('image/png')).toBe(2 * MIB);
      expect(attachmentRejectionReason({ type: 'image/png', size: 2 * MIB + 1 })).toBe('attachmentTooLarge');
      expect(attachmentRejectionReason({ type: 'video/mp4', size: 10 * MIB + 1 })).toBe('attachmentVideoTooLarge');
      expect(getTranslation('en', 'attachmentTooLarge')).toBe('File is too large. Maximum size is 2 MB.');
      expect(getTranslation('fr', 'attachmentVideoTooLarge')).toBe('La vidéo est trop volumineuse. Taille maximale : 10 Mo.');
    } finally {
      setAppLimits(DEFAULT_APP_LIMITS);
    }
  });
});
