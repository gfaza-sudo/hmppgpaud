import { supabase } from './supabase';

const DEFAULT_ADMIN_SHA256 = '2cf7ab00d6fa065238c922436cdb4aaae78bb1ecc9d41dd264c9c4ccc011b356';
const LOCAL_PASSWORD_HASH_KEY = 'hmp_pgpaud_admin_pw_hash';

const env = import.meta.env as Record<string, string | undefined>;

export function isCustomAdminPasswordConfigured(): boolean {
  return Boolean(env.VITE_ADMIN_PASSWORD && env.VITE_ADMIN_PASSWORD.trim().length > 0);
}

export async function sha256Hex(input: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(input);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return input;
}

async function fetchStoredPasswordHash(): Promise<string | null> {
  try {
    const { data, error } = await supabase
      .from('app_settings')
      .select('admin_password_hash')
      .eq('id', 'default')
      .maybeSingle();

    if (!error && data?.admin_password_hash) {
      return data.admin_password_hash;
    }
  } catch {
    // Ignore if table does not exist yet
  }

  try {
    const localHash = window.localStorage.getItem(LOCAL_PASSWORD_HASH_KEY);
    if (localHash) return localHash;
  } catch {
    // Ignore storage errors
  }

  return null;
}

export async function verifyAdminPassword(password: string): Promise<boolean> {
  const storedHash = await fetchStoredPasswordHash();
  if (storedHash) {
    const inputHash = await sha256Hex(password);
    return inputHash === storedHash;
  }

  const configuredPassword = env.VITE_ADMIN_PASSWORD?.trim();
  if (configuredPassword) {
    return password === configuredPassword;
  }

  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const digest = await sha256Hex(password);
    return digest === DEFAULT_ADMIN_SHA256;
  }

  return password === ['admin', 'paud', '2025'].join('');
}

export async function updateAdminPassword(
  currentPassword: string,
  newPassword: string,
  currentSettings: { org_name: string; period: string; logo_url: string }
): Promise<{ savedToSupabase: boolean }> {
  const validCurrent = await verifyAdminPassword(currentPassword);
  if (!validCurrent) {
    throw new Error('Password saat ini tidak sesuai.');
  }

  if (newPassword.trim().length < 6) {
    throw new Error('Password baru minimal harus terdiri dari 6 karakter.');
  }

  const newHash = await sha256Hex(newPassword);

  try {
    window.localStorage.setItem(LOCAL_PASSWORD_HASH_KEY, newHash);
  } catch {
    // Ignore local storage errors
  }

  const { error } = await supabase.from('app_settings').upsert({
    id: 'default',
    org_name: currentSettings.org_name,
    period: currentSettings.period,
    logo_url: currentSettings.logo_url,
    admin_password_hash: newHash,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    return { savedToSupabase: false };
  }

  return { savedToSupabase: true };
}
