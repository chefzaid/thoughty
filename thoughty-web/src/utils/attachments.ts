import { currentAppLimits } from './appLimits';

export const ALLOWED_ATTACHMENT_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/svg+xml',
  'application/pdf',
  'text/plain',
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/x-m4a',
  'audio/aac',
  'audio/ogg',
  'audio/wav',
  'audio/wave',
  'audio/x-wav',
  'audio/webm',
  'video/mp4',
  'video/webm',
  'video/quicktime',
] as const;

const MIB = 1024 * 1024;

/**
 * The largest new file of this type the API takes: the limits in effect (`uploadVideoMb` for a video, `uploadFileMb`
 * otherwise; 50 MB and 5 MB unless an admin changed them in Admin › App settings).
 */
export function maxAttachmentBytes(mimetype: string): number {
  const limits = currentAppLimits();
  return (isVideoAttachment(mimetype) ? limits.uploadVideoMb : limits.uploadFileMb) * MIB;
}

/** Why a file cannot be attached, as a translation key, or null when it can. */
export function attachmentRejectionReason(file: Pick<File, 'type' | 'size'>): string | null {
  if (!ALLOWED_ATTACHMENT_TYPES.includes(file.type as (typeof ALLOWED_ATTACHMENT_TYPES)[number])) {
    return 'attachmentTypeNotAllowed';
  }
  if (file.size <= maxAttachmentBytes(file.type)) {
    return null;
  }
  return isVideoAttachment(file.type) ? 'attachmentVideoTooLarge' : 'attachmentTooLarge';
}

export const EMPTY_CAPTIONS_TRACK_URL = 'data:text/vtt;charset=utf-8,WEBVTT%0A%0A';

export function getAttachmentUrl(storedFilename: string): string {
  return `/api/attachments/file/${storedFilename}`;
}

export function isImageAttachment(mimetype: string): boolean {
  return mimetype.startsWith('image/');
}

export function isAudioAttachment(mimetype: string): boolean {
  return mimetype.startsWith('audio/');
}

export function isVideoAttachment(mimetype: string): boolean {
  return mimetype.startsWith('video/');
}

export function isPdfAttachment(mimetype: string): boolean {
  return mimetype === 'application/pdf';
}

export function isTextAttachment(mimetype: string): boolean {
  return mimetype.startsWith('text/');
}

export function hasInlineAttachmentPreview(mimetype: string): boolean {
  return (
    isImageAttachment(mimetype)
    || isAudioAttachment(mimetype)
    || isVideoAttachment(mimetype)
    || isPdfAttachment(mimetype)
    || isTextAttachment(mimetype)
  );
}

/** What kind of file an attachment is, in the reader's language. */
export function getAttachmentKindLabel(mimetype: string, t: (key: string) => string): string {
  if (isImageAttachment(mimetype)) {
    return t('attachmentKindImage');
  }
  if (isAudioAttachment(mimetype)) {
    return t('attachmentKindAudio');
  }
  if (isVideoAttachment(mimetype)) {
    return t('attachmentKindVideo');
  }
  if (isPdfAttachment(mimetype)) {
    return t('attachmentKindPdf');
  }
  if (isTextAttachment(mimetype)) {
    return t('attachmentKindText');
  }
  return t('attachmentKindFile');
}
