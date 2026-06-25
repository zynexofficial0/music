import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';

export interface AuthUser {
  id: string;
  email: string;
}

const LOCAL_USER_KEY = 'karsaaz_local_user';

// Mock local auth fallback when Supabase is not configured
function getLocalUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(LOCAL_USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

function setLocalUser(user: AuthUser | null) {
  if (typeof window === 'undefined') return;
  if (user) localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(LOCAL_USER_KEY);
}

export async function signUp(email: string, password: string): Promise<{ user: AuthUser | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    // mock: accept any email/password
    if (!email || !password) return { user: null, error: 'Email and password required' };
    const user = { id: `local-${btoa(email)}`, email };
    setLocalUser(user);
    return { user, error: null };
  }
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) return { user: null, error: error.message };
  const u = data.user;
  return { user: u ? { id: u.id, email: u.email || email } : null, error: null };
}

export async function signIn(email: string, password: string): Promise<{ user: AuthUser | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    if (!email || !password) return { user: null, error: 'Email and password required' };
    const user = { id: `local-${btoa(email)}`, email };
    setLocalUser(user);
    return { user, error: null };
  }
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { user: null, error: error.message };
  const u = data.user;
  return { user: u ? { id: u.id, email: u.email || email } : null, error: null };
}

export async function signOut(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
  }
  setLocalUser(null);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase.auth.getUser();
    const u = data.user;
    return u ? { id: u.id, email: u.email || '' } : null;
  }
  return getLocalUser();
}

export function onAuthChange(cb: (user: AuthUser | null) => void): () => void {
  if (isSupabaseConfigured && supabase) {
    const { data } = supabase.auth.onAuthStateChange(async () => {
      const user = await getCurrentUser();
      cb(user);
    });
    return () => data.subscription.unsubscribe();
  }
  // no-op for local
  return () => {};
}
