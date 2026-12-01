import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import DiaryTabs from './DiaryTabs';
import { makeDiary } from '../../test/diaryFixture';

describe('DiaryTabs', () => {
  const mockT = (key: string) => key;
  const mockOnDiaryChange = vi.fn();
  const mockOnManageDiaries = vi.fn();

  const mockDiaries = [
    makeDiary({ id: 1, name: 'Personal', icon: '📔', color: '#E76F51', isDefault: true }),
    makeDiary({ id: 2, name: 'Work', icon: '💼', color: '#2A9D8F', isDefault: false }),
    makeDiary({ id: 3, name: 'Travel', icon: '', color: '#3A86FF', isDefault: false })
  ];

  const defaultProps = {
    diaries: mockDiaries,
    currentDiaryId: null,
    onDiaryChange: mockOnDiaryChange,
    onManageDiaries: mockOnManageDiaries,
    theme: 'dark' as const,
    t: mockT
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('marks a diary shared with co-writers, the writer’s own or another writer’s', () => {
    render(<DiaryTabs {...defaultProps} diaries={[...mockDiaries, makeDiary({ id: 4, name: 'Family', coWriterCount: 2 })]} />);

    expect(screen.getByTitle('Family · sharedDiaryBadge')).toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: 'sharedDiaryBadge' })).toHaveLength(1);
  });

  it('renders All Diaries button', () => {
    render(<DiaryTabs {...defaultProps} />);
    expect(screen.getByTitle('allDiaries')).toBeInTheDocument();
    expect(screen.getByText('allDiaries')).toBeInTheDocument();
  });

  it('renders all diary tabs', () => {
    render(<DiaryTabs {...defaultProps} />);
    expect(screen.getByTitle('Personal')).toBeInTheDocument();
    expect(screen.getByTitle('Work')).toBeInTheDocument();
    expect(screen.getByTitle('Travel')).toBeInTheDocument();
  });

  it('renders diary icons correctly', () => {
    render(<DiaryTabs {...defaultProps} />);
    expect(screen.getByText('📔')).toBeInTheDocument();
    expect(screen.getByText('💼')).toBeInTheDocument();
    // Default icon for diary without icon
    expect(screen.getByText('📓')).toBeInTheDocument();
  });

  it('renders default badge for default diary', () => {
    render(<DiaryTabs {...defaultProps} />);
    expect(screen.getByText('★')).toBeInTheDocument();
  });

  it('highlights All Diaries tab when currentDiaryId is null', () => {
    render(<DiaryTabs {...defaultProps} currentDiaryId={null} />);
    const allDiariesButton = screen.getByTitle('allDiaries');
    expect(allDiariesButton).toHaveClass('active');
  });

  it('highlights specific diary tab when selected', () => {
    render(<DiaryTabs {...defaultProps} currentDiaryId={2} />);
    const workButton = screen.getByTitle('Work');
    expect(workButton).toHaveClass('active');
  });

  it('calls onDiaryChange with null when All Diaries is clicked', () => {
    render(<DiaryTabs {...defaultProps} currentDiaryId={1} />);
    const allDiariesButton = screen.getByTitle('allDiaries');
    fireEvent.click(allDiariesButton);
    expect(mockOnDiaryChange).toHaveBeenCalledWith(null);
  });

  it('renders tab actions as non-submit buttons', () => {
    render(<DiaryTabs {...defaultProps} />);

    expect(screen.getByTitle('allDiaries')).toHaveAttribute('type', 'button');
    expect(screen.getByTitle('Work')).toHaveAttribute('type', 'button');
    expect(screen.getByTitle('manageDiaries')).toHaveAttribute('type', 'button');
  });

  it('renders an accent pastille for the all diaries and diary-specific tabs', () => {
    const { container } = render(<DiaryTabs {...defaultProps} />);

    const accentDots = container.querySelectorAll('.diary-accent-dot');
    expect(accentDots).toHaveLength(4);
    expect(screen.getByTitle('allDiaries')).toHaveStyle('--diary-accent: #94A3B8');
    expect(screen.getByTitle('Work')).toHaveStyle('--diary-accent: #2A9D8F');
  });

  it('calls onDiaryChange with diary id when diary tab is clicked', () => {
    render(<DiaryTabs {...defaultProps} />);
    const workButton = screen.getByTitle('Work');
    fireEvent.click(workButton);
    expect(mockOnDiaryChange).toHaveBeenCalledWith(2);
  });

  it('calls onManageDiaries when manage button is clicked', () => {
    render(<DiaryTabs {...defaultProps} />);
    const manageButton = screen.getByTitle('manageDiaries');
    fireEvent.click(manageButton);
    expect(mockOnManageDiaries).toHaveBeenCalled();
  });

  it('renders with light theme', () => {
    render(<DiaryTabs {...defaultProps} theme="light" />);
    const tabsContainer = screen.getByTitle('allDiaries').closest('.diary-tabs');
    expect(tabsContainer).toHaveClass('light');
  });

  it('renders with dark theme', () => {
    render(<DiaryTabs {...defaultProps} theme="dark" />);
    const tabsContainer = screen.getByTitle('allDiaries').closest('.diary-tabs');
    expect(tabsContainer).toHaveClass('dark');
  });

  it('renders manage diaries button with gear icon', () => {
    render(<DiaryTabs {...defaultProps} />);
    const manageButton = screen.getByTitle('manageDiaries');
    expect(manageButton).toHaveClass('manage-btn');
    expect(manageButton.querySelector('.codicon-settings-gear')).toBeInTheDocument();
  });

  it('renders diary names', () => {
    render(<DiaryTabs {...defaultProps} />);
    expect(screen.getByText('Personal')).toBeInTheDocument();
    expect(screen.getByText('Work')).toBeInTheDocument();
    expect(screen.getByText('Travel')).toBeInTheDocument();
  });

  it('marks default diary with default class', () => {
    render(<DiaryTabs {...defaultProps} />);
    const personalButton = screen.getByTitle('Personal');
    expect(personalButton).toHaveClass('default');
  });
});
