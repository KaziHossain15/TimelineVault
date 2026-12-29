import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { getConfig } from './config';
import type { Database } from './database.types';

export type { Session };

let client: SupabaseClient<Database> | null = null;

export function getSupabase(): SupabaseClient<Database> {
  if (!client) {
    const { supabaseUrl, supabaseAnonKey } = getConfig();
    client = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true },
    });
  }
  return client;
}

export function apiError(context: string, error: { message: string } | null | undefined): Error {
  return new Error(error?.message ? `${context}: ${error.message}` : context);
}

export async function getSession(): Promise<Session | null> {
  const { data, error } = await getSupabase().auth.getSession();
  if (error) throw apiError('Could not read session', error);
  return data.session;
}

export async function requireUserId(): Promise<string> {
  const session = await getSession();
  if (!session) throw new Error('You are signed out. Please sign in again.');
  return session.user.id;
}

export function onAuthChange(callback: (session: Session | null) => void): () => void {
  const { data } = getSupabase().auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
}

export async function signIn(email: string, password: string): Promise<Session> {
  const { data, error } = await getSupabase().auth.signInWithPassword({ email, password });
  if (error) throw apiError('Sign in failed', error);
  return data.session;
}

export async function signOut(): Promise<void> {
  const { error } = await getSupabase().auth.signOut();
  if (error) throw apiError('Sign out failed', error);
}
