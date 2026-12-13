import { useState, type FormEvent } from 'react';
import { Lock, Eye, EyeOff, AlertCircle, ShieldAlert } from 'lucide-react';
import { isCustomAdminPasswordConfigured, verifyAdminPassword } from '../lib/auth';

interface AdminLoginProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export function AdminLogin({ onSuccess, onCancel }: AdminLoginProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const customConfigured = isCustomAdminPasswordConfigured();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError('Masukkan password admin terlebih dahulu.');
      return;
    }

    setChecking(true);
    setError(null);
    try {
      const ok = await verifyAdminPassword(password);
      if (ok) {
        onSuccess();
      } else {
        setError('Password tidak sesuai. Silakan periksa kembali.');
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-6 sm:py-12">
      <div className="bg-white rounded-2xl border border-rose-100 p-6 sm:p-8 shadow-[0_10px_36px_-12px_rgba(225,29,72,0.12)] space-y-6">
        <div className="space-y-2 text-center">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-display font-bold text-2xl text-[#2D1A22]">
            Akses Admin
          </h1>
          <p className="text-sm text-[#6B4A57]">
            Masuk untuk mengelola data departemen, anggota, serta melihat rekapitulasi evaluasi
            anonim.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="admin-password" className="block text-sm font-medium text-[#2D1A22]">
              Password Admin
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Masukkan password admin"
                autoComplete="current-password"
                className="w-full min-h-[44px] rounded-xl border border-rose-200 bg-[#FFF9FA] pl-4 pr-11 py-2.5 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#7E5A68] hover:text-rose-700 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs sm:text-sm text-red-900 flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="w-full sm:w-1/3 min-h-[44px] rounded-xl text-sm font-medium text-[#5C3D49] bg-white hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={checking}
              className="w-full sm:w-2/3 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-60"
            >
              {checking ? 'Memverifikasi...' : 'Masuk ke Dashboard'}
            </button>
          </div>
        </form>

        {!customConfigured && (
          <div className="bg-amber-50/90 border border-amber-200 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-amber-950 leading-relaxed">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <span className="font-semibold">Catatan Keamanan Produksi:</span> Password default
              awal adalah <code className="font-mono font-semibold">adminpaud2025</code>. Segera
              atur variabel <code className="font-mono font-semibold">VITE_ADMIN_PASSWORD</code> di
              Vercel Environment Variables sebelum dibagikan ke publik.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
