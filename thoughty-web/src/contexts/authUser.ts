import { createContext, use } from 'react';

import type { User } from './authTypes';

/**
 * The signed-in writer alone, beside the auth context: what a component reads to know who is there without needing
 * the auth actions, so tests that stand in for the auth module still render it.
 */
export const AuthUserContext = createContext<User | null>(null);

/** The signed-in writer when the app knows one; null outside the auth provider or signed out. */
export function useOptionalAuthUser(): User | null {
  return use(AuthUserContext);
}
