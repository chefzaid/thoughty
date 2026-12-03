import { type ComponentProps } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ProfilePage from './ProfilePage';
import { QuietModeOn } from '../../test/quietMode';

const authContextMock = vi.hoisted(() => ({
    useAuth: vi.fn(),
}));

vi.mock('./AISection', () => ({
    default: ({ localConfig, handleChange }: { localConfig: { autoTagMaxTags?: string; theme?: 'light' | 'dark' }; handleChange: (event: { target: { name: string; value: string } }) => void }) => (
        <div>
            <div>aiConfiguration</div>
            <input
                type="number"
                name="autoTagMaxTags"
                value={localConfig.autoTagMaxTags ?? '0'}
                onChange={(event) => handleChange({ target: { name: 'autoTagMaxTags', value: event.target.value } })}
                className={localConfig.theme === 'light' ? 'light' : 'dark'}
            />
        </div>
    ),
}));

vi.mock('./AchievementsSection', () => ({ default: () => <section aria-label="achievements" /> }));

vi.mock('./HiddenWritersSection', () => ({ default: () => <section aria-label="hidden writers" /> }));

vi.mock('./AccountActivitySection', () => ({ default: () => <section aria-label="account activity" /> }));

vi.mock('./AccessTokensSection', () => ({ default: () => <section aria-label="access tokens" /> }));

vi.mock('./FollowApprovalSetting', () => ({ default: () => <section aria-label="followers by approval" /> }));
vi.mock('./MessageRequestsSetting', () => ({ default: () => <section aria-label="message requests" /> }));
vi.mock('./PublicFeedSetting', () => ({ default: () => <section aria-label="share in the public feed" /> }));
vi.mock('../Audience/ReaderListsSetting', () => ({ default: () => <section aria-label="reader lists" /> }));

vi.mock('../LifeEras/LifeErasSection', () => ({
  default: ({ language }: { language: string }) => <div data-testid="life-eras-section">{language}</div>,
}));
vi.mock('../OnThisDayEmail/OnThisDayEmailSection', () => ({
  default: () => <section data-testid="on-this-day-email-section" />,
}));
vi.mock('../MonthlyRecapEmail/MonthlyRecapEmailSection', () => ({ default: () => <section data-testid="monthly-recap-email-section" /> }));
vi.mock('../WritingReminderEmail/WritingReminderEmailSection', () => ({ default: () => <section data-testid="writing-reminder-email-section" /> }));
vi.mock('../WritingReminderEmail/WritingReminderDeviceSection', () => ({ default: () => <section data-testid="writing-reminder-device-section" /> }));
vi.mock('../YearReviewEmail/YearReviewEmailSection', () => ({ default: () => <section data-testid="year-review-email-section" /> }));
vi.mock('./CloudProvidersSection', () => ({
    default: () => <div>cloudProviders</div>,
}));

// Mock the AuthContext
vi.mock('../../contexts/AuthContext', () => ({
    useAuth: authContextMock.useAuth
}));

vi.mock('../../hooks/useAppState', () => ({
    useApiServices: () => ({
        cloudSyncService: {
            getStatus: vi.fn().mockResolvedValue({ data: {}, error: null }),
            getAuthUrl: vi.fn(),
            connect: vi.fn(),
            disconnect: vi.fn(),
            listFiles: vi.fn(),
            uploadExport: vi.fn(),
            downloadFile: vi.fn(),
            getSchedules: vi.fn(),
            setSchedule: vi.fn(),
            deleteSchedule: vi.fn(),
            triggerSync: vi.fn(),
        },
        aiService: {
            fetchModels: vi.fn().mockResolvedValue([]),
        },
    }),
}));

const { useAuth } = await import('../../contexts/AuthContext');
const mockedUseAuth = vi.mocked(useAuth);
type MockAuthValue = ReturnType<typeof useAuth>;

function createAuthValue(overrides: Partial<MockAuthValue> = {}): MockAuthValue {
    return {
        user: { id: 1, username: 'johndoe', email: 'john@example.com', authProvider: 'local', emailVerified: false, emailMissing: false, twoFactorEnabled: false },
        loading: false, error: null,
        isAuthenticated: true, sessionKey: 0, offline: false, unreachable: false, retrySession: vi.fn(),
        register: vi.fn().mockResolvedValue({ success: true }),
        completeSignUp: vi.fn().mockResolvedValue({ success: true }),
        login: vi.fn().mockResolvedValue({ success: true }),
        verifyTwoFactor: vi.fn().mockResolvedValue({ success: true }),
        resendTwoFactor: vi.fn().mockResolvedValue({ success: true }),
        logout: vi.fn().mockResolvedValue(undefined),
        signInWithGoogle: vi.fn().mockResolvedValue({ success: true }),
        changePassword: vi.fn().mockResolvedValue({ success: true }),
        forgotPassword: vi.fn().mockResolvedValue({ success: true }),
        resetPassword: vi.fn().mockResolvedValue({ success: true }),
        verifyEmail: vi.fn().mockResolvedValue({ success: true }),
        resendVerificationEmail: vi.fn().mockResolvedValue({ success: true }),
        addEmail: vi.fn().mockResolvedValue({ success: true }), refreshAccountEmail: vi.fn().mockResolvedValue(undefined),
        deleteAccount: vi.fn().mockResolvedValue({ success: true }),
        authFetch: vi.fn().mockResolvedValue(new Response()),
        getAccessToken: vi.fn().mockReturnValue('token'),
        refreshAccessToken: vi.fn().mockResolvedValue('token'),
        googleClientId: '',
        ...overrides,
    };
}

describe('ProfilePage', () => {
    const defaultProps: ComponentProps<typeof ProfilePage> = {
        config: {
            name: 'John Doe',
            theme: 'dark',
            language: 'en',
            autoTagMaxTags: '0'
        },
        onUpdateConfig: vi.fn().mockResolvedValue(true),
        onDownloadData: vi.fn().mockResolvedValue(true),
        onBack: vi.fn(),
        t: (key: string, params: Record<string, string | number> = {}): string => {
            if (key === 'memberSince') return `Member since ${params.year}`;
            return key;
        },
        stats: {
            firstEntryYear: 2023
        }
    };

    beforeEach(() => {
        vi.clearAllMocks();
        mockedUseAuth.mockReturnValue(createAuthValue());
    });

    describe('Rendering', () => {
        it.each(['profile', 'back', 'Member since 2023'])('displays %s', (text) => {
            render(<ProfilePage {...defaultProps} />);
            expect(screen.getByText(text)).toBeInTheDocument();
        });

        it('displays profile name input with current value', () => {
            render(<ProfilePage {...defaultProps} />);

            const input = screen.getByDisplayValue('John Doe');
            expect(input).toBeInTheDocument();
        });

        it('names the password fields and the delete confirmation fields by their labels', () => {
            render(<ProfilePage {...defaultProps} />);

            for (const label of ['currentPassword', 'newPassword', 'confirmNewPassword']) {
                expect(screen.getByLabelText(label)).toHaveAttribute('type', 'password');
            }
            fireEvent.click(screen.getByRole('button', { name: 'deleteAccount' }));
            expect(screen.getByRole('textbox', { name: 'typeDeleteToConfirm' })).toHaveValue('');
            expect(screen.getByLabelText('password')).toHaveAttribute('type', 'password');
        });

        it('displays user initial in avatar', () => {
            render(<ProfilePage {...defaultProps} />);

            expect(screen.getAllByText('J')[0]).toBeInTheDocument();
        });

        it('displays current theme state', () => {
            render(<ProfilePage {...defaultProps} />);
            
            const toggle = screen.getByLabelText('toggleTheme');
            expect(toggle).toBeInTheDocument();
            expect(toggle).toHaveClass('dark');
        });

        it('renders Cancel and Save buttons', () => {
            render(<ProfilePage {...defaultProps} />);

            expect(screen.getByText('cancel')).toBeInTheDocument();
            expect(screen.getByText('saveSettings')).toBeInTheDocument();
        });


        it('renders section headers', () => {
            render(<ProfilePage {...defaultProps} />);

            expect(screen.getByText('personalInfo')).toBeInTheDocument();
            expect(screen.getByText('appearance')).toBeInTheDocument();
            expect(screen.getByText('cloudProviders')).toBeInTheDocument();
            expect(screen.getByText('subscriptionManagement')).toBeInTheDocument();
        });

        it('shows the life eras in the saved language', () => {
            render(<ProfilePage {...defaultProps} config={{ ...defaultProps.config, language: 'fr' }} />);

            expect(screen.getByTestId('life-eras-section')).toHaveTextContent('fr');
        });


        it('offers to resend verification for an unverified local account', async () => {
            const resendVerificationEmail = vi.fn().mockResolvedValue({ success: true });
            mockedUseAuth.mockReturnValue(createAuthValue({ resendVerificationEmail }));
            render(<ProfilePage {...defaultProps} />);

            await userEvent.click(screen.getByRole('button', { name: 'resendVerification' }));

            expect(resendVerificationEmail).toHaveBeenCalledTimes(1);
            expect(await screen.findByRole('status')).toHaveTextContent('verificationEmailSent');
        });

        it('reports a verification resend failure', async () => {
            mockedUseAuth.mockReturnValue(createAuthValue({
                resendVerificationEmail: vi.fn().mockResolvedValue({ success: false }),
            }));
            render(<ProfilePage {...defaultProps} />);

            await userEvent.click(screen.getByRole('button', { name: 'resendVerification' }));

            expect(await screen.findByRole('alert')).toHaveTextContent('verificationEmailFailed');
        });

        it('displays verified account status for verified users', () => {
            mockedUseAuth.mockReturnValue(createAuthValue({
                user: { id: 1, username: 'johndoe', email: 'john@example.com', authProvider: 'local', emailVerified: true, emailMissing: false, twoFactorEnabled: false },
            }));

            render(<ProfilePage {...defaultProps} />);

            expect(screen.getByText('verifiedAccount')).toBeInTheDocument();
        });

        it('displays email input field', () => {
            render(<ProfilePage {...defaultProps} config={{ ...defaultProps.config, email: 'john@example.com' }} />);

            const input = screen.getByDisplayValue('john@example.com');
            expect(input).toBeInTheDocument();
            expect(input).toHaveAttribute('type', 'email');
        });

        it('displays bio textarea field', () => {
            render(<ProfilePage {...defaultProps} config={{ ...defaultProps.config, bio: 'Hello world' }} />);

            const textarea = screen.getByDisplayValue('Hello world');
            expect(textarea).toBeInTheDocument();
            expect(textarea.tagName.toLowerCase()).toBe('textarea');
        });

        it('displays gender input field', () => {
            const { container } = render(<ProfilePage {...defaultProps} config={{ ...defaultProps.config, gender: 'male' }} />);

            const input = container.querySelector('select[name="gender"]') as HTMLSelectElement;
            expect(input).toBeInTheDocument();
            expect(input).toHaveAttribute('name', 'gender');
            expect(input.value).toBe('male');
        });
    });

    describe('Form interactions', () => {
        it('updates profile name on input change', async () => {
            const user = userEvent.setup();
            render(<ProfilePage {...defaultProps} />);

            const input = screen.getByDisplayValue('John Doe');
            await user.clear(input);
            await user.type(input, 'Jane Smith');

            expect((input as HTMLInputElement).value).toBe('Jane Smith');
        });

        it('toggles theme on button click', async () => {
            const user = userEvent.setup();
            render(<ProfilePage {...defaultProps} config={{ ...defaultProps.config, theme: 'light' }} />);

            const toggle = screen.getByLabelText('toggleTheme');
            expect(toggle).toHaveClass('light');

            await user.click(toggle);

            expect(toggle).toHaveClass('dark');
        });

        it('updates language on click', async () => {
            const user = userEvent.setup();
            render(<ProfilePage {...defaultProps} />);

            const frBtn = screen.getByTitle('Français');
            await user.click(frBtn);

            expect(frBtn).toHaveClass('active');
        });

        it('updates the automatic tag limit', async () => {
            const user = userEvent.setup();
            render(<ProfilePage {...defaultProps} />);

            const input = screen.getByDisplayValue('0');
            await user.clear(input);
            await user.type(input, '3');

            expect((input as HTMLInputElement).value).toBe('3');
        });

        it('calls onDownloadData when download button is clicked', async () => {
            const user = userEvent.setup();
            render(<ProfilePage {...defaultProps} />);

            await user.click(screen.getByRole('button', { name: 'downloadMyData' }));

            expect(defaultProps.onDownloadData).toHaveBeenCalledTimes(1);
        });
    });

    describe('Actions', () => {
        it('calls onBack when back button is clicked', async () => {
            const user = userEvent.setup();
            render(<ProfilePage {...defaultProps} />);

            await user.click(screen.getByText('back'));

            expect(defaultProps.onBack).toHaveBeenCalledTimes(1);
        });

        it('calls onBack when cancel button is clicked', async () => {
            const user = userEvent.setup();
            render(<ProfilePage {...defaultProps} />);

            await user.click(screen.getByText('cancel'));

            expect(defaultProps.onBack).toHaveBeenCalledTimes(1);
        });

        it('calls onUpdateConfig when save is clicked and says the settings were saved', async () => {
            const user = userEvent.setup();
            render(<ProfilePage {...defaultProps} />);

            await user.click(screen.getByText('saveSettings'));

            expect(defaultProps.onUpdateConfig).toHaveBeenCalledTimes(1);
            expect(await screen.findByRole('status')).toHaveTextContent('settingsSaved');
        });

        it('does not say the settings were saved when the save failed', async () => {
            const onUpdateConfig = vi.fn().mockResolvedValue(false);
            const user = userEvent.setup();
            render(<ProfilePage {...defaultProps} onUpdateConfig={onUpdateConfig} />);

            await user.click(screen.getByText('saveSettings'));

            await waitFor(() => expect(onUpdateConfig).toHaveBeenCalledTimes(1));
            expect(screen.queryByText('settingsSaved')).not.toBeInTheDocument();
        });

        it('saves updated config values', async () => {
            const user = userEvent.setup();
            render(<ProfilePage {...defaultProps} />);

            const input = screen.getByDisplayValue('John Doe');
            await user.clear(input);
            await user.type(input, 'Jane');
            await user.click(screen.getByText('saveSettings'));

            expect(defaultProps.onUpdateConfig).toHaveBeenCalledWith(
                expect.objectContaining({ name: 'Jane' })
            );
        });

        it('saves the writing streak card turned off', async () => {
            const user = userEvent.setup();
            render(<ProfilePage {...defaultProps} />);

            await user.click(screen.getByRole('switch', { name: 'streakCardSetting' }));
            await user.click(screen.getByText('saveSettings'));

            expect(defaultProps.onUpdateConfig).toHaveBeenCalledWith(
                expect.objectContaining({ streakCard: false })
            );
        });

        it('saves quiet mode turned on, off until then, and the gentle rereads turned off, on until then', async () => {
            const user = userEvent.setup();
            render(<ProfilePage {...defaultProps} />);

            const quiet = screen.getByRole('switch', { name: 'quietModeSetting' });
            expect(quiet).toHaveAttribute('aria-checked', 'false');
            expect(screen.getByRole('region', { name: 'achievements' })).toBeInTheDocument();
            await user.click(quiet);
            await user.click(screen.getByRole('switch', { name: 'comfortReadsSetting' }));
            await user.click(screen.getByRole('switch', { name: 'lifeTrackingSetting' }));
            await user.click(screen.getByText('saveSettings'));

            expect(defaultProps.onUpdateConfig).toHaveBeenCalledWith(
                expect.objectContaining({ quietMode: true, comfortReads: false, lifeTracking: true })
            );
        });

        it('leaves out karma and badges once quiet mode is on', () => {
            render(<ProfilePage {...defaultProps} config={{ ...defaultProps.config, quietMode: true }} />, { wrapper: QuietModeOn });

            expect(screen.queryByRole('region', { name: 'achievements' })).not.toBeInTheDocument();
            expect(screen.getByRole('switch', { name: 'quietModeSetting' })).toHaveAttribute('aria-checked', 'true');
        });

        it('saves the automatic tag limit', async () => {
            const user = userEvent.setup();
            render(<ProfilePage {...defaultProps} />);

            const input = screen.getByDisplayValue('0');
            await user.clear(input);
            await user.type(input, '4');
            await user.click(screen.getByText('saveSettings'));

            expect(defaultProps.onUpdateConfig).toHaveBeenCalledWith(
                expect.objectContaining({ autoTagMaxTags: '4' })
            );
        });

        it('saves updated gender', async () => {
            const user = userEvent.setup();
            const { container } = render(<ProfilePage {...defaultProps} />);

            const input = container.querySelector('select[name="gender"]') as HTMLSelectElement;
            await user.selectOptions(input, 'other');
            await user.click(screen.getByText('saveSettings'));

            expect(defaultProps.onUpdateConfig).toHaveBeenCalledWith(
                expect.objectContaining({ gender: 'other' })
            );
        });

        it('saves font preferences', async () => {
            const user = userEvent.setup();
            (globalThis.speechSynthesis.getVoices as ReturnType<typeof vi.fn>).mockReturnValue([
                { name: 'English Voice', lang: 'en-US', voiceURI: 'voice-en', default: true },
            ]);
            render(<ProfilePage {...defaultProps} />);

            await user.selectOptions(screen.getByLabelText('fontType'), 'serif');
            fireEvent.change(screen.getByLabelText('fontSize'), { target: { value: '18' } });
            await user.click(screen.getByText('saveSettings'));

            expect(defaultProps.onUpdateConfig).toHaveBeenCalledWith(
                expect.objectContaining({ fontFamily: 'serif', fontSize: '18' })
            );
        });

        it('saves TTS voice preferences', async () => {
            const user = userEvent.setup();
            (globalThis.speechSynthesis.getVoices as ReturnType<typeof vi.fn>).mockReturnValue([
                { name: 'English Voice', lang: 'en-US', voiceURI: 'voice-en', default: true },
                { name: 'English Voice 2', lang: 'en-GB', voiceURI: 'voice-en-2', default: false },
            ]);
            render(<ProfilePage {...defaultProps} />);

            await user.selectOptions(screen.getByLabelText('ttsVoice'), 'voice-en-2');
            await user.click(screen.getByText('saveSettings'));

            expect(defaultProps.onUpdateConfig).toHaveBeenCalledWith(
                expect.objectContaining({ ttsVoiceUri: 'voice-en-2' })
            );
        });

        it('saves subscription preferences', async () => {
            const user = userEvent.setup();
            render(<ProfilePage {...defaultProps} />);

            await user.selectOptions(screen.getByLabelText('subscriptionPlan'), 'pro');
            await user.type(screen.getByLabelText('subscriptionPaymentMethod'), 'Visa ending 1111');
            await user.click(screen.getByText('saveSettings'));

            expect(defaultProps.onUpdateConfig).toHaveBeenCalledWith(
                expect.objectContaining({
                    subscriptionPlan: 'pro',
                    paymentMethodLabel: 'Visa ending 1111',
                })
            );
        });

    });

    describe('Avatar', () => {
        it('handles missing name with default', () => {
            mockedUseAuth.mockReturnValue(createAuthValue({ user: null }));
            render(<ProfilePage {...defaultProps} config={{ ...defaultProps.config, name: undefined }} />);

            expect(screen.getAllByText('U')[0]).toBeInTheDocument();
        });

        it('handles empty string name', () => {
            mockedUseAuth.mockReturnValue(createAuthValue({ user: null }));
            render(<ProfilePage {...defaultProps} config={{ ...defaultProps.config, name: '' }} />);

            expect(screen.getAllByText('U')[0]).toBeInTheDocument();
        });

        it('capitalizes the initial', () => {
            render(<ProfilePage {...defaultProps} config={{ ...defaultProps.config, name: 'john' }} />);

            expect(screen.getAllByText('J')[0]).toBeInTheDocument();
        });
    });
});
