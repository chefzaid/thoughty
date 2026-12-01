import { requestJson, type AuthFetchFunction, type ServiceResult } from './base';
import type { components } from '../../generated/openapi';

/** A diary another writer shared with the reader, who writes in it as a co-writer. */
export type SharedDiary = components['schemas']['SharedDiaryDto'];
export type DiaryMember = components['schemas']['DiaryMemberDto'];
export type DiaryMembers = components['schemas']['DiaryMembersResponseDto'];
export type DiaryInvite = components['schemas']['DiaryInviteDto'];
export type DiaryInvites = components['schemas']['DiaryInvitesResponseDto'];

/**
 * Shared diaries (`/api/diaries/{id}/members`, `/api/diary-invites`): the diaries shared with the reader, a diary's
 * members, inviting a mutual follower, cancelling an invite or removing a member, leaving, and answering an invite.
 * Errors are translation keys, or the API's coded reason.
 */
export const createSharedDiariesService = (authFetch: AuthFetchFunction) => ({
  sharedWithMe(): Promise<ServiceResult<SharedDiary[]>> {
    return requestJson(authFetch('/api/diaries/shared'), 'sharedDiariesLoadError');
  },

  members(diaryId: number): Promise<ServiceResult<DiaryMembers>> {
    return requestJson(authFetch(`/api/diaries/${diaryId}/members`), 'sharedDiariesLoadError');
  },

  invite(diaryId: number, userId: number): Promise<ServiceResult<DiaryMembers>> {
    return requestJson(authFetch(`/api/diaries/${diaryId}/members/${userId}`, { method: 'PUT' }), 'sharedDiaryInviteError');
  },

  /** Cancels an invite, or removes a co-writer. */
  remove(diaryId: number, userId: number): Promise<ServiceResult<DiaryMembers>> {
    return requestJson(authFetch(`/api/diaries/${diaryId}/members/${userId}`, { method: 'DELETE' }), 'sharedDiaryRemoveError');
  },

  leave(diaryId: number): Promise<ServiceResult<{ success: boolean }>> {
    return requestJson(authFetch(`/api/diaries/${diaryId}/membership`, { method: 'DELETE' }), 'sharedDiaryLeaveError');
  },

  invites(): Promise<ServiceResult<DiaryInvites>> {
    return requestJson(authFetch('/api/diary-invites'), 'sharedDiariesLoadError');
  },

  accept(diaryId: number): Promise<ServiceResult<SharedDiary>> {
    return requestJson(authFetch(`/api/diary-invites/${diaryId}/accept`, { method: 'POST' }), 'sharedDiaryAnswerError');
  },

  decline(diaryId: number): Promise<ServiceResult<{ success: boolean }>> {
    return requestJson(authFetch(`/api/diary-invites/${diaryId}`, { method: 'DELETE' }), 'sharedDiaryAnswerError');
  },

  /** The entries the reader wrote in a diary, as a JSON export named after their day `today`; null when it failed. */
  async exportMine(diaryId: number, today: string): Promise<{ blob: Blob; filename: string } | null> {
    try {
      const params = new URLSearchParams({ diaryId: String(diaryId), format: 'json', today });
      const response = await authFetch(`/api/io/export?${params}`);
      if (!response.ok) return null;
      const filename = response.headers.get('Content-Disposition')?.split('filename=')[1]?.replaceAll('"', '')
        || `thoughty_export_${today}.json`;
      return { blob: await response.blob(), filename };
    } catch (error) {
      console.error('sharedDiaryExportError:', error);
      return null;
    }
  },
});

export type SharedDiariesService = ReturnType<typeof createSharedDiariesService>;
