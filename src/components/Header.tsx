import { useState, useEffect } from 'react';
import { Lock, ArrowLeft, UserCheck } from 'lucide-react';
import type { AppSettings, AppView, LogoSize } from '../types';

interface HeaderProps {
  appView: AppView;
  settings: AppSettings;
  onNavigateAdmin: () => void;
  onNavigateMember: () => void;
  onNavigateHome: () => void;
}

const LOGO_SIZE_CLASSES: Record<LogoSize, string> = {
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-12 h-12',
};

const FALLBACK_TEXT_CLASSES: Record<LogoSize, string> = {
  sm: 'text-xs sm:text-sm',
  md: 'text-sm sm:text-base',
  lg: 'text-base sm:text-lg',
};

export function Header({
  appView,
  settings,
  onNavigateAdmin,
  onNavigateMember,
  onNavigateHome,
}: HeaderProps) {
  const [logoFailed, setLogoFailed] = useState(false);
  const [cabinetLogoFailed, setCabinetLogoFailed] = useState(false);

  useEffect(() => {
    setLogoFailed(false);
  }, [settings.logo_url]);

  useEffect(() => {
    setCabinetLogoFailed(false);
  }, [settings.cabinet_logo_url]);

  const showLogoImage = Boolean(settings.logo_url) && !logoFailed;
  const showCabinetLogo = Boolean(settings.cabinet_logo_url) && !cabinetLogoFailed;

  const { logo_order, logo_placement, logo_size } = settings.layout_settings;
  const sizeClass = LOGO_SIZE_CLASSES[logo_size] || LOGO_SIZE_CLASSES.sm;
  const fallbackTextClass = FALLBACK_TEXT_CLASSES[logo_size] || FALLBACK_TEXT_CLASSES.sm;

  const himpunanLogoNode = showLogoImage ? (
    <img
      key="himpunan-logo"
      src={settings.logo_url}
      alt={`Logo ${settings.org_name}`}
      referrerPolicy="no-referrer"
      onError={() => setLogoFailed(true)}
      className={`${sizeClass} rounded-xl object-contain bg-white border border-rose-100 p-0.5 shrink-0`}
    />
  ) : (
    <span
      key="himpunan-fallback"
      aria-hidden="true"
      className={`${sizeClass} rounded-xl bg-gradient-to-br from-rose-500 to-pink-400 flex items-center justify-center text-white font-display font-bold ${fallbackTextClass} shadow-sm shrink-0`}
    >
      HP
    </span>
  );

  const cabinetLogoNode = showCabinetLogo ? (
    <img
      key="cabinet-logo"
      src={settings.cabinet_logo_url}
      alt="Logo Kabinet"
      referrerPolicy="no-referrer"
      onError={() => setCabinetLogoFailed(true)}
      className={`${sizeClass} rounded-xl object-contain bg-white border border-rose-100 p-0.5 shrink-0`}
    />
  ) : null;

  const orderedLogos =
    logo_order === 'cabinet-first'
      ? [cabinetLogoNode, himpunanLogoNode].filter(Boolean)
      : [himpunanLogoNode, cabinetLogoNode].filter(Boolean);

  const orgNameNode = (
    <span className="flex flex-col min-w-0">
      <span className="font-display font-bold text-sm sm:text-lg tracking-tight text-[#2D1A22] leading-tight sm:whitespace-nowrap">
        {settings.org_name}
      </span>
      {settings.cabinet_name.trim() && (
        <span className="text-[11px] sm:text-xs font-semibold text-rose-700 leading-tight mt-0.5 truncate">
          {settings.cabinet_name}
        </span>
      )}
    </span>
  );

  return (
    <header className="sticky top-0 z-30 bg-[#FFF9FA]/92 backdrop-blur-md border-b border-rose-100/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 sm:py-2 sm:min-h-[64px] flex flex-col items-start gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
        {/* Zone 1: Brand wordmark + Himpunan & Cabinet Logos */}
        <button
          type="button"
          onClick={onNavigateHome}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded-lg py-0.5 min-w-0 max-w-full cursor-pointer"
        >
          {logo_placement === 'right' ? (
            <>
              {orgNameNode}
              <span className="inline-flex items-center gap-1.5 shrink-0">{orderedLogos}</span>
            </>
          ) : logo_placement === 'split' && orderedLogos.length > 1 ? (
            <>
              {orderedLogos[0]}
              {orgNameNode}
              {orderedLogos[1]}
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5 shrink-0">{orderedLogos}</span>
              {orgNameNode}
            </>
          )}
        </button>

        {/* Zone 2: Clean context label on desktop */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#6B4A57]">
          <span className="whitespace-nowrap shrink-0">
            Evaluasi Kinerja {settings.period}
          </span>
          <span aria-hidden="true" className="text-rose-200">·</span>
          <span className="whitespace-nowrap shrink-0">Evaluasi Konstruktif</span>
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
