import { isAnnouncementShowing, readAnnouncement, readMaintenance } from './app-setting-values';

const stored = {
  id: 'a1',
  en: 'Read-only on Sunday',
  fr: '',
  es: '',
  severity: 'warning',
  endsAt: '2026-12-06T10:00:00Z',
  publishedAt: '2026-12-01T09:00:00Z',
};

describe('app setting values', () => {
  it('reads a stored announcement, with its end and severity', () => {
    expect(readAnnouncement(JSON.stringify(stored))).toEqual({
      ...stored,
      endsAt: '2026-12-06T10:00:00.000Z',
      publishedAt: '2026-12-01T09:00:00.000Z',
    });
    expect(readAnnouncement(JSON.stringify({ ...stored, severity: 'loud', endsAt: 'soon' }))).toEqual(
      expect.objectContaining({ severity: 'info', endsAt: null }),
    );
  });

  it('reads a Spanish-only announcement, and none for one published before Spanish had a text', () => {
    expect(readAnnouncement(JSON.stringify({ ...stored, en: '', es: 'Solo lectura el domingo' }))).toEqual(
      expect.objectContaining({ en: '', fr: '', es: 'Solo lectura el domingo' }),
    );
    const { es: _left, ...older } = stored;
    expect(readAnnouncement(JSON.stringify(older))).toEqual(expect.objectContaining({ en: 'Read-only on Sunday', es: '' }));
  });

  it('reads no announcement from nothing, broken JSON, or one without text or id', () => {
    expect(readAnnouncement(undefined)).toBeNull();
    expect(readAnnouncement('{')).toBeNull();
    expect(readAnnouncement('[1]')).toBeNull();
    expect(readAnnouncement(JSON.stringify({ ...stored, en: ' ', fr: '', es: '' }))).toBeNull();
    expect(readAnnouncement(JSON.stringify({ ...stored, id: '' }))).toBeNull();
    expect(readAnnouncement(JSON.stringify({ ...stored, publishedAt: 1 }))).toBeNull();
  });

  it('shows an announcement until its end', () => {
    const announcement = readAnnouncement(JSON.stringify(stored))!;
    expect(isAnnouncementShowing(announcement, Date.parse('2026-12-06T09:59:59Z'))).toBe(true);
    expect(isAnnouncementShowing(announcement, Date.parse('2026-12-06T10:00:00Z'))).toBe(false);
    expect(isAnnouncementShowing({ ...announcement, endsAt: null }, Date.parse('2099-01-01T00:00:00Z'))).toBe(true);
  });

  it('keeps maintenance on while its row is there, whatever it holds', () => {
    expect(readMaintenance(undefined)).toBeNull();
    expect(readMaintenance(JSON.stringify({ message: ' Back at ten ', since: '2026-12-01T09:00:00Z' }))).toEqual({
      message: 'Back at ten',
      since: '2026-12-01T09:00:00.000Z',
    });
    expect(readMaintenance('not json')).toEqual({ message: null, since: '1970-01-01T00:00:00.000Z' });
  });
});
