import type { MemberAccessRecord } from '../types';
import { sha256Hex } from './auth';
import { supabase } from './supabase';

function generateRandomSaltHex(byteLength = 16): string {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const bytes = new Uint8Array(byteLength);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export async function hashMemberPassword(password: string): Promise<string> {
  const salt = generateRandomSaltHex(16);
  const digest = await sha256Hex(`${salt}:${password}`);
  return `${salt}:${digest}`;
}

async function verifySaltedHash(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(':');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return false;
  }
  const [salt, expectedDigest] = parts;
  const actualDigest = await sha256Hex(`${salt}:${password}`);
  if (actualDigest.length !== expectedDigest.length) return false;
  let diff = 0;
  for (let i = 0; i < actualDigest.length; i++) {
    diff |= actualDigest.charCodeAt(i) ^ expectedDigest.charCodeAt(i);
  }
  return diff === 0;
}

export function isMemberAccessTableMissingError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string };
  const msg = (err.message || '').toLowerCase();
  return (
    err.code === '42P01' ||
    err.code === 'PGRST205' ||
    msg.includes('member_access') && (msg.includes('does not exist') || msg.includes('could not find'))
  );
}

export async function fetchMemberAccessList(): Promise<{
  records: MemberAccessRecord[];
  tableMissing: boolean;
  errorMessage?: string;
}> {
  const { data, error } = await supabase
    .from('member_access')
    .select('member_id, is_active, updated_at')
    .order('updated_at', { ascending: false });

  if (error) {
    return {
      records: [],
      tableMissing: isMemberAccessTableMissingError(error),
      errorMessage: error.message,
    };
  }

  return {
    records: (data || []) as MemberAccessRecord[],
    tableMissing: false,
  };
}

export async function upsertMemberAccess(
  memberId: string,
  password: string,
  isActive = true
): Promise<MemberAccessRecord> {
  if (password.trim().length < 6) {
    throw new Error('Password anggota minimal harus terdiri dari 6 karakter.');
  }

  const passwordHash = await hashMemberPassword(password);
  const updatedAt = new Date().toISOString();

  const { error } = await supabase.from('member_access').upsert({
    member_id: memberId,
    password_hash: passwordHash,
    is_active: isActive,
    updated_at: updatedAt,
  });

  if (error) {
    if (isMemberAccessTableMissingError(error)) {
      throw new Error(
        'Tabel member_access belum dibuat di Supabase. Jalankan SQL Tabel Akses Anggota di Supabase SQL Editor terlebih dahulu.'
      );
    }
    throw new Error(error.message || 'Gagal menyimpan akses anggota.');
  }

  return {
    member_id: memberId,
    is_active: isActive,
    updated_at: updatedAt,
  };
}

export async function upsertMemberAccessBulk(
  entries: Array<{ member_id: string; password: string; is_active: boolean }>
): Promise<MemberAccessRecord[]> {
  if (entries.length === 0) return [];

  for (const entry of entries) {
    if (entry.password.trim().length < 6) {
      throw new Error('Semua password anggota minimal harus terdiri dari 6 karakter.');
    }
  }

  const updatedAt = new Date().toISOString();
  const payloads = await Promise.all(
    entries.map(async (entry) => ({
      member_id: entry.member_id,
      password_hash: await hashMemberPassword(entry.password),
      is_active: entry.is_active,
      updated_at: updatedAt,
    }))
  );

  const { error } = await supabase.from('member_access').upsert(payloads);

  if (error) {
    if (isMemberAccessTableMissingError(error)) {
      throw new Error(
        'Tabel member_access belum dibuat di Supabase. Jalankan SQL Tabel Akses Anggota di Supabase SQL Editor terlebih dahulu.'
      );
    }
    throw new Error(error.message || 'Gagal mengimpor akses anggota secara massal.');
  }

  return payloads.map((p) => ({
    member_id: p.member_id,
    is_active: p.is_active,
    updated_at: p.updated_at,
  }));
}

export async function toggleMemberAccessStatus(
  memberId: string,
  isActive: boolean
): Promise<void> {
  const { error } = await supabase
    .from('member_access')
    .update({
      is_active: isActive,
      updated_at: new Date().toISOString(),
    })
    .eq('member_id', memberId);

  if (error) {
    throw new Error(error.message || 'Gagal mengubah status akses anggota.');
  }
}

export async function deleteMemberAccess(memberId: string): Promise<void> {
  const { error } = await supabase
    .from('member_access')
    .delete()
    .eq('member_id', memberId);

  if (error) {
    throw new Error(error.message || 'Gagal menghapus akses anggota.');
  }
}

export async function deleteAllMemberAccess(): Promise<void> {
  const { error } = await supabase
    .from('member_access')
    .delete()
    .neq('member_id', '__none__');

  if (error) {
    if (isMemberAccessTableMissingError(error)) {
      throw new Error(
        'Tabel member_access belum dibuat di Supabase. Jalankan SQL Tabel Akses Anggota terlebih dahulu.'
      );
    }
    throw new Error(error.message || 'Gagal menghapus seluruh data akses & password anggota.');
  }
}

export async function verifyMemberLogin(
  memberId: string,
  password: string
): Promise<{ ok: boolean; reason?: string }> {
  const { data, error } = await supabase
    .from('member_access')
    .select('member_id, password_hash, is_active')
    .eq('member_id', memberId)
    .maybeSingle();

  if (error) {
    if (isMemberAccessTableMissingError(error)) {
      return {
        ok: false,
        reason:
          'Tabel akses anggota (member_access) belum dibuat oleh Admin di database Supabase.',
      };
    }
    return {
      ok: false,
      reason: 'Gagal memverifikasi akses anggota ke database.',
    };
  }

  if (!data) {
    return {
      ok: false,
      reason: 'Anggota ini belum didaftarkan untuk mengakses dashboard penilaian.',
    };
  }

  if (!data.is_active) {
    return {
      ok: false,
      reason: 'Akses dashboard untuk akun anggota ini sedang dinonaktifkan oleh Admin.',
    };
  }

  const matched = await verifySaltedHash(password, data.password_hash);
  if (!matched) {
    return {
      ok: false,
      reason: 'Password tidak sesuai. Silakan periksa kembali atau hubungi Admin.',
    };
  }

  return { ok: true };
}

export function isResponderTrackingColumnMissingError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string };
  const msg = (err.message || '').toLowerCase();
  return (
    err.code === '42703' ||
    err.code === 'PGRST204' ||
    msg.includes('responder_member_id')
  );
}

export async function fetchResponderEvaluatedDeptIds(memberId: string): Promise<string[]> {
  try {
    const { data, error } = await supabase
      .from('department_evaluations')
      .select('department_id')
      .eq('responder_member_id', memberId);

    if (error || !data) {
      return [];
    }

    return Array.from(new Set(data.map((row) => row.department_id)));
  } catch {
    return [];
  }
}
