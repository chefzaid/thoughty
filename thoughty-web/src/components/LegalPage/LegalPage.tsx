import { useEffect } from 'react';
import Footer from '../Footer/Footer';
import { LEGAL_SECTIONS, type LegalPageType } from './legalSections';
import '../IntroPage/IntroPage.css';

interface LegalPageProps {
  readonly page: LegalPageType;
  readonly theme?: 'light' | 'dark';
  readonly t: (key: string, params?: Record<string, string | number>) => string;
  readonly onBackHome: () => void;
}

function LegalPage({ page, theme, t, onBackHome }: Readonly<LegalPageProps>) {
  const isLight = theme === 'light';
  const titleKey = page === 'privacy' ? 'privacyTitle' : 'termsTitle';
  const subtitleKey = page === 'privacy' ? 'privacySubtitle' : 'termsSubtitle';

  // A link to a section (from the help centre) opens the page there, once the sections are drawn
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView();
  }, [page]);

  return (
    <div className={`intro-page ${isLight ? 'light' : 'dark'}`}>
      <main className="legal-page">
        <section className="legal-hero">
          <p className="intro-eyebrow">{t('legalUpdatedLabel')}</p>
          <h1>{t(titleKey)}</h1>
          <p>{t(subtitleKey)}</p>
          <button type="button" className="intro-btn secondary" onClick={onBackHome}>
            {t('back')}
          </button>
        </section>

        <section className="legal-sections" aria-label={t(titleKey)}>
          {LEGAL_SECTIONS[page].map((section) => (
            <article className="legal-section" key={section.title} id={section.id}>
              <h2>{t(section.title)}</h2>
              <p>{t(section.body)}</p>
              {section.items && (
                <ul>
                  {section.items.map((item) => <li key={item}>{t(item)}</li>)}
                </ul>
              )}
            </article>
          ))}
        </section>
      </main>
      <Footer t={t} theme={theme ?? 'dark'} />
    </div>
  );
}

export default LegalPage;
