import { beforeEach, describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AppearanceSection from './AppearanceSection';
import type { ProfileConfig } from './types';
import { withFeatureFlags } from '../../test/featureFlags';

describe('AppearanceSection', () => {
  const defaultProps = {
    localConfig: {
      theme: 'dark' as const,
      language: 'en',
      readDates: true,
    } as ProfileConfig,
    handleChange: vi.fn(),
    handleThemeToggle: vi.fn(),
    isDark: true,
    isLight: false,
    t: (key: string) => key,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders section header', () => {
    render(<AppearanceSection {...defaultProps} />);
    expect(screen.getByText('appearance')).toBeInTheDocument();
  });

  it('renders theme toggle button', () => {
    render(<AppearanceSection {...defaultProps} />);
    expect(screen.getByLabelText('toggleTheme')).toBeInTheDocument();
  });

  it('calls handleThemeToggle when theme button is clicked', async () => {
    const user = userEvent.setup();
    render(<AppearanceSection {...defaultProps} />);

    await user.click(screen.getByLabelText('toggleTheme'));
    expect(defaultProps.handleThemeToggle).toHaveBeenCalledTimes(1);
  });

  it('offers no page size, since the journal scrolls on', () => {
    render(<AppearanceSection {...defaultProps} />);
    expect(screen.queryByRole('combobox', { name: 'entriesPerPage' })).not.toBeInTheDocument();
  });

  it('calls handleChange when the pinned entry limit changes', async () => {
    const user = userEvent.setup();
    render(<AppearanceSection {...defaultProps} />);

    await user.selectOptions(screen.getByRole('combobox', { name: 'maxPinnedEntries' }), '5');
    expect(defaultProps.handleChange).toHaveBeenCalled();
  });

  it('renders language buttons', () => {
    render(<AppearanceSection {...defaultProps} />);
    expect(screen.getByTitle('English')).toBeInTheDocument();
    expect(screen.getByTitle('Français')).toBeInTheDocument();
    expect(screen.getByTitle('Español')).toHaveAttribute('lang', 'es');
  });

  it('renders font customization controls and preview', () => {
    (globalThis.speechSynthesis.getVoices as ReturnType<typeof vi.fn>).mockReturnValue([
      { name: 'English Voice', lang: 'en-US', voiceURI: 'voice-en', default: true },
    ]);

    render(<AppearanceSection {...defaultProps} />);

    expect(screen.getByLabelText('fontType')).toBeInTheDocument();
    expect(screen.getByLabelText('fontSize')).toBeInTheDocument();
    expect(screen.getByLabelText('fontColor')).toBeInTheDocument();
    expect(screen.getByLabelText('highContrast')).toBeInTheDocument();
    expect(screen.getByLabelText('ttsVoice')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'previewTtsVoice' })).toBeInTheDocument();
    expect(screen.getByTestId('font-preview')).toBeInTheDocument();
  });

  it('calls handleChange when TTS voice changes', async () => {
    (globalThis.speechSynthesis.getVoices as ReturnType<typeof vi.fn>).mockReturnValue([
      { name: 'English Voice', lang: 'en-US', voiceURI: 'voice-en', default: true },
      { name: 'English Voice 2', lang: 'en-GB', voiceURI: 'voice-en-2', default: false },
    ]);
    const user = userEvent.setup();
    render(<AppearanceSection {...defaultProps} />);

    await user.selectOptions(screen.getByLabelText('ttsVoice'), 'voice-en-2');
    expect(defaultProps.handleChange).toHaveBeenCalled();
  });

  it('calls handleChange when font family changes', async () => {
    const user = userEvent.setup();
    render(<AppearanceSection {...defaultProps} />);

    await user.selectOptions(screen.getByLabelText('fontType'), 'serif');
    expect(defaultProps.handleChange).toHaveBeenCalled();
  });

  it('shows the current font size value', async () => {
    render(<AppearanceSection {...defaultProps} />);

    expect(screen.getAllByText('16px')).toHaveLength(2);
  });

  it('shows the resolved default font color when no custom color is set', async () => {
    render(<AppearanceSection {...defaultProps} />);

    expect(screen.getByText('#F3F4F6')).toBeInTheDocument();
  });

  it('highlights active language button', () => {
    render(<AppearanceSection {...defaultProps} />);
    const enBtn = screen.getByTitle('English');
    expect(enBtn.className).toContain('active');
  });

  it('calls handleChange when language is clicked', async () => {
    const user = userEvent.setup();
    render(<AppearanceSection {...defaultProps} />);

    await user.click(screen.getByTitle('Français'));
    expect(defaultProps.handleChange).toHaveBeenCalledWith({
      target: { name: 'language', value: 'fr' },
    });
    await user.click(screen.getByTitle('Español'));
    expect(defaultProps.handleChange).toHaveBeenCalledWith({
      target: { name: 'language', value: 'es' },
    });
  });

  it('renders readDates toggle', () => {
    render(<AppearanceSection {...defaultProps} />);
    expect(screen.getByText('readDates')).toBeInTheDocument();
    expect(screen.getByText('readDatesDescription')).toBeInTheDocument();
  });

  it('calls handleChange to toggle readDates off', async () => {
    const user = userEvent.setup();
    render(<AppearanceSection {...defaultProps} />);

    const toggle = screen.getByLabelText('readDates');
    await user.click(toggle);
    expect(defaultProps.handleChange).toHaveBeenCalledWith({
      target: { name: 'readDates', value: 'false' },
    });
  });

  it('calls handleChange to toggle readDates on when currently false', async () => {
    const user = userEvent.setup();
    render(
      <AppearanceSection
        {...defaultProps}
        localConfig={{ ...defaultProps.localConfig, readDates: false }}
      />
    );

    const toggle = screen.getByLabelText('readDates');
    await user.click(toggle);
    expect(defaultProps.handleChange).toHaveBeenCalledWith({
      target: { name: 'readDates', value: 'true' },
    });
  });

  it('turns the writing streak card off and on with a switch that says its state', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<AppearanceSection {...defaultProps} />);

    const toggle = screen.getByRole('switch', { name: 'streakCardSetting' });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText('streakCardSettingDescription')).toBeInTheDocument();
    await user.click(toggle);
    expect(defaultProps.handleChange).toHaveBeenCalledWith({ target: { name: 'streakCard', value: 'false' } });

    rerender(<AppearanceSection {...defaultProps} localConfig={{ ...defaultProps.localConfig, streakCard: false }} />);
    expect(screen.getByRole('switch', { name: 'streakCardSetting' })).toHaveAttribute('aria-checked', 'false');
    await user.click(screen.getByRole('switch', { name: 'streakCardSetting' }));
    expect(defaultProps.handleChange).toHaveBeenLastCalledWith({ target: { name: 'streakCard', value: 'true' } });
  });

  it('turns quiet mode on and off, off by default', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<AppearanceSection {...defaultProps} />);

    const toggle = screen.getByRole('switch', { name: 'quietModeSetting' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByText('quietModeSettingDescription')).toBeInTheDocument();
    await user.click(toggle);
    expect(defaultProps.handleChange).toHaveBeenLastCalledWith({ target: { name: 'quietMode', value: 'true' } });

    rerender(<AppearanceSection {...defaultProps} localConfig={{ ...defaultProps.localConfig, quietMode: true }} />);
    await user.click(screen.getByRole('switch', { name: 'quietModeSetting' }));
    expect(defaultProps.handleChange).toHaveBeenLastCalledWith({ target: { name: 'quietMode', value: 'false' } });
  });

  it('turns Life tracking on and off, off by default, while the server offers it', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<AppearanceSection {...defaultProps} />, { wrapper: withFeatureFlags({ lifeErp: true }) });

    const toggle = screen.getByRole('switch', { name: 'lifeTrackingSetting' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    await user.click(toggle);
    expect(defaultProps.handleChange).toHaveBeenLastCalledWith({ target: { name: 'lifeTracking', value: 'true' } });

    rerender(<AppearanceSection {...defaultProps} localConfig={{ ...defaultProps.localConfig, lifeTracking: true }} />);
    expect(screen.getByRole('switch', { name: 'lifeTrackingSetting' })).toHaveAttribute('aria-checked', 'true');
  });

  it('offers no Life tracking switch while the server has it off', () => {
    render(<AppearanceSection {...defaultProps} />, { wrapper: withFeatureFlags({ lifeErp: false }) });
    expect(screen.queryByRole('switch', { name: 'lifeTrackingSetting' })).not.toBeInTheDocument();
  });

  it('turns the gentle rereads off and on, on by default', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<AppearanceSection {...defaultProps} />);

    const toggle = screen.getByRole('switch', { name: 'comfortReadsSetting' });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText('comfortReadsSettingDescription')).toBeInTheDocument();
    await user.click(toggle);
    expect(defaultProps.handleChange).toHaveBeenLastCalledWith({ target: { name: 'comfortReads', value: 'false' } });

    rerender(<AppearanceSection {...defaultProps} localConfig={{ ...defaultProps.localConfig, comfortReads: false }} />);
    await user.click(screen.getByRole('switch', { name: 'comfortReadsSetting' }));
    expect(defaultProps.handleChange).toHaveBeenLastCalledWith({ target: { name: 'comfortReads', value: 'true' } });
  });

  it('turns places on entries on and off, off by default', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<AppearanceSection {...defaultProps} />);

    const toggle = screen.getByRole('switch', { name: 'entryLocationSetting' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByText('entryLocationSettingDescription')).toBeInTheDocument();
    await user.click(toggle);
    expect(defaultProps.handleChange).toHaveBeenLastCalledWith({ target: { name: 'entryLocation', value: 'true' } });

    rerender(<AppearanceSection {...defaultProps} localConfig={{ ...defaultProps.localConfig, entryLocation: true }} />);
    await user.click(screen.getByRole('switch', { name: 'entryLocationSetting' }));
    expect(defaultProps.handleChange).toHaveBeenLastCalledWith({ target: { name: 'entryLocation', value: 'false' } });
  });

  it('calls handleChange to toggle high contrast mode', async () => {
    const user = userEvent.setup();
    render(<AppearanceSection {...defaultProps} />);

    await user.click(screen.getByLabelText('highContrast'));
    expect(defaultProps.handleChange).toHaveBeenCalledWith({
      target: { name: 'highContrast', value: 'true' },
    });
  });

  it('calls handleChange to turn high contrast mode off', async () => {
    const user = userEvent.setup();
    render(
      <AppearanceSection
        {...defaultProps}
        localConfig={{ ...defaultProps.localConfig, highContrast: true }}
      />
    );

    await user.click(screen.getByLabelText('highContrast'));
    expect(defaultProps.handleChange).toHaveBeenCalledWith({
      target: { name: 'highContrast', value: 'false' },
    });
  });

  it('renders with light theme classes', () => {
    render(
      <AppearanceSection {...defaultProps} isDark={false} isLight={true} />
    );
    const themeBtn = screen.getByLabelText('toggleTheme');
    expect(themeBtn.className).toContain('light');
  });

  it('shows dark class on theme switch when isDark', () => {
    render(<AppearanceSection {...defaultProps} />);
    const themeBtn = screen.getByLabelText('toggleTheme');
    expect(themeBtn.className).toContain('dark');
  });

  it.each([
    ['maxPinnedEntries', 'maxPinnedEntriesDescription', '3'],
    ['ttsVoice', 'ttsVoiceDescription', ''],
  ])('names the %s select by its label and describes it', (label, description, value) => {
    render(<AppearanceSection {...defaultProps} />);
    const select = screen.getByRole('combobox', { name: label });
    expect(select).toHaveValue(value);
    expect(select).toHaveAccessibleDescription(description);
  });

  it('uses the selected font settings in the preview', () => {
    render(
      <AppearanceSection
        {...defaultProps}
        localConfig={{
          ...defaultProps.localConfig,
          fontFamily: 'serif',
          fontSize: '18',
          fontColor: '#123456',
        }}
      />
    );

    expect(screen.getByTestId('font-preview')).toHaveStyle({
      fontSize: '18px',
      color: 'rgb(18, 52, 86)',
    });
  });
});
