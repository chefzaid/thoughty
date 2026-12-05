import { describe, expect, it, vi, afterEach } from 'vitest';
import { useRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { useRouteChangeFocus } from './useRouteChangeFocus';
import NavMenu from '../components/NavMenu/NavMenu';

/** A page under the navigation, focused as the route changes, the way the signed-in layout does. */
function Layout({ view }: Readonly<{ view: 'journal' | 'tags' }>) {
  const mainRef = useRef<HTMLElement>(null);
  useRouteChangeFocus(view, mainRef);
  return (
    <>
      <NavMenu currentView={view} onViewChange={vi.fn()} t={(key) => key} />
      <main ref={mainRef} tabIndex={-1} data-testid="main">{view}</main>
    </>
  );
}

describe('useRouteChangeFocus', () => {
  afterEach(() => {
    globalThis.location.hash = '';
  });

  it('moves the focus to the new page and opens it at its top', () => {
    const scrollTo = vi.spyOn(globalThis, 'scrollTo').mockImplementation(() => undefined);
    const { rerender } = render(<Layout view="tags" />);
    expect(screen.getByTestId('main')).not.toHaveFocus();

    rerender(<Layout view="journal" />);
    expect(screen.getByTestId('main')).toHaveFocus();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'instant' });
    scrollTo.mockRestore();
  });

  it('leaves a link to a place in the page to scroll there itself', () => {
    const scrollTo = vi.spyOn(globalThis, 'scrollTo').mockImplementation(() => undefined);
    const { rerender } = render(<Layout view="tags" />);
    globalThis.location.hash = '#life-eras';
    rerender(<Layout view="journal" />);
    expect(scrollTo).not.toHaveBeenCalled();
    expect(screen.getByTestId('main')).toHaveFocus();
    scrollTo.mockRestore();
  });

  it('keeps a navigation group the writer opened before the page arrived open, with its focus', () => {
    vi.spyOn(globalThis, 'scrollTo').mockImplementation(() => undefined);
    const { rerender } = render(<Layout view="tags" />);
    // The router renders the journal in a transition: on a busy device the writer opens a group first
    const group = screen.getByRole('button', { name: 'navGroupInsights' });
    group.focus();
    fireEvent.click(group);
    expect(group).toHaveAttribute('aria-expanded', 'true');

    rerender(<Layout view="journal" />);
    expect(group).toHaveFocus();
    expect(group).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: 'stats' })).toBeVisible();

    // Once closed, the next page takes the focus as usual
    fireEvent.click(group);
    rerender(<Layout view="tags" />);
    expect(screen.getByTestId('main')).toHaveFocus();
  });
});
