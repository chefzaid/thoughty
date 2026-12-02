import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PRIVACY_SECTION_IDS } from '../../utils/privacySections';
import { getTranslation, type Language } from '../../utils/translations';
import LegalPage from './LegalPage';
import { LEGAL_SECTIONS } from './legalSections';

vi.mock('../Footer/Footer', () => ({ default: () => <footer /> }));

const renderPage = (page: 'privacy' | 'terms', language: Language = 'en') =>
  render(<LegalPage page={page} theme="light" t={(key, params) => getTranslation(language, key, params)} onBackHome={vi.fn()} />);

describe('LegalPage', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('gives every Privacy Policy section its anchor, in the order the help centre knows', () => {
    expect(LEGAL_SECTIONS.privacy.map((section) => section.id)).toEqual([...PRIVACY_SECTION_IDS]);
  });

  it('says where data is hosted, who receives what, how long it is kept and about requests from authorities', () => {
    renderPage('privacy');

    const hosting = document.getElementById('privacy-hosting') as HTMLElement;
    expect(within(hosting).getByRole('heading', { name: 'Where your data is hosted' })).toBeInTheDocument();
    expect(hosting).toHaveTextContent('swirl-cloud');
    const processors = within(document.getElementById('privacy-processors') as HTMLElement).getAllByRole('listitem');
    expect(processors.map((item) => item.textContent)).toEqual(
      expect.arrayContaining([
        expect.stringContaining('Cloudflare'),
        expect.stringContaining('OpenRouter'),
        expect.stringContaining('Google Drive, OneDrive or Dropbox'),
        expect.stringContaining('push service'),
        expect.stringContaining('no payments and prints no books yet'),
      ]),
    );
    const retention = within(document.getElementById('privacy-retention') as HTMLElement).getAllByRole('listitem');
    expect(retention.map((item) => item.textContent)).toEqual(
      expect.arrayContaining([expect.stringContaining('30 days in the recycle bin'), expect.stringContaining('erased within 30 days')]),
    );
    expect(document.getElementById('privacy-authorities')).toHaveTextContent('has not published a report');
    expect(document.getElementById('privacy-device')).toHaveTextContent('one cookie');
  });

  it('reads in French', () => {
    renderPage('privacy', 'fr');
    expect(screen.getByRole('heading', { name: 'Qui reçoit vos données' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Combien de temps nous les gardons' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Demandes des autorités' })).toBeInTheDocument();
  });

  it('opens at the section its link names', () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    window.history.replaceState(null, '', '/privacy#privacy-retention');
    renderPage('privacy');
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.instances[0]).toBe(document.getElementById('privacy-retention'));
  });

  it('keeps the Terms as they are, without anchors or lists', () => {
    renderPage('terms');
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(4);
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });
});
