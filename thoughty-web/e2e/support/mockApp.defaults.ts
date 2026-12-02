import type {
  MockCloudFile,
  MockCloudProvider,
  MockCloudProviderStatus,
  MockCloudSchedule,
} from "./mockApp.shared";
import { mockDiary, type MockDiary } from "./mockApp.diaries";
import type { components } from "../../src/generated/openapi";

/** The fixtures every mock app starts with unless a spec passes its own. */
export const DEFAULT_DIARIES: MockDiary[] = [
  mockDiary({ id: 1, name: "Work", icon: "💼", isDefault: true, color: "#3B82F6" }),
  mockDiary({ id: 2, name: "Personal", icon: "🏠", color: "#A855F7" }),
];

/** The default diaries, the default one ("Work") set to make its new entries public (Manage Diaries). */
export const PUBLIC_DEFAULT_DIARIES: MockDiary[] = DEFAULT_DIARIES.map((diary) => (diary.isDefault ? { ...diary, visibility: "public" } : diary));

export const DEFAULT_CLOUD_STATUS: Record<MockCloudProvider, MockCloudProviderStatus> =
  {
    google_drive: { connected: true, connectedAt: "2026-04-18T10:00:00.000Z" },
    onedrive: { connected: false },
    dropbox: { connected: false },
  };

export const DEFAULT_CLOUD_SCHEDULES: Partial<
  Record<MockCloudProvider, MockCloudSchedule>
> = {
  google_drive: {
    enabled: true,
    frequency: "daily",
    format: "json",
    includeVisibility: true,
    lastSyncAt: "2026-04-18T10:00:00.000Z",
    nextSyncAt: "2026-04-19T10:00:00.000Z",
  },
};

export const DEFAULT_CLOUD_FILES: MockCloudFile[] = [
  {
    id: "cloud-file-1",
    provider: "google_drive",
    name: "thoughty-cloud.json",
    size: 512,
    modifiedAt: "2026-04-18T10:00:00.000Z",
    content: JSON.stringify({
      entries: [
        {
          date: "2024-04-22",
          content: "Cloud restored entry",
          tags: ["cloud"],
          visibility: "private",
        },
      ],
    }),
  },
];

export interface MockFeatureRequest {
  id: number;
  title: string;
  details: string;
  status: "open" | "reviewing" | "planned";
  votes: number;
  createdAt: string;
}

export const DEFAULT_FEATURE_REQUESTS: MockFeatureRequest[] = [
  {
    id: 1,
    title: "Offline writing mode",
    details: "Write and review journal entries without a network connection.",
    status: "planned",
    votes: 42,
    createdAt: "2026-07-20T12:00:00.000Z",
  },
  {
    id: 2,
    title: "Mood calendar",
    details: "Show recurring mood patterns across weeks and months.",
    status: "open",
    votes: 12,
    createdAt: "2026-07-22T12:00:00.000Z",
  },
];

export const DEFAULT_FORMAT_CONFIG: components["schemas"]["FormatConfigResponseDto"] = {
  entrySeparator:
    "--------------------------------------------------------------------------------",
  sameDaySeparator:
    "********************************************************************************",
  datePrefix: "---",
  dateSuffix: "--",
  dateFormat: "YYYY-MM-DD",
  tagOpenBracket: "[",
  tagCloseBracket: "]",
  tagSeparator: ",",
  titlePlacement: "header",
};
