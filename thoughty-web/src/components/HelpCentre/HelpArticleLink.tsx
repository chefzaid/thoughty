import { useDisplayLanguage } from '../../contexts/displayLanguage';
import { helpSubpath } from '../../help/paths';
import type { HelpCategoryId } from '../../help/types';
import { getPublicPathForView } from '../../types';
import './HelpArticleLink.css';

interface HelpArticleLinkProps {
    readonly category: HelpCategoryId;
    readonly article: string;
    /** The link's words, which say what the article explains ("How shared diaries work"). */
    readonly children: string;
    readonly className?: string;
}

/**
 * A link from a feature to the help centre's article about it, in the language the pages are read in
 * (`/fr/help/...` in French, `/es/help/...` in Spanish), for the features whose rules take more than a line to tell.
 */
export default function HelpArticleLink({ category, article, children, className }: Readonly<HelpArticleLinkProps>) {
    const language = useDisplayLanguage();
    return (
        <a className={`help-article-link ${className ?? ''}`.trim()} href={`${getPublicPathForView('help', language)}${helpSubpath(category, article)}`}>
            <span className="codicon codicon-question" aria-hidden="true" /> {children}
        </a>
    );
}
