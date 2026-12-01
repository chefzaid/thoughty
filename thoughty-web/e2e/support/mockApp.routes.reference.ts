import {
  buildStats,
  sortEntries,
  unique,
  type MockEntry,
} from './mockApp.shared';
import { fulfillJson, refusedForDiary, sortStrings, toEntryResponse, type RouteContext } from './mockApp.route-utils';
import { isMockSealed, mockOpenedCapsules } from './mockApp.routes.time-capsules';
import { mockDueRereads } from './mockApp.routes.reread-reminders';
import { mockPersonDates } from './mockApp.person-dates';
import { mockReachOuts } from './mockApp.reach-outs';
import { mockCurrentDate, mockOnThisDay } from './mockApp.on-this-day';
import { buildMockGoals } from './mockApp.goals';
import { buildMockStreak } from './mockApp.streak';
import { getFilteredEntries } from './mockApp.routes.entries';
import { isOwnEntry, ownEntries, ownEntry } from './mockApp.social-shared';
import { isSharedWithReader, mockEntryAuthor, mockStatsWriters, readableEntries, sharedAuthorOf } from './mockApp.routes.shared-diaries';

function getAiFixPrefix(mode?: string): string {
  if (mode === 'rewrite') {
    return 'Rewritten';
  }
  if (mode === 'polish') {
    return 'Polished';
  }
  return 'Corrected';
}

async function handleStatsAndAiRoutes(context: RouteContext): Promise<boolean> {
  const { route, request, pathname, searchParams, state } = context;
  if (pathname === '/api/stats') {
    const diaryId = searchParams.get('diaryId');
    // A shared diary picked counts every member's entries the reader may reach, with each writer's share (ADR 0026)
    const shared = diaryId !== null && isSharedWithReader(state, Number(diaryId));
    const filteredEntries = diaryId
      ? (shared ? readableEntries(state, Number(diaryId)) : ownEntries(state)).filter((entry) => String(entry.diaryId ?? 1) === diaryId)
      : ownEntries(state);

    const today = searchParams.get('today') ?? new Date().toISOString().slice(0, 10);
    await fulfillJson(route, {
      ...buildStats(filteredEntries, searchParams.get('timeZone') ?? undefined, today),
      goals: buildMockGoals(ownEntries(state), state.diaries, diaryId ? Number(diaryId) : null, today),
      ...(shared ? { writers: mockStatsWriters(state, filteredEntries) } : {}),
    });
    return true;
  }

  if (pathname === '/api/stats/streak') {
    const diaryId = searchParams.get('diaryId');
    const today = searchParams.get('today') ?? new Date().toISOString().slice(0, 10);
    await fulfillJson(route, buildMockStreak(ownEntries(state), diaryId ? Number(diaryId) : null, today));
    return true;
  }

  if (pathname === '/api/stats/personality-analysis') {
    const payload = request.postDataJSON() as {
      diaryId?: number;
      fromDate?: string;
      toDate?: string;
    };
    state.lastPersonalityAnalysisPayload = payload;
    await fulfillJson(route, {
      analysis: {
        traits: [
          {
            label: 'Reflective planning',
            score: 82,
            evidence: 'Planning and reflection vocabulary recur across the selected entries.',
          },
          {
            label: 'Practical focus',
            score: 74,
            evidence: 'Action-oriented words appear alongside recurring work subjects.',
          },
        ],
        summary: 'The selected writing suggests a reflective and practical approach to decisions.',
        analyzedEntries: 2,
        analyzedWords: 14,
        fromDate: payload.fromDate || '2024-04-18',
        toDate: payload.toDate || '2024-04-19',
      },
    });
    return true;
  }

  if (pathname === '/api/ai/suggest-tags') {
    const payload = request.postDataJSON() as { diaryId?: number; aiConsent?: boolean };
    state.lastAiSuggestionPayload = payload;
    if (await refusedForDiary(context, payload.diaryId, payload.aiConsent)) {
      return true;
    }
    await fulfillJson(route, { tags: ['focus', 'writing', 'self-awareness'] });
    return true;
  }

  if (pathname === '/api/ai/fix-writing') {
    const payload = request.postDataJSON() as { content: string; mode?: string; diaryId?: number; aiConsent?: boolean };
    state.lastAiFixPayload = payload;
    if (await refusedForDiary(context, payload.diaryId, payload.aiConsent)) {
      return true;
    }
    await fulfillJson(route, { content: `${getAiFixPrefix(payload.mode)}: ${payload.content}` });
    return true;
  }

  if (pathname === '/api/ai/summarize') {
    const payload = request.postDataJSON() as { entryId: number; aiConsent?: boolean };
    state.lastAiSummaryPayload = payload;
    const entry = ownEntry(state, payload.entryId);
    if (await refusedForDiary(context, entry ? entry.diaryId ?? 1 : null, payload.aiConsent)) {
      return true;
    }
    await fulfillJson(route, {
      summary: 'A focused reflection led to a clear decision while leaving names private.',
    });
    return true;
  }

  if (pathname === '/api/ai/inspiration') {
    state.lastAiInspirationPayload = request.postDataJSON();
    await fulfillJson(route, {
      question: 'What does protecting your focus ask you to give up at work?',
    });
    return true;
  }

  if (pathname === '/api/ai/duplicates') {
    const payload = request.postDataJSON() as { diaryId?: number };
    state.lastAiDuplicatePayload = payload;
    const entries = payload.diaryId == null
      ? ownEntries(state)
      : ownEntries(state).filter((entry) => (entry.diaryId ?? 1) === payload.diaryId);
    const matches = entries.slice(0, 2);

    await fulfillJson(route, {
      analyzedEntries: entries.length,
      totalEntries: entries.length,
      truncated: false,
      groups: matches.length < 2 ? [] : [{
        confidence: 94,
        reason: 'Both entries reach the same decision about protecting focus time.',
        entries: matches.map((entry) => ({
          id: entry.id,
          date: entry.date,
          index: entry.index,
          diaryId: entry.diaryId ?? 1,
          content: entry.content,
          tags: entry.tags,
        })),
      }],
    });
    return true;
  }

  if (pathname === '/api/ai/semantic-search') {
    const payload = request.postDataJSON() as { query: string; diaryId?: number };
    state.lastAiSemanticSearchPayload = payload;
    const scoped = payload.diaryId == null
      ? ownEntries(state)
      : ownEntries(state).filter((entry) => (entry.diaryId ?? 1) === payload.diaryId);
    const entries = scoped.filter((entry) => entry.tags.includes('semantic-match'));

    await fulfillJson(route, {
      analyzedEntries: scoped.length,
      totalEntries: scoped.length,
      truncated: false,
      matches: entries.map((entry, index) => ({
        entryId: entry.id,
        score: Math.max(0.5, 0.95 - index * 0.1),
      })),
    });
    return true;
  }

  if (pathname === '/api/ai/chat') {
    const payload = request.postDataJSON() as { entryId: number; aiConsent?: boolean };
    state.lastAiChatPayload = payload;
    const entry = ownEntry(state, payload.entryId);
    if (await refusedForDiary(context, entry ? entry.diaryId ?? 1 : null, payload.aiConsent)) {
      return true;
    }
    await fulfillJson(route, { reply: 'This entry reflects a thoughtful focus on the day.' });
    return true;
  }

  if (pathname === '/api/ai/journal-retag/preview') {
    const entries = ownEntries(state);
    await fulfillJson(route, {
      analyzedEntries: entries.length,
      totalEntries: entries.length,
      truncated: false,
      themes: ['growth', 'work'],
      entries: entries.map((entry, index) => ({
        id: entry.id,
        date: entry.date,
        index: entry.index,
        currentTags: entry.tags,
        suggestedTags: index === 0 ? ['growth'] : ['work'],
      })),
    });
    return true;
  }

  if (pathname === '/api/ai/journal-retag/apply') {
    const payload = request.postDataJSON() as {
      mode: 'add' | 'replace';
      assignments: Array<{ entryId: number; tags: string[] }>;
    };
    state.lastAiJournalRetagPayload = payload;
    const assignments = new Map(payload.assignments.map((item) => [item.entryId, item.tags]));
    state.entries = state.entries.map((entry) => {
      const tags = assignments.get(entry.id);
      if (!tags || !isOwnEntry(entry, state)) return entry;
      return {
        ...entry,
        tags: payload.mode === 'add' ? unique([...entry.tags, ...tags]) : tags,
      };
    });
    await fulfillJson(route, {
      success: true,
      affectedEntries: payload.assignments.length,
    });
    return true;
  }

  const aiHistoryMatch = /^\/api\/ai\/history\/(\d+)$/.exec(pathname);
  if (aiHistoryMatch) {
    await fulfillJson(route, {
      entryId: Number(aiHistoryMatch[1]),
      messages: [{ role: 'assistant', content: 'Previously saved reflection prompt.' }],
    });
    return true;
  }

  return false;
}

async function handleEntryReferenceRoutes({ route, pathname, searchParams, state }: RouteContext): Promise<boolean> {
  if (pathname === '/api/entries/dates') {
    await fulfillJson(route, { dates: sortStrings(unique(readableEntries(state).map((entry) => entry.date))) });
    return true;
  }

  if (pathname === '/api/entries/first') {
    const years = unique(readableEntries(state).map((entry) => Number(entry.date.slice(0, 4)))).sort(
      (left, right) => left - right,
    );
    // Each month with entries as YYYY-MM, newest first, as the API lists them
    const months = sortStrings(unique(readableEntries(state).map((entry) => entry.date.slice(0, 7)))).reverse();

    // The first entry, oldest first, of the year and month asked for among the journal filters
    const year = searchParams.get('year');
    const month = searchParams.get('month');
    const prefix = year ? `${year}-${month ? month.padStart(2, '0') : ''}` : '';
    const { filtered } = getFilteredEntries(state, searchParams);
    const first = year ? [...sortEntries(filtered)].reverse().find((entry) => entry.date.startsWith(prefix)) : undefined;
    await fulfillJson(route, first
      ? { found: true, entryId: first.id, years, months }
      : { found: false, years, months });
    return true;
  }

  if (pathname === '/api/entries/by-date') {
    const entryId = Number(searchParams.get('id') || '0');
    const date = searchParams.get('date');
    const entryIndex = Number(searchParams.get('index') || '0');
    // Each writer numbers their own entries: the date and number name `author`'s (another member's), else the reader's
    const author = searchParams.get('author');
    const sortedEntries = sortEntries(readableEntries(state));
    const matchedEntry =
      entryId > 0
        ? sortedEntries.find((entry) => entry.id === entryId)
        : sortedEntries.find((entry) => entry.date === date && entry.index === entryIndex
          && (author ? mockEntryAuthor(state, entry).username === author : isOwnEntry(entry, state)));

    if (!matchedEntry) {
      await fulfillJson(route, { found: false, error: 'Entry not found' });
      return true;
    }

    await fulfillJson(route, {
      found: true,
      entry: { ...toEntryResponse(matchedEntry, state), ...sharedAuthorOf(state, matchedEntry) },
      entryId: matchedEntry.id,
    });
    return true;
  }

  if (pathname === '/api/entries/highlights' || pathname === '/api/highlights') {
    const diaryId = searchParams.get('diaryId');
    const inDiary = (entry: MockEntry) => !diaryId || String(entry.diaryId ?? 1) === diaryId;
    const scopedEntries = ownEntries(state).filter(inDiary);
    // The random entry and On This Day read the diaries shared with the writer too, each saying who wrote it
    const readable = readableEntries(state, Number(diaryId) || null).filter(inDiary);
    const sorted = sortEntries(readable.filter((entry) => !isMockSealed(entry)));
    const randomEntry = sorted[0] ?? null;
    // The writer's day the app sends, else the UTC day, as the API reads it
    const today = searchParams.get('today') ?? new Date().toISOString().slice(0, 10);

    await fulfillJson(route, {
      randomEntry: randomEntry ? { ...toEntryResponse(randomEntry, state), ...sharedAuthorOf(state, randomEntry) } : null,
      onThisDay: mockOnThisDay(readable, today, state),
      currentDate: mockCurrentDate(today),
      openedCapsules: mockOpenedCapsules(scopedEntries, state),
      rereadReminders: mockDueRereads(scopedEntries, today, state),
      // People are the writer's, not a diary's
      personDates: mockPersonDates(state, today),
      reachOuts: mockReachOuts(state, today),
    });
    return true;
  }

  return false;
}

export async function handleReferenceRoutes(context: RouteContext): Promise<boolean> {
  if (await handleStatsAndAiRoutes(context)) {
    return true;
  }

  if (await handleEntryReferenceRoutes(context)) {
    return true;
  }

  return false;
}
