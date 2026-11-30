import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { components } from '../../generated/openapi';
import { getTranslation, type Language } from '../../utils/translations';
import OnThisDaySection from './OnThisDaySection';

vi.mock('../EntryContentRenderer/EntryContentRenderer', () => ({
    default: ({ content }: { content: string }) => <div>{content}</div>,
}));

type Entry = components['schemas']['EntryResponseDto'];

// What the section reads of an entry: its id, day and text
const written = (id: number, date: string) => ({ id, date, content: `Entry ${id}`, format: 'plain' }) as unknown as Entry;

describe('OnThisDaySection', () => {
    it.each([
        ['en', ['1 year ago', '2 years ago', '10 years ago']],
        ['fr', ['Il y a 1 an', 'Il y a 2 ans', 'Il y a 10 ans']],
    ] as const)('heads each year with a plural in %s, nearest year first', (language: Language, headings) => {
        render(
            <OnThisDaySection
                onThisDay={{ 10: [written(3, '2016-05-14')], 2: [written(2, '2024-05-14')], 1: [written(1, '2025-05-14')] }}
                language={language}
                t={(key, params) => getTranslation(language, key, params)}
                formatDate={(date) => date}
                onSelectEntry={vi.fn()}
            />,
        );

        expect(Array.from(document.querySelectorAll('.year-badge'), (badge) => badge.textContent)).toEqual(headings);
        expect(screen.queryByText(/\(s\)/)).not.toBeInTheDocument();
    });
});
