import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import FilterControls from './FilterControls';

const formatDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Mock TagPicker component
vi.mock('../TagPicker/TagPicker', () => ({
  default: ({ onChange, placeholder }: { onChange: (tags: string[]) => void; placeholder: string }) => (
    <div data-testid="tag-picker">
      <input placeholder={placeholder} onChange={(e) => onChange([e.target.value])} />
    </div>
  )
}));

describe('FilterControls', () => {
  const mockT = (key: string) => key;
  const mockSetSearch = vi.fn();
  const mockSetFilterTags = vi.fn();
  const mockSetFilterDateObj = vi.fn();
  const mockSetFilterVisibility = vi.fn();
  const mockOnOpenHighlights = vi.fn();

  const defaultProps = {
    search: '',
    setSearch: mockSetSearch,
    searchMode: 'keyword' as const,
    setSearchMode: vi.fn(),
    searchSort: 'relevance' as const,
    setSearchSort: vi.fn(),
    semanticSearchStatus: 'idle' as const,
    semanticSearchResult: null,
    onSemanticSearch: vi.fn().mockResolvedValue(undefined),
    filterTags: [],
    setFilterTags: mockSetFilterTags,
    filterDateObj: null,
    setFilterDateObj: mockSetFilterDateObj,
    filterVisibility: 'all' as const,
    setFilterVisibility: mockSetFilterVisibility,
    filterFavorites: false,
    setFilterFavorites: vi.fn(),
    filterArchiveStatus: 'active' as const,
    setFilterArchiveStatus: vi.fn(),
    filterMood: '' as const,
    setFilterMood: vi.fn(),
    filterEraId: null,
    setFilterEraId: vi.fn(),
    filterPersonId: null,
    setFilterPersonId: vi.fn(),
    allTags: ['tag1', 'tag2', 'tag3'],
    theme: 'dark' as const,
    t: mockT,
    onOpenHighlights: mockOnOpenHighlights
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders search input', () => {
    render(<FilterControls {...defaultProps} />);
    expect(screen.getByPlaceholderText('searchPlaceholder')).toBeInTheDocument();
  });

  it('renders extra actions next to highlights', () => {
    render(<FilterControls {...defaultProps} actions={<button type="button">findDuplicates</button>} />);
    const highlights = screen.getByRole('button', { name: 'highlights' });
    const duplicates = screen.getByRole('button', { name: 'findDuplicates' });
    expect(highlights.parentElement).toBe(duplicates.parentElement);
  });

  it('renders tag picker', () => {
    render(<FilterControls {...defaultProps} />);
    expect(screen.getByTestId('tag-picker')).toBeInTheDocument();
  });

  it('renders date picker', () => {
    render(<FilterControls {...defaultProps} />);
    expect(screen.getByTestId('date-picker')).toBeInTheDocument();
  });

  it('updates search on input change', () => {
    render(<FilterControls {...defaultProps} />);
    const searchInput = screen.getByPlaceholderText('searchPlaceholder');
    fireEvent.change(searchInput, { target: { value: 'test search' } });
    expect(mockSetSearch).toHaveBeenCalledWith('test search');
  });

  it('updates the filter date when a full date is typed', () => {
    render(<FilterControls {...defaultProps} />);

    fireEvent.change(screen.getByTestId('date-picker'), { target: { value: '2024-04-18' } });

    const updatedDate = mockSetFilterDateObj.mock.calls[0]?.[0];
    expect(updatedDate).toBeInstanceOf(Date);
    expect(formatDate(updatedDate)).toBe('2024-04-18');
  });

  it('cycles visibility filter when button is clicked', () => {
    render(<FilterControls {...defaultProps} filterVisibility="all" />);
    const visibilityButton = screen.getByTitle('visibilityFilter');
    fireEvent.click(visibilityButton);
    expect(mockSetFilterVisibility).toHaveBeenCalledWith('public');
  });

  it('cycles from public to private', () => {
    render(<FilterControls {...defaultProps} filterVisibility="public" />);
    const visibilityButton = screen.getByTitle('visibilityFilter');
    fireEvent.click(visibilityButton);
    expect(mockSetFilterVisibility).toHaveBeenCalledWith('private');
  });

  it('cycles from private to selected people, and from selected people to all', () => {
    const { unmount } = render(<FilterControls {...defaultProps} filterVisibility="private" />);
    fireEvent.click(screen.getByTitle('visibilityFilter'));
    expect(mockSetFilterVisibility).toHaveBeenCalledWith('selected');
    unmount();

    render(<FilterControls {...defaultProps} filterVisibility="selected" />);
    const visibilityButton = screen.getByTitle('visibilityFilter');
    expect(visibilityButton).toHaveTextContent('selected');
    expect(visibilityButton.className).toContain('border-sky-500/50');
    fireEvent.click(visibilityButton);
    expect(mockSetFilterVisibility).toHaveBeenCalledWith('all');
  });

  it('resets all filters when reset button is clicked', () => {
    render(<FilterControls {...defaultProps} search="test" filterTags={['tag1']} filterVisibility="public" />);
    const resetButton = screen.getByTitle('resetFilters');
    fireEvent.click(resetButton);
    expect(mockSetSearch).toHaveBeenCalledWith('');
    expect(defaultProps.setSearchMode).toHaveBeenCalledWith('keyword');
    expect(mockSetFilterTags).toHaveBeenCalledWith([]);
    expect(mockSetFilterDateObj).toHaveBeenCalledWith(null);
    expect(mockSetFilterVisibility).toHaveBeenCalledWith('all');
    expect(defaultProps.setFilterArchiveStatus).toHaveBeenCalledWith('active');
    expect(defaultProps.setFilterMood).toHaveBeenCalledWith('');
    expect(defaultProps.setFilterEraId).toHaveBeenCalledWith(null);
    expect(defaultProps.setFilterPersonId).toHaveBeenCalledWith(null);
  });

  const eras = [
    { id: 3, name: 'University', emoji: '🎓', startDate: '2010-09-01', endDate: '2014-06-30', color: null, note: null, areaId: null, state: null, rating: null, createdAt: '', updatedAt: '' },
    { id: 4, name: 'Paris', emoji: null, startDate: '2015-01-01', endDate: null, color: null, note: null, areaId: null, state: null, rating: null, createdAt: '', updatedAt: '' },
  ];

  it('offers no era filter before the writer has eras', () => {
    render(<FilterControls {...defaultProps} />);

    expect(screen.queryByRole('combobox', { name: 'eraFilterLabel' })).not.toBeInTheDocument();
  });

  it('filters by a life era and opens the eras', () => {
    const setFilterEraId = vi.fn();
    const onManageEras = vi.fn();
    const { rerender } = render(<FilterControls {...defaultProps} eras={eras} setFilterEraId={setFilterEraId} onManageEras={onManageEras} />);

    const select = screen.getByRole('combobox', { name: 'eraFilterLabel' });
    expect(Array.from((select as HTMLSelectElement).options).map((option) => option.text)).toEqual(['eraFilterAll', '🎓 University', 'Paris']);
    fireEvent.change(select, { target: { value: '4' } });
    expect(setFilterEraId).toHaveBeenCalledWith(4);

    rerender(<FilterControls {...defaultProps} eras={eras} filterEraId={3} setFilterEraId={setFilterEraId} theme="light" />);
    expect(screen.getByRole('combobox', { name: 'eraFilterLabel' })).toHaveValue('3');
    fireEvent.change(screen.getByRole('combobox', { name: 'eraFilterLabel' }), { target: { value: '' } });
    expect(setFilterEraId).toHaveBeenLastCalledWith(null);
    expect(screen.queryByRole('button', { name: 'eraFilterManage' })).not.toBeInTheDocument();

    rerender(<FilterControls {...defaultProps} eras={eras} onManageEras={onManageEras} />);
    fireEvent.click(screen.getByRole('button', { name: 'eraFilterManage' }));
    expect(onManageEras).toHaveBeenCalled();
  });

  it('keeps showing an era kept in the filter while the eras are not known', () => {
    render(<FilterControls {...defaultProps} filterEraId={9} />);

    expect(screen.getByRole('combobox', { name: 'eraFilterLabel' })).toHaveValue('9');
  });

  const people = [
    { id: 12, name: 'Marie', handles: ['marie'], entryCount: 3, lastMentionedOn: null, dates: [], reachOutDays: null, lastContactOn: null, notes: null, groups: [], createdAt: '', updatedAt: '' },
    { id: 14, name: 'Paul', handles: ['paul'], entryCount: 1, lastMentionedOn: null, dates: [], reachOutDays: null, lastContactOn: null, notes: null, groups: [], createdAt: '', updatedAt: '' },
  ];

  it('filters by a person once the writer mentions someone, and opens the People page', () => {
    const setFilterPersonId = vi.fn();
    const onManagePeople = vi.fn();
    const { rerender } = render(<FilterControls {...defaultProps} />);
    expect(screen.queryByRole('combobox', { name: 'personFilterLabel' })).not.toBeInTheDocument();

    rerender(<FilterControls {...defaultProps} people={people} setFilterPersonId={setFilterPersonId} onManagePeople={onManagePeople} />);
    const select = screen.getByRole('combobox', { name: 'personFilterLabel' });
    expect(Array.from((select as HTMLSelectElement).options).map((option) => option.text)).toEqual(['personFilterAll', 'Marie', 'Paul']);
    fireEvent.change(select, { target: { value: '14' } });
    expect(setFilterPersonId).toHaveBeenCalledWith(14);
    fireEvent.click(screen.getByRole('button', { name: 'personFilterManage' }));
    expect(onManagePeople).toHaveBeenCalled();

    rerender(<FilterControls {...defaultProps} people={people} filterPersonId={12} setFilterPersonId={setFilterPersonId} theme="light" />);
    fireEvent.change(screen.getByRole('combobox', { name: 'personFilterLabel' }), { target: { value: '' } });
    expect(setFilterPersonId).toHaveBeenLastCalledWith(null);
    expect(screen.queryByRole('button', { name: 'personFilterManage' })).not.toBeInTheDocument();

    // A person kept in the filter while the people load still shows as chosen
    rerender(<FilterControls {...defaultProps} filterPersonId={9} />);
    expect(screen.getByRole('combobox', { name: 'personFilterLabel' })).toHaveValue('9');
  });

  it('filters by mood level, by any mood or none', () => {
    const setFilterMood = vi.fn();
    render(<FilterControls {...defaultProps} setFilterMood={setFilterMood} />);

    const select = screen.getByRole('combobox', { name: 'moodFilterLabel' });
    expect(select).toHaveValue('');
    expect(Array.from((select as HTMLSelectElement).options).map((option) => option.value)).toEqual(['', 'any', 'none', '4,5', '1,2', '5', '4', '3', '2', '1']);
    expect(screen.getByRole('option', { name: 'moodLevel5' })).toBeInTheDocument();

    fireEvent.change(select, { target: { value: '4,5' } });
    expect(setFilterMood).toHaveBeenCalledWith('4,5');

    fireEvent.change(select, { target: { value: 'none' } });
    expect(setFilterMood).toHaveBeenLastCalledWith('none');
  });

  it('cycles archive filter from active to archived', () => {
    const setFilterArchiveStatus = vi.fn();
    render(<FilterControls {...defaultProps} setFilterArchiveStatus={setFilterArchiveStatus} />);

    fireEvent.click(screen.getByTitle('filterArchived'));

    expect(setFilterArchiveStatus).toHaveBeenCalledWith('archived');
  });

  it('cycles archive filter from archived to all', () => {
    const setFilterArchiveStatus = vi.fn();
    render(<FilterControls {...defaultProps} filterArchiveStatus="archived" setFilterArchiveStatus={setFilterArchiveStatus} />);

    fireEvent.click(screen.getByTitle('filterArchived'));

    expect(setFilterArchiveStatus).toHaveBeenCalledWith('all');
  });

  it('cycles archive filter from all to active', () => {
    const setFilterArchiveStatus = vi.fn();
    render(<FilterControls {...defaultProps} filterArchiveStatus="all" setFilterArchiveStatus={setFilterArchiveStatus} />);

    fireEvent.click(screen.getByTitle('filterArchived'));

    expect(setFilterArchiveStatus).toHaveBeenCalledWith('active');
  });

  it('opens highlights modal when highlights button is clicked', () => {
    render(<FilterControls {...defaultProps} />);
    const highlightsButton = screen.getByTitle('seeHighlights');
    fireEvent.click(highlightsButton);
    expect(mockOnOpenHighlights).toHaveBeenCalled();
  });

  it('renders with light theme', () => {
    render(<FilterControls {...defaultProps} theme="light" />);
    const searchInput = screen.getByPlaceholderText('searchPlaceholder');
    expect(searchInput).toHaveClass('bg-gray-50');
  });

  it('renders with dark theme', () => {
    render(<FilterControls {...defaultProps} theme="dark" />);
    const searchInput = screen.getByPlaceholderText('searchPlaceholder');
    expect(searchInput).toHaveClass('bg-gray-900');
  });

  it('shows correct visibility icon and text for all', () => {
    render(<FilterControls {...defaultProps} filterVisibility="all" />);
    expect(screen.getByTitle('visibilityFilter')).toHaveTextContent('allEntries');
  });

  it('shows correct visibility icon and text for public', () => {
    render(<FilterControls {...defaultProps} filterVisibility="public" />);
    expect(screen.getByText('public')).toBeInTheDocument();
  });

  it('shows correct visibility icon and text for private', () => {
    render(<FilterControls {...defaultProps} filterVisibility="private" />);
    expect(screen.getByText('private')).toBeInTheDocument();
  });

  it('applies correct styling for public visibility button', () => {
    const { unmount } = render(<FilterControls {...defaultProps} filterVisibility="public" />);
    expect(screen.getByTitle('visibilityFilter')).toHaveClass('text-green-400');
    unmount();

    render(<FilterControls {...defaultProps} filterVisibility="public" theme="light" />);
    expect(screen.getByTitle('visibilityFilter')).toHaveClass('text-green-800');
  });

  it('applies correct styling for private visibility button', () => {
    render(<FilterControls {...defaultProps} filterVisibility="private" />);
    const visibilityButton = screen.getByTitle('visibilityFilter');
    expect(visibilityButton).toHaveClass('text-gray-400');
  });

  it('keeps the reset button readable in both themes', () => {
    const { unmount } = render(<FilterControls {...defaultProps} />);
    expect(screen.getByRole('button', { name: /resetFilters/ })).toHaveClass('text-red-300');
    unmount();

    render(<FilterControls {...defaultProps} theme="light" />);
    expect(screen.getByRole('button', { name: /resetFilters/ })).toHaveClass('text-red-700');
  });

  it('runs meaning search from Enter and reports bounded results', () => {
    const onSemanticSearch = vi.fn().mockResolvedValue(undefined);
    render(
      <FilterControls
        {...defaultProps}
        search="a difficult career choice"
        searchMode="semantic"
        semanticSearchStatus="complete"
        semanticSearchResult={{
          analyzedEntries: 100,
          totalEntries: 140,
          truncated: true,
          matches: [{ entryId: 4, score: 0.9 }],
        }}
        onSemanticSearch={onSemanticSearch}
      />,
    );

    fireEvent.keyDown(screen.getByPlaceholderText('semanticSearchPlaceholder'), { key: 'Enter' });

    expect(onSemanticSearch).toHaveBeenCalled();
    expect(screen.getByText(/semanticSearchCount/)).toHaveTextContent('semanticSearchLimited');
    expect(screen.queryByPlaceholderText('searchPlaceholder')).not.toBeInTheDocument();
  });

  it('switches search modes and exposes semantic errors', () => {
    const setSearchMode = vi.fn();
    render(
      <FilterControls
        {...defaultProps}
        searchMode="semantic"
        setSearchMode={setSearchMode}
        semanticSearchStatus="error"
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'keywordSearchMode' }));

    expect(setSearchMode).toHaveBeenCalledWith('keyword');
    expect(screen.getByRole('alert')).toHaveTextContent('semanticSearchError');
  });

  it('offers no meaning search while the diary shown has AI off, and goes back to word search', () => {
    const setSearchMode = vi.fn();
    render(<FilterControls {...defaultProps} searchMode="semantic" setSearchMode={setSearchMode} aiAllowed={false} />);

    expect(screen.queryByRole('group', { name: 'searchMode' })).not.toBeInTheDocument();
    expect(setSearchMode).toHaveBeenCalledWith('keyword');
  });

  it('says a meaning search of all diaries left those with AI off out', () => {
    render(
      <FilterControls
        {...defaultProps}
        searchMode="semantic"
        semanticSearchStatus="complete"
        semanticSearchResult={{ analyzedEntries: 3, totalEntries: 3, truncated: false, matches: [] }}
        aiOffLeftOut
      />,
    );

    expect(screen.getByText(/semanticSearchCount/)).toHaveTextContent('semanticSearchCount diaryAiOffLeftOut');
  });

  it('explains the search operators to assistive technology and, while searching, on screen', () => {
    const { rerender } = render(<FilterControls {...defaultProps} />);
    const input = screen.getByRole('textbox', { name: 'searchEntriesLabel' });
    const help = screen.getByText('searchHelp');

    expect(input).toHaveAttribute('aria-describedby', help.id);
    expect(help).toHaveClass('sr-only');

    fireEvent.focus(input);
    expect(screen.getByText('searchHelp')).not.toHaveClass('sr-only');
    fireEvent.blur(input);
    expect(screen.getByText('searchHelp')).toHaveClass('sr-only');

    rerender(<FilterControls {...defaultProps} search='"morning run" -rain' />);
    expect(screen.getByText('searchHelp')).not.toHaveClass('sr-only');
  });

  it('offers best match or date order only for a keyword search', () => {
    const setSearchSort = vi.fn();
    const { rerender } = render(<FilterControls {...defaultProps} setSearchSort={setSearchSort} />);
    expect(screen.queryByRole('group', { name: 'searchSort' })).not.toBeInTheDocument();

    rerender(<FilterControls {...defaultProps} search="walk" setSearchSort={setSearchSort} />);
    expect(screen.getByRole('button', { name: 'searchSortRelevance' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'searchSortDate' }));
    expect(setSearchSort).toHaveBeenCalledWith('date');

    rerender(<FilterControls {...defaultProps} search="walk" searchMode="semantic" setSearchSort={setSearchSort} />);
    expect(screen.queryByRole('group', { name: 'searchSort' })).not.toBeInTheDocument();
    expect(screen.queryByText('searchHelp')).not.toBeInTheDocument();
  });

  it('resets the search order with the other filters', () => {
    const setSearchSort = vi.fn();
    render(<FilterControls {...defaultProps} search="walk" searchSort="date" setSearchSort={setSearchSort} />);

    fireEvent.click(screen.getByRole('button', { name: 'resetFilters' }));

    expect(setSearchSort).toHaveBeenCalledWith('relevance');
    expect(mockSetSearch).toHaveBeenCalledWith('');
  });
});
