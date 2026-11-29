import { describe, it, expect, vi, beforeEach } from "vitest";
import { act } from "@testing-library/react";
import { renderHook } from "./hookTestUtils";
import { useEntryEdit, useEntryForm } from "./useEntryActions";
import { createEntriesServiceMock, notifier } from "./useEntryActions.test-helpers";
import { composerDraftSyncMock } from "../components/ComposerDraft/composerDraft.test-helpers";

vi.mock("../contexts/AuthContext", async () => (await import("./useEntryActions.test-helpers")).authContextMock());
vi.mock("../services/api", async () => (await import("./useEntryActions.test-helpers")).apiModuleMock());
vi.mock("../components/ComposerDraft/useComposerDraftSync", () => ({ useComposerDraftSync: () => composerDraftSyncMock() }));

const submit = { preventDefault: vi.fn() };
const family = { readerIds: [2], listIds: [5] };

describe("entries shared with selected people in the composer and the editor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("saves a new entry with the people chosen, then forgets them", async () => {
    const createEntry = vi.fn().mockResolvedValue({ success: true, entryId: 9 });
    await createEntriesServiceMock({ createEntry });
    const { result } = renderHook(() => useEntryForm({ defaultVisibility: "private" }, 1, vi.fn()));
    act(() => {
      result.current.setNewEntryText("For the family");
      result.current.setTags(["home"]);
      result.current.setAudience(family);
      result.current.setVisibility("selected");
    });

    await act(async () => { await result.current.handleSubmit(submit); });

    expect(createEntry).toHaveBeenCalledWith(expect.objectContaining({ visibility: "selected", audience: family }));
    expect(result.current.audience).toBeNull();
  });

  it("sends no audience for an entry not shared with selected people", async () => {
    const createEntry = vi.fn().mockResolvedValue({ success: true, entryId: 9 });
    await createEntriesServiceMock({ createEntry });
    const { result } = renderHook(() => useEntryForm({ defaultVisibility: "private" }, 1, vi.fn()));
    act(() => {
      result.current.setNewEntryText("Mine");
      result.current.setTags(["home"]);
      result.current.setAudience(family);
      result.current.setVisibility("public");
    });

    await act(async () => { await result.current.handleSubmit(submit); });

    expect(createEntry.mock.calls[0]?.[0]).not.toHaveProperty("audience");
  });

  it("saves an edit with new readers, or keeps those the entry has, and forgets them on cancel", async () => {
    const updateEntry = vi.fn().mockResolvedValue(true);
    await createEntriesServiceMock({ updateEntry });
    const { result } = renderHook(() => useEntryEdit({ autoTagMaxTags: "0" }, vi.fn(), notifier));
    const entry = { id: 1, content: "Shared", tags: ["home"], date: "2024-01-15", visibility: "selected" as const, index: 1 };

    act(() => result.current.handleEdit(entry));
    expect(result.current.editVisibility).toBe("selected");
    expect(result.current.editAudience).toBeNull();
    await act(async () => { await result.current.handleSaveEdit(); });
    expect(updateEntry.mock.calls[0]?.[1]).not.toHaveProperty("audience");

    act(() => {
      result.current.handleEdit(entry);
      result.current.setEditAudience(family);
    });
    await act(async () => { await result.current.handleSaveEdit(); });
    expect(updateEntry).toHaveBeenLastCalledWith(1, expect.objectContaining({ visibility: "selected", audience: family }));

    act(() => {
      result.current.handleEdit(entry);
      result.current.setEditAudience(family);
      result.current.handleCancelEdit();
    });
    expect(result.current.editAudience).toBeNull();
  });
});
