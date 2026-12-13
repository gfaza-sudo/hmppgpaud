import { createClient, type PostgrestError } from '@supabase/supabase-js';
import type { SupabaseConnectionStatus } from '../types';

const DEFAULT_SUPABASE_URL = 'https://rtgexikxasngvtqwwisl.supabase.co';
const DEFAULT_SUPABASE_KEY = 'sb_publishable_81wReQ_JN9LjldkUGhcnUA_BeKqAt6F';

const env = import.meta.env as Record<string, string | undefined>;

export const SUPABASE_URL =
  env.VITE_SUPABASE_URL ||
  env.NEXT_PUBLIC_SUPABASE_URL ||
  DEFAULT_SUPABASE_URL;

export const SUPABASE_KEY =
  env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  env.VITE_SUPABASE_ANON_KEY ||
  env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  DEFAULT_SUPABASE_KEY;

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

export function extractSupabaseErrorMessage(error: unknown): string {
  if (!error) return 'Terjadi kesalahan tidak diketahui.';
  if (error instanceof Error) return error.message;
  const obj = error as { message?: string; details?: string; hint?: string };
  return obj.message || obj.details || obj.hint || String(error);
}

export function diagnoseSupabaseError(error: PostgrestError | Error | unknown): SupabaseConnectionStatus {
  if (!error) {
    return {
      status: 'connected',
      message: 'Terhubung ke Supabase.',
    };
  }

  const errObj = error as { code?: string; message?: string; details?: string; hint?: string; status?: number };
  const code = errObj.code || '';
  const msg = (errObj.message || String(error)).toLowerCase();

  if (
    msg.includes('invalid api key') ||
    msg.includes('jwt') ||
    errObj.status === 401
  ) {
    return {
      status: 'error',
      message: 'API Key Supabase tidak valid atau ditolak.',
      detail:
        'Periksa kembali VITE_SUPABASE_PUBLISHABLE_KEY / VITE_SUPABASE_ANON_KEY agar sesuai dengan proyek Supabase Anda.',
    };
  }

  if (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table') ||
    msg.includes('relation')
  ) {
    return {
      status: 'missing_tables',
      message: 'Tabel database di Supabase belum dibuat.',
      detail:
        'Koneksi API Key Supabase berhasil, namun tabel database (departments, members, department_evaluations, personal_evaluations, app_settings) belum dibuat. Jalankan SQL Schema di Supabase SQL Editor.',
    };
  }

  if (code === '42501' || msg.includes('row-level security') || msg.includes('permission denied')) {
    return {
      status: 'rls_error',
      message: 'Akses ditolak oleh kebijakan RLS Supabase.',
      detail:
        'Pastikan kebijakan Row Level Security (RLS) telah mengizinkan operasi SELECT/INSERT/UPDATE/DELETE sesuai panduan SQL Schema.',
    };
  }

  return {
    status: 'error',
    message: 'Gagal terhubung ke database Supabase.',
    detail: extractSupabaseErrorMessage(error),
  };
}
