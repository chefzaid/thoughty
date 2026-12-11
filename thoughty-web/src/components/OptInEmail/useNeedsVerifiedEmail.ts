import { useOptionalAuthUser } from '../../contexts/AuthContext';

/**
 * Whether the writer must verify (or first give) an email address before emails can reach them: the only reason an
 * email section explains. When it is the app that cannot send for a while, the writer is not told. Without a known
 * writer the section explains, as before.
 */
export function useNeedsVerifiedEmail(): boolean {
  const user = useOptionalAuthUser();
  return !user || user.emailMissing === true || user.emailVerified !== true;
}
