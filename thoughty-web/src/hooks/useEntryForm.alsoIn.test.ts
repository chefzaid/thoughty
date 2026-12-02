import { describe, it, expect, vi, beforeEach } from "vitest";
import { act } from "@testing-library/react";
import { renderHook } from "./hookTestUtils";
import { useEntryForm } from "./useEntryActions";
import { createEntriesServiceMock } from "./useEntryActions.test-helpers";
import { composerDraftSyncMock } from "../components/ComposerDraft/composerDraft.test-helpers";

vi.mock("../contexts/AuthContext", async () => (await import("./useEntryActions.test-helpers")).authContextMock());
vi.mock("../services/api", async () => (await import("./useEntryActions.test-helpers")).apiModuleMock());
vi.mock("../components/ComposerDraft/useComposerDraftSync", () => ({ useComposerDraftSync: () => composerDraftSyncMock() }));

const submit = { preventDefault: vi.fn() };

/** The composer's other diaries for the new entry (ADR 0027). */
describe("useEntryForm with other diaries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("saves them with the entry, leaving out the diary it is written in, and forgets them once saved", async () => {
    const createEntry = vi.fn().mockResolvedValue({ success: true, entryId: 9 });
    await createEntriesServiceMock({ createEntry });
    const { result } = renderHook(() => useEntryForm({}, 1, vi.fn()));
    act(() => {
      result.current.setNewEntryText("The coast");
      result.current.setTags(["trip"]);
      result.current.setAlsoInDiaryIds([1, 4]);
    });
    await act(async () => { await result.current.handleSubmit(submit); });

    expect(createEntry).toHaveBeenCalledWith(expect.objectContaining({ diaryId: 1, alsoInDiaryIds: [4] }));
    expect(result.current.alsoInDiaryIds).toEqual([]);
  });
});
