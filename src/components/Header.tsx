import { useState, useEffect } from 'react';
import { Lock, ArrowLeft, UserCheck } from 'lucide-react';
import type { AppSettings, AppView } from '../types';

interface HeaderProps {
  appView: AppView;
  settings: AppSettings;
  onNavigateAdmin: () => void;
  onNavigateMember: () => void;
  onNavigateHome: () => void;
}

export function Header({
  appView,
  settings,
  onNavigateAdmin,
  onNavigateMember,
  onNavigateHome,
}: HeaderProps) {
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    setLogoFailed(false);
  }, [settings.logo_url]);

  const showLogoImage = Boolean(settings.logo_url) && !logoFailed;

  return (
    <header className="sticky top-0 z-30 bg-[#FFF9FA]/92 backdrop-blur-md border-b border-rose-100/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 sm:py-0 sm:h-16 flex flex-col items-start gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
        {/* Zone 1: Brand wordmark + logo */}
        <button
          type="button"
          onClick={onNavigateHome}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded-lg py-0.5 min-w-0 cursor-pointer"
        >
          {showLogoImage ? (
            <img
              src={settings.logo_url}
              alt={`Logo ${settings.org_name}`}
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
              className="w-8 h-8 rounded-xl object-contain bg-white border border-rose-100 p-0.5 shrink-0"
            />
          ) : (
            <span
              aria-hidden="true"
              className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 to-pink-400 flex items-center justify-center text-white font-display font-bold text-xs sm:text-sm shadow-sm shrink-0"
            >
              HP
            </span>
          )}
          <span className="font-display font-bold text-sm sm:text-lg tracking-tight text-[#2D1A22] leading-tight sm:whitespace-nowrap">
            {settings.org_name}
          </span>
        </button>

        {/* Zone 2: Clean context label on desktop */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#6B4A57]">
          <span className="whitespace-nowrap shrink-0">
            Evaluasi Kinerja {settings.period}
          </span>
          <span aria-hidden="true" className="text-rose-200">·</span>
          <span className="whitespace-nowrap shrink-0">100% Anonim</span>
        </nav>

        {/* Zone 3: Action buttons (left-aligned below on mobile, right corner on desktop) */}
        <div className="flex flex-wrap items-center justify-start gap-2 shrink-0">
          {appView === 'responder' ? (
            <>
              <button
                type="button"
                onClick={onNavigateMember}
                className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-medium text-[#2D1A22] bg-white hover:bg-rose-50 border border-rose-200 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5 text-rose-600 shrink-0" aria-hidden="true" />
                <span>Hasil Evaluasi</span>
              </button>
              <button
                type="button"
                onClick={onNavigateAdmin}
                className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-medium text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200/70 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Akses Admin</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-medium text-[#2D1A22] bg-white hover:bg-rose-50 border border-rose-200 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Kembali ke Evaluasi</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
