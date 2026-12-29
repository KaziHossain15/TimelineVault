import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getSession, onAuthChange, signIn as apiSignIn, signOut as apiSignOut, type Session } from '../api/client';
import { PHRASE_SESSION_KEY } from '../lib/phrase';
import { writeFlag } from '../lib/session';

export type AuthState =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; session: Session }
  | { status: 'error'; message: string };

function fromSession(session: Session | null): AuthState {
  return session ? { status: 'signedIn', session } : { status: 'signedOut' };
}

export function useAuth() {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    getSession()
      .then((session) => active && setState(fromSession(session)))
      .catch((error: Error) => active && setState({ status: 'error', message: error.message }));
    const unsubscribe = onAuthChange((session) => {
      if (!active) return;
      setState((current) => {
        if (current.status === 'signedIn' && session && current.session.user.id === session.user.id) {
          return { status: 'signedIn', session };
        }
        return fromSession(session);
      });
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const session = await apiSignIn(email.trim(), password);
    setState({ status: 'signedIn', session });
  }, []);

  const signOut = useCallback(async () => {
    writeFlag(PHRASE_SESSION_KEY, false);
    try {
      await apiSignOut();
    } finally {
      queryClient.clear();
      setState({ status: 'signedOut' });
    }
  }, [queryClient]);

  return { state, signIn, signOut };
}
