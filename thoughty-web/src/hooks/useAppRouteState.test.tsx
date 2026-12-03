import type { ReactNode } from 'react';
import { renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { useAppRouteState } from './useAppRouteState';

function createWrapper(initialEntry: string) {
  return function Wrapper({ children }: Readonly<{ children: ReactNode }>) {
    return <MemoryRouter initialEntries={[initialEntry]}>{children}</MemoryRouter>;
  };
}

describe('useAppRouteState', () => {
  it('parses journal route params and permalink state', () => {
    const { result } = renderHook(() => useAppRouteState(), {
      wrapper: createWrapper('/journal?diary=7&entry=42'),
    });

    expect(result.current.currentView).toBe('journal');
    expect(result.current.publicView).toBeNull();
    expect(result.current.routeDiaryId).toBe(7);
    expect(result.current.routeEntryId).toBe(42);
    expect(result.current.diaryReturnView).toBe('journal');
    expect(result.current.importExportSection).toBe('export');
    expect(result.current.importExportFormat).toBe('txt');
    expect(result.current.importExportIncludeVisibility).toBe(false);
  });

  it('reads the person the journal shows, ignoring an invalid one and other views', () => {
    const person = (entry: string) => renderHook(() => useAppRouteState(), { wrapper: createWrapper(entry) }).result.current.routePersonId;

    expect(person('/journal?diary=all&person=12')).toBe(12);
    expect(person('/journal?diary=all')).toBeNull();
    expect(person('/journal?person=0')).toBeNull();
    expect(person('/journal?person=abc')).toBeNull();
    expect(person('/stats?person=12')).toBeUndefined();
  });

  it('detects public routes without private route state', () => {
    const { result } = renderHook(() => useAppRouteState(), {
      wrapper: createWrapper('/login'),
    });

    expect(result.current.currentView).toBeNull();
    expect(result.current.publicView).toBe('login');
    expect(result.current.routeDiaryId).toBeUndefined();
    expect(result.current.routeEntryId).toBeUndefined();
  });

  it('parses import and diary management query state', () => {
    const { result } = renderHook(() => useAppRouteState(), {
      wrapper: createWrapper('/import-export?diary=all&section=import&format=json&includeVisibility=true&from=stats'),
    });

    expect(result.current.currentView).toBe('importExport');
    expect(result.current.routeDiaryId).toBeNull();
    expect(result.current.diaryReturnView).toBe('stats');
    expect(result.current.importExportSection).toBe('import');
    expect(result.current.importExportFormat).toBe('json');
    expect(result.current.importExportIncludeVisibility).toBe(true);
  });

  it('reads the language the reader asked a localized public page in, and only there', () => {
    const chosen = (entry: string) => renderHook(() => useAppRouteState(), { wrapper: createWrapper(entry) }).result.current.chosenPageLanguage;

    expect(chosen('/help/writing?lang=en')).toBe('en');
    expect(chosen('/about?lang=es')).toBe('es');
    expect(chosen('/help/writing')).toBeNull();
    expect(chosen('/help?lang=klingon')).toBeNull();
    expect(chosen('/journal?lang=en')).toBeNull();
  });

  it('reads a click on a language switch from the history state', () => {
    const { result } = renderHook(() => useAppRouteState(), {
      wrapper: ({ children }: Readonly<{ children: ReactNode }>) => (
        <MemoryRouter initialEntries={[{ pathname: '/help', state: { pageLanguage: 'en' } }]}>{children}</MemoryRouter>
      ),
    });
    expect(result.current.chosenPageLanguage).toBe('en');
  });
});
