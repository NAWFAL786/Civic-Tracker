// supabaseClient.js: Shared Supabase client and friendly error helper.
// Reads ONLY VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY from environment variables.
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-supabase-anon-key')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// Turn raw Postgres / network errors into clear, beginner-friendly messages
export function getFriendlyError(error, context = '') {
  if (!error) return 'Something went wrong. Please try again.';
  const code = error.code || '';
  const msg = String(error.message || '');

  if (code === '42501') {
    if (context === 'claim') {
      return 'Your skills do not match this problem type, or you are not marked available.';
    }
    return 'Login needed or permission denied for this action.';
  }
  if (code === '23505') {
    if (context === 'vote') return 'You already voted on this issue.';
    if (context === 'abuse') return 'You already reported this issue.';
    if (context === 'claim') return 'You already offered help on this issue.';
    return 'This entry already exists.';
  }
  if (msg.includes('No nearby place found')) {
    return 'Pin a spot inside India.';
  }
  if (
    msg.toLowerCase().includes('failed to fetch') ||
    msg.toLowerCase().includes('network')
  ) {
    return 'Check your internet and try again.';
  }
  return msg || 'Something went wrong. Please try again.';
}
