import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { defaultProps } from './EntryContentRenderer.test-helpers';

/**
 * The Markdown renderer is a chunk of its own: these tests hold it back (a mocked module that resolves when told) to
 * show what an entry renders before and after it arrives.
 */
async function loadWithHeldRenderer() {
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
        release = resolve;
    });
    const importStarted = vi.fn();
    vi.resetModules();
    vi.doMock('./MarkdownRenderer', async () => {
        importStarted();
        await held;
        return { default: ({ content }: { content: string }) => <div className="markdown-content" data-testid="rendered">{content}</div> };
    });
    const { default: EntryContentRenderer } = await import('./EntryContentRenderer');
    return { EntryContentRenderer, importStarted, release: async () => act(async () => release()) };
}

describe('EntryContentRenderer while the Markdown renderer loads', () => {
    afterEach(() => {
        vi.doUnmock('./MarkdownRenderer');
        vi.resetModules();
    });

    it('fetches the renderer as soon as it loads, before any Markdown entry renders', async () => {
        const { importStarted, release } = await loadWithHeldRenderer();

        // Nothing rendered: importing the component is enough
        await vi.waitFor(() => expect(importStarted).toHaveBeenCalledTimes(1));
        await release();
    });

    it('shows the text marked busy until the renderer arrives, then the rendered Markdown', async () => {
        const { EntryContentRenderer, release } = await loadWithHeldRenderer();
        const { container } = render(<EntryContentRenderer {...defaultProps} content="- [ ] Water the plants" format="markdown" />);

        const fallback = container.querySelector('.markdown-content');
        expect(fallback).toHaveAttribute('aria-busy', 'true');
        expect(fallback).toHaveTextContent('- [ ] Water the plants');

        await release();

        expect(await screen.findByTestId('rendered')).toHaveTextContent('- [ ] Water the plants');
        expect(container.querySelector('[aria-busy]')).not.toBeInTheDocument();
    });

    it('renders an entry shown after the renderer arrived as Markdown at once, with no plain text first', async () => {
        const { EntryContentRenderer, release } = await loadWithHeldRenderer();
        await release();

        // No waiting: the first render already holds the rendered Markdown
        const { container } = render(<EntryContentRenderer {...defaultProps} content="A [[2026-05-13]] walk" format="markdown" />);

        expect(container.querySelector('[aria-busy]')).not.toBeInTheDocument();
        expect(screen.getAllByTestId('rendered').map((part) => part.textContent)).toEqual(['A ', ' walk']);
        expect(screen.getByRole('button', { name: '[[2026-05-13]]' })).toBeInTheDocument();
    });
});
