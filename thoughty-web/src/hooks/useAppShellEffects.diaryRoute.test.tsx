import { act, fireEvent, render, screen } from '@testing-library/react';
import { useLayoutEffect, useState } from 'react';
import { MemoryRouter, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { parseDiarySearchParam } from '../types';
import { useAppShellEffects } from './useAppShellEffects';
import { useAppShellRouting } from './useAppShellRouting';

interface HarnessProps {
  /** Every diary the shell held when it committed, in order: what the tabs showed and what a Save would use. */
  readonly commits: (number | null)[];
  readonly isAuthenticated?: boolean;
}

/** The shell's diary wiring as the app has it: the selection in state, its address set through React Router. */
function Harness({ commits, isAuthenticated = true }: HarnessProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [currentDiaryId, setCurrentDiaryId] = useState<number | null>(null);
  const routeDiaryId = parseDiarySearchParam(searchParams);

  useAppShellEffects({
    allTags: [],
    config: {},
    configRead: true,
    currentDiaryId,
    isAuthenticated,
    routeDiaryId,
    serializedTagMetadata: '{}',
    setCurrentDiaryId,
    tagMetadata: {},
    updateConfig: vi.fn(),
  });
  const { handleDiaryChange } = useAppShellRouting({
    currentDiaryId,
    currentView: 'journal',
    diaryReturnView: 'journal',
    fetchConfig: vi.fn(),
    fetchDiaries: vi.fn(),
    fetchEntryDates: vi.fn(),
    fetchProfileStats: vi.fn(),
    importExportFormat: 'txt',
    importExportIncludeVisibility: false,
    importExportSection: 'export',
    language: 'en',
    logout: vi.fn(),
    navigate,
    searchParams,
    setCurrentDiaryId,
  });

  useLayoutEffect(() => {
    commits.push(currentDiaryId);
  });

  return (
    <>
      <output data-testid="address">{location.search}</output>
      <button type="button" onClick={() => { handleDiaryChange(3); }}>Walks</button>
      <button type="button" onClick={() => { void navigate('/journal?diary=5'); }}>Link to diary 5</button>
    </>
  );
}

function renderShell(commits: (number | null)[], isAuthenticated = true) {
  return render(
    <MemoryRouter initialEntries={['/journal?diary=2']}>
      <Harness commits={commits} isAuthenticated={isAuthenticated} />
    </MemoryRouter>,
  );
}

describe('useAppShellEffects › the diary in the address', () => {
  it('never puts back the diary the address named before a tab was picked, so a Save then lands in the picked one', () => {
    const commits: (number | null)[] = [];
    renderShell(commits);
    expect(commits.at(-1)).toBe(2);

    const before = commits.length;
    fireEvent.click(screen.getByRole('button', { name: 'Walks' }));

    // The tab is set at once and the address a transition later; between the two, nothing goes back to diary 2
    expect(commits.slice(before)).not.toContain(2);
    expect(commits.at(-1)).toBe(3);
    expect(screen.getByTestId('address')).toHaveTextContent('?diary=3');
  });

  it('follows a new address, such as a link or the browser going back', () => {
    const commits: (number | null)[] = [];
    renderShell(commits);

    fireEvent.click(screen.getByRole('button', { name: 'Link to diary 5' }));

    expect(commits.at(-1)).toBe(5);
  });

  it('follows the address again after signing back in', () => {
    const commits: (number | null)[] = [];
    const { rerender } = renderShell(commits, false);
    expect(commits.at(-1)).toBeNull();

    act(() => {
      rerender(
        <MemoryRouter initialEntries={['/journal?diary=2']}>
          <Harness commits={commits} isAuthenticated />
        </MemoryRouter>,
      );
    });

    expect(commits.at(-1)).toBe(2);
  });
});
