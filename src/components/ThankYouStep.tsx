import { useEffect, useState } from 'react';
import { HeartHandshake, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react';
import type { AppSettings } from '../types';
import { DEFAULT_THANKYOU_IMAGE_URL } from '../lib/settings';
import { ConfettiCelebration } from './ConfettiCelebration';

interface ThankYouStepProps {
  settings: AppSettings;
  departmentName: string;
  personalCount: number;
  onEvaluateAnother: () => void;
}

export function ThankYouStep({
  settings,
  departmentName,
  personalCount,
  onEvaluateAnother,
}: ThankYouStepProps) {
  const [imgError, setImgError] = useState(false);
  const [confettiBurst, setConfettiBurst] = useState(1);

  const thankyouImageSrc = settings.thankyou_image_url || DEFAULT_THANKYOU_IMAGE_URL;

  useEffect(() => {
    setImgError(false);
  }, [thankyouImageSrc]);

  return (
    <section className="bg-white rounded-2xl border border-rose-100 shadow-[0_10px_36px_-12px_rgba(225,29,72,0.12)] overflow-hidden">
      <ConfettiCelebration triggerKey={confettiBurst} />
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-center space-y-5">
          <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-rose-700">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Terkirim Secara 100% Anonim</span>
          </div>

          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#2D1A22] leading-tight text-balance">
            Terima Kasih atas Kontribusi Evaluasi Anda!
          </h1>

          <p className="text-[#5C3D49] text-base leading-relaxed">
            Seluruh penilaian dan pesan konstruktif Anda untuk{' '}
            <span className="font-semibold text-[#2D1A22]">{departmentName}</span> telah tersimpan
            aman di database tanpa menyimpan data identitas apa pun.
          </p>

          <div className="bg-rose-50/70 border border-rose-100 rounded-2xl p-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#5C3D49]">
            <span className="tabular-nums font-medium">1 Evaluasi Departemen Tersimpan</span>
            <span aria-hidden="true" className="text-rose-300">·</span>
            <span className="tabular-nums font-medium">
              {personalCount} Evaluasi Personal Tersimpan
            </span>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onEvaluateAnother}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Evaluasi Departemen Lain</span>
            </button>

            <button
              type="button"
              onClick={() => setConfettiBurst((prev) => prev + 1)}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-xl text-sm font-medium text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Rayakan Lagi</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 bg-rose-50/70 p-6 sm:p-8 flex items-center justify-center">
          {!imgError ? (
            <img
              src={thankyouImageSrc}
              alt={`Ilustrasi ucapan terima kasih ${settings.org_name}`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full max-w-md max-h-[340px] rounded-2xl object-cover shadow-sm"
            />
          ) : (
            <div className="w-full min-h-[240px] rounded-2xl bg-gradient-to-br from-rose-100 via-pink-50 to-amber-50 flex flex-col items-center justify-center p-8 text-center gap-3">
              <HeartHandshake className="w-12 h-12 text-rose-500" aria-hidden="true" />
              <p className="font-display font-bold text-xl text-rose-950">
                Suara Anda Sangat Berarti
              </p>
              <p className="text-sm text-rose-800 max-w-xs">
                {settings.org_name} Periode {settings.period}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
