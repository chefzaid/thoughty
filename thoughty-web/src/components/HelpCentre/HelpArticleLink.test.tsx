import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DisplayLanguageContext } from '../../contexts/displayLanguage';
import HelpArticleLink from './HelpArticleLink';

describe('HelpArticleLink', () => {
    it('links to the article in English under /help', () => {
        render(<HelpArticleLink category="diaries-and-tags" article="shared-diaries">How shared diaries work</HelpArticleLink>);
        expect(screen.getByRole('link', { name: 'How shared diaries work' })).toHaveAttribute('href', '/help/diaries-and-tags/shared-diaries');
    });

    it('links to the French article under /fr/help when the pages are read in French', () => {
        render(
            <DisplayLanguageContext.Provider value="fr">
                <HelpArticleLink category="import-and-export" article="import-files" className="extra">Ce que ramène chaque import</HelpArticleLink>
            </DisplayLanguageContext.Provider>,
        );
        const link = screen.getByRole('link', { name: 'Ce que ramène chaque import' });
        expect(link).toHaveAttribute('href', '/fr/help/import-and-export/import-files');
        expect(link).toHaveClass('help-article-link', 'extra');
    });
});
