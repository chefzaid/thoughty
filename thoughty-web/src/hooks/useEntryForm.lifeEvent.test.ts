import { describe, it, expect, vi, beforeEach } from "vitest";
import { act } from "@testing-library/react";
import { renderHook } from "./hookTestUtils";
import { useEntryForm } from "./useEntryActions";
import { createEntriesServiceMock } from "./useEntryActions.test-helpers";
import { composerDraftSyncMock } from "../components/ComposerDraft/composerDraft.test-helpers";
import { defaultTimeCapsule } from "../utils/timeCapsule";

vi.mock("../contexts/AuthContext", async () => (await import("./useEntryActions.test-helpers")).authContextMock());
vi.mock("../services/api", async () => (await import("./useEntryActions.test-helpers")).apiModuleMock());
vi.mock("../components/ComposerDraft/useComposerDraftSync", () => ({ useComposerDraftSync: () => composerDraftSyncMock() }));

const submit = { preventDefault: vi.fn() };

/** An entry written from the Achievement or Misfortune template (ADR 0029 › Life timeline, events and state spans). */
describe("useEntryForm with a life event", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("hands the mark on with the saved entry while Life tracking is on, and forgets it once saved", async () => {
    const createEntry = vi.fn().mockResolvedValue({ success: true, entryId: 9 });
    await createEntriesServiceMock({ createEntry });
    const { result } = renderHook(() => useEntryForm({ lifeTracking: true }, 1, vi.fn()));
    act(() => {
      result.current.setNewEntryText("Promoted");
      result.current.setTags(["achievement"]);
      result.current.setLifeEvent?.({ impact: 2, areaId: 3 });
    });
    await act(async () => { await result.current.handleSubmit(submit); });

    expect(result.current.savedEntry).toEqual({ id: 9, mood: null, lifeEvent: { impact: 2, areaId: 3 } });
    expect(result.current.lifeEvent).toBeNull();
  });

  it("offers no mark with Life tracking off, and none for a sealed time capsule", async () => {
    const createEntry = vi.fn().mockResolvedValue({ success: true, entryId: 10 });
    await createEntriesServiceMock({ createEntry });
    expect(renderHook(() => useEntryForm({}, 1, vi.fn())).result.current.setLifeEvent).toBeUndefined();

    const { result } = renderHook(() => useEntryForm({ lifeTracking: true }, 1, vi.fn()));
    act(() => {
      result.current.setNewEntryText("Dear future me");
      result.current.setTags(["future-self"]);
      result.current.setLifeEvent?.({ impact: 1, areaId: null });
      result.current.setTimeCapsule(defaultTimeCapsule(new Date(), 1));
    });
    await act(async () => { await result.current.handleSubmit(submit); });

    expect(result.current.savedEntry).toEqual({ id: 10, mood: null });
  });
});
