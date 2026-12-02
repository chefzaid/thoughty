import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act } from "@testing-library/react";
import { renderHook } from "./hookTestUtils";
import { useEntryForm } from "./useEntryActions";
import { createEntriesServiceMock } from "./useEntryActions.test-helpers";
import { makeDiary } from "../test/diaryFixture";

vi.mock("../contexts/AuthContext", async () => (await import("./useEntryActions.test-helpers")).authContextMock());
vi.mock("../services/api", async () => (await import("./useEntryActions.test-helpers")).apiModuleMock());

describe("useEntryActions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("useEntryForm", () => {
    const mockConfig = {
      autoTagMaxTags: "0",
    };
    const mockOnSuccess = vi.fn();
    const mockEvent = { preventDefault: vi.fn() };

    it("initializes with default state", () => {
      const { result } = renderHook(() =>
        useEntryForm(mockConfig, 1, mockOnSuccess),
      );

      expect(result.current.newEntryText).toBe("");
      expect(result.current.tags).toEqual([]);
      expect(result.current.formError).toBe("");
    });

    it("starts with the default visibility of the diary it writes in, private in one shared with the writer", () => {
      const diaries = [
        makeDiary({ id: 1, name: "Daily", isDefault: true, visibility: "public" }),
        makeDiary({ id: 2, name: "Letters", visibility: "private" }),
      ];
      let diaryId: number | null = 1;
      const { result, rerender } = renderHook(() => useEntryForm({}, diaryId, mockOnSuccess, diaries));
      expect(result.current.visibility).toBe("public");

      // Not chosen yet, it follows the diary picked
      diaryId = 2;
      rerender();
      expect(result.current.visibility).toBe("private");
      // All diaries writes into the default diary
      diaryId = null;
      rerender();
      expect(result.current.visibility).toBe("public");
      // A diary shared with the writer is not among their own
      diaryId = 9;
      rerender();
      expect(result.current.visibility).toBe("private");

      // The writer's choice stays whatever the diary
      act(() => result.current.setVisibility("public"));
      diaryId = 2;
      rerender();
      expect(result.current.visibility).toBe("public");
    });

    it("provides setters for text, tags, date, and visibility", () => {
      const { result } = renderHook(() =>
        useEntryForm(mockConfig, 1, mockOnSuccess),
      );
      const newDate = new Date("2024-06-15");

      act(() => {
        result.current.setNewEntryText("Test entry");
        result.current.setTags(["tag1", "tag2"]);
        result.current.setSelectedDate(newDate);
        result.current.setVisibility("public");
      });

      expect(result.current.newEntryText).toBe("Test entry");
      expect(result.current.tags).toEqual(["tag1", "tag2"]);
      expect(result.current.selectedDate).toEqual(newDate);
      expect(result.current.visibility).toBe("public");
    });

    it("handleSubmit sets error when text is empty", async () => {
      const { result } = renderHook(() =>
        useEntryForm(mockConfig, 1, mockOnSuccess),
      );

      await act(async () => {
        await result.current.handleSubmit(mockEvent);
      });

      expect(result.current.formError).toBe("entryTextRequired");
    });

    it("handleSubmit sets error when no tags", async () => {
      const { result } = renderHook(() =>
        useEntryForm(mockConfig, 1, mockOnSuccess),
      );

      act(() => {
        result.current.setNewEntryText("Test content");
      });

      await act(async () => {
        await result.current.handleSubmit(mockEvent);
      });

      expect(result.current.formError).toBe("entryTagRequired");
    });

    it("handleSubmit allows empty tags when automatic tagging is enabled", async () => {
      await createEntriesServiceMock({
        createEntry: vi.fn().mockResolvedValue({ success: true, entryId: 42 }),
      });
      const { result } = renderHook(() =>
        useEntryForm(
          { autoTagMaxTags: "3" },
          1,
          mockOnSuccess,
        ),
      );

      act(() => {
        result.current.setNewEntryText("Auto-tag this draft");
      });

      await act(async () => {
        await result.current.handleSubmit(mockEvent);
      });

      expect(result.current.formError).toBe("");
    });

    it("handleSubmit clears form on success", async () => {
      await createEntriesServiceMock({
        createEntry: vi.fn().mockResolvedValue({ success: true, entryId: 42 }),
      });
      const { result } = renderHook(() =>
        useEntryForm(
          {},
          1,
          mockOnSuccess,
        ),
      );

      act(() => {
        result.current.setNewEntryText("Test entry");
        result.current.setTags(["tag1", "tag2"]);
      });

      await act(async () => {
        await result.current.handleSubmit(mockEvent);
      });

      expect(result.current.newEntryText).toBe("");
      expect(result.current.tags).toEqual([]);
    });

    it("handleSubmit sends the cleaned title and the time of day, then clears them", async () => {
      const createEntry = vi.fn().mockResolvedValue({ success: true, entryId: 42 });
      await createEntriesServiceMock({ createEntry });
      const { result } = renderHook(() =>
        useEntryForm({}, 1, mockOnSuccess),
      );

      expect(result.current.title).toBe("");
      expect(result.current.timeOfDay).toBe("");
      act(() => {
        result.current.setNewEntryText("Test entry");
        result.current.setTags(["tag1"]);
        result.current.setTitle("  Harbour   walk ");
        result.current.setTimeOfDay("07:30");
      });

      await act(async () => {
        await result.current.handleSubmit(mockEvent);
      });

      expect(createEntry).toHaveBeenCalledWith(expect.objectContaining({ title: "Harbour walk", timeOfDay: "07:30" }));
      expect(result.current.title).toBe("");
      expect(result.current.timeOfDay).toBe("");
    });

    it("handleSubmit sends the mood and feelings, then clears them", async () => {
      const createEntry = vi.fn().mockResolvedValue({ success: true, entryId: 42 });
      await createEntriesServiceMock({ createEntry });
      const { result } = renderHook(() =>
        useEntryForm({}, 1, mockOnSuccess),
      );

      expect(result.current.mood).toBeNull();
      expect(result.current.feelings).toEqual([]);
      act(() => {
        result.current.setNewEntryText("Test entry");
        result.current.setTags(["tag1"]);
        result.current.setMood(2);
        result.current.setFeelings(["tired", "hopeful"]);
      });

      await act(async () => {
        await result.current.handleSubmit(mockEvent);
      });

      expect(createEntry).toHaveBeenCalledWith(expect.objectContaining({ mood: 2, feelings: ["tired", "hopeful"] }));
      expect(result.current.mood).toBeNull();
      expect(result.current.feelings).toEqual([]);
    });

    it("handleSubmit keeps the saved entry and its mood, a new one for each save, for the comfort reads offer", async () => {
      const createEntry = vi.fn().mockResolvedValueOnce({ success: true, entryId: 42 }).mockResolvedValueOnce({ success: false, error: "entrySaveFailed" });
      await createEntriesServiceMock({ createEntry });
      const { result } = renderHook(() =>
        useEntryForm({}, 1, mockOnSuccess),
      );
      expect(result.current.savedEntry).toBeNull();

      act(() => {
        result.current.setNewEntryText("A hard day");
        result.current.setTags(["days"]);
        result.current.setMood(1);
      });
      await act(async () => {
        await result.current.handleSubmit(mockEvent);
      });
      expect(result.current.savedEntry).toEqual({ id: 42, mood: 1, crisisSignal: false });

      // A save that fails leaves the last saved entry as it was
      const saved = result.current.savedEntry;
      act(() => {
        result.current.setNewEntryText("Another");
        result.current.setTags(["days"]);
      });
      await act(async () => {
        await result.current.handleSubmit(mockEvent);
      });
      expect(result.current.savedEntry).toBe(saved);
    });

    it("handleSubmit marks a saved entry whose title or text carries a sign of crisis, for the support card", async () => {
      const createEntry = vi.fn().mockResolvedValue({ success: true, entryId: 43 });
      await createEntriesServiceMock({ createEntry });
      const { result } = renderHook(() =>
        useEntryForm({}, 1, mockOnSuccess),
      );

      act(() => {
        result.current.setTitle("Je n'ai plus envie de vivre");
        result.current.setNewEntryText("Une longue nuit.");
        result.current.setTags(["days"]);
      });
      await act(async () => {
        await result.current.handleSubmit(mockEvent);
      });
      expect(result.current.savedEntry).toEqual({ id: 43, mood: null, crisisSignal: true });
    });

    it("handleSubmit sends no title or time when they are left empty", async () => {
      const createEntry = vi.fn().mockResolvedValue({ success: true, entryId: 42 });
      await createEntriesServiceMock({ createEntry });
      const { result } = renderHook(() =>
        useEntryForm({}, 1, mockOnSuccess),
      );

      act(() => {
        result.current.setNewEntryText("Test entry");
        result.current.setTags(["tag1"]);
        result.current.setTitle("   ");
      });
      await act(async () => {
        await result.current.handleSubmit(mockEvent);
      });

      expect(createEntry).toHaveBeenCalledWith(expect.objectContaining({ title: null, timeOfDay: null }));
    });

    it("handleSubmit uploads pending files and links unattached uploads after save", async () => {
      await createEntriesServiceMock({
        createEntry: vi.fn().mockResolvedValue({ success: true, entryId: 42 }),
      });
      const { createAttachmentsService } = await import("../services/api");
      const uploadAttachment = vi
        .fn()
        .mockResolvedValueOnce({ id: 201 })
        .mockResolvedValueOnce({ id: 202 });
      const linkAttachment = vi.fn().mockResolvedValue(true);
      const deleteAttachment = vi.fn().mockResolvedValue(true);
      vi.mocked(createAttachmentsService).mockReturnValue({
        uploadAttachment,
        linkAttachment,
        deleteAttachment,
        transcribeAttachment: vi.fn(),
        downloadAttachment: vi.fn(),
        storeTranscript: vi.fn(),
      });

      const { result } = renderHook(() =>
        useEntryForm(
          {},
          1,
          mockOnSuccess,
        ),
      );
      const pendingFileA = new File(["a"], "first.txt");
      const pendingFileB = new File(["b"], "second.txt");

      act(() => {
        result.current.setNewEntryText("Test entry");
        result.current.setTags(["tag1"]);
        result.current.addPendingFile(pendingFileA);
        result.current.addPendingFile(pendingFileB);
        result.current.removePendingFile(0);
        result.current.addPendingFile(pendingFileA);
      });

      act(() => {
        result.current.uploadedAttachments.push({
          id: 99,
          entry_id: null,
        } as never);
      });

      await act(async () => {
        await result.current.handleSubmit(mockEvent);
      });

      expect(uploadAttachment).toHaveBeenCalledTimes(2);
      expect(linkAttachment).toHaveBeenCalledWith(99, 42);
    });

    it("handleSubmit sets error on failure", async () => {
      await createEntriesServiceMock({
        createEntry: vi.fn().mockResolvedValue({ success: false }),
      });
      const { result } = renderHook(() =>
        useEntryForm(
          {},
          1,
          mockOnSuccess,
        ),
      );

      act(() => {
        result.current.setNewEntryText("Test entry");
        result.current.setTags(["tag1"]);
      });

      await act(async () => {
        await result.current.handleSubmit(mockEvent);
      });

      expect(result.current.formError).toBe(
        "entrySaveFailed",
      );
    });
  });
});
