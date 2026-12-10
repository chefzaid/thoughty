import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';
import { beforeEach, vi } from 'vitest';
import { createElement, type ChangeEvent } from 'react';
import { installFileBroadcastChannel } from './broadcastChannel';
import { installInertWebSocket } from './webSocket';
import { deviceTimeZone, setWritersCalendar } from '../utils/writersCalendar';

// Lazy renderers can take a few seconds to resolve on a contended CI node.
configure({ asyncUtilTimeout: 10000 });

installFileBroadcastChannel();
installInertWebSocket();

// Weeks from Monday in the process's zone, as for a writer in Paris, whatever language jsdom reports (en-US starts on
// Sunday); a test of another week start or zone sets its own
beforeEach(() => setWritersCalendar({ timeZone: deviceTimeZone() ?? 'UTC', weekStart: 'monday' }));
// A log opens as it was left in this browser: each test starts from the default views
beforeEach(() => globalThis.localStorage?.removeItem('thoughty.lifeLogViews'));

// Mock the Web Speech API globally for all tests
if (!globalThis.speechSynthesis) {
  Object.defineProperty(globalThis, 'speechSynthesis', {
    value: {
      speak: vi.fn(),
      cancel: vi.fn(),
      getVoices: vi.fn(() => []),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    },
    writable: true,
    configurable: true,
  });
}

// jsdom has no layout, so it does not implement scrolling; a route change scrolls the window to the top
globalThis.scrollTo = vi.fn() as typeof globalThis.scrollTo;

interface DatePickerProps {
  id?: string;
  selected: Date | null;
  onChange: (date: Date | null) => void;
  onChangeRaw?: (event?: ChangeEvent<HTMLInputElement>) => void;
  onBlur?: (event: ChangeEvent<HTMLInputElement>) => void;
  className?: string;
  placeholder?: string;
  placeholderText?: string;
  value?: string;
}

// Mock react-datepicker to avoid issues with CSS imports in tests
vi.mock('react-datepicker', () => ({
  default: function MockDatePicker({
    id,
    selected,
    onChange,
    onChangeRaw,
    onBlur,
    className,
    placeholder,
    placeholderText,
    value,
  }: DatePickerProps) {
    return createElement('input', {
      id,
      type: 'text',
      'data-testid': 'date-picker',
      className: className,
      placeholder: placeholder || placeholderText,
      value: value ?? (selected ? selected.toISOString().split('T')[0] : ''),
      onChange: (e: ChangeEvent<HTMLInputElement>) => {
        if (onChangeRaw) {
          onChangeRaw(e);
          return;
        }

        if (e.target.value) {
          onChange(new Date(e.target.value));
        } else {
          onChange(null);
        }
      },
      onBlur: (e: ChangeEvent<HTMLInputElement>) => onBlur?.(e),
    });
  },
}));

// Mock CSS imports
vi.mock('react-datepicker/dist/react-datepicker.css', () => ({}));

// Mock @uiw/react-md-editor which depends on browser APIs unavailable in jsdom
interface MDEditorMockProps {
  value?: string;
  onChange?: (val?: string) => void;
  preview?: string;
  height?: number;
  visibleDragbar?: boolean;
  className?: string;
  style?: Record<string, string>;
  textareaProps?: {
    placeholder?: string;
    title?: string;
    style?: Record<string, string>;
  };
}

function createMDEditorMock() {
  return {
    default: function MockMDEditor({ value, onChange, className, style, textareaProps }: MDEditorMockProps) {
      return createElement('div', { 'data-color-mode': 'dark', 'data-testid': 'md-editor', className, style },
        createElement('textarea', {
          value: value || '',
          onChange: (e: ChangeEvent<HTMLTextAreaElement>) => onChange?.(e.target.value),
          placeholder: textareaProps?.placeholder,
          title: textareaProps?.title,
          style: textareaProps?.style,
        })
      );
    },
  };
}

vi.mock('@uiw/react-md-editor', createMDEditorMock);
vi.mock('@uiw/react-md-editor/nohighlight', createMDEditorMock);
