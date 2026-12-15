import { useEffect, useState } from 'react';
import { HeartHandshake, Home, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react';
import type { AppSettings, ImageFitMode, ImageFocusPosition } from '../types';
import { DEFAULT_THANKYOU_IMAGE_URL } from '../lib/settings';
import { ConfettiCelebration } from './ConfettiCelebration';

interface ThankYouStepProps {
  settings: AppSettings;
  departmentName: string;
  personalCount: number;
  evaluatedDeptCount: number;
  totalDeptCount: number;
  onBackToMainDashboard: () => void;
  onEvaluateAnother: () => void;
}

const IMAGE_FIT_CLASSES: Record<ImageFitMode, string> = {
  cover: 'object-cover',
  contain: 'object-contain bg-white/80',
};

const IMAGE_FOCUS_CLASSES: Record<ImageFocusPosition, string> = {
  center: 'object-center',
  top: 'object-top',
  bottom: 'object-bottom',
  left: 'object-left',
  right: 'object-right',
};

export function ThankYouStep({
  settings,
  departmentName,
  personalCount,
  evaluatedDeptCount,
  totalDeptCount,
  onBackToMainDashboard,
  onEvaluateAnother,
}: ThankYouStepProps) {
  const [imgError, setImgError] = useState(false);
  const [confettiBurst, setConfettiBurst] = useState(1);

  const thankyouImageSrc = settings.thankyou_image_url || DEFAULT_THANKYOU_IMAGE_URL;

  useEffect(() => {
    setImgError(false);
  }, [thankyouImageSrc]);

  const { thankyou_image_layout, thankyou_image_focus, thankyou_image_fit } =
    settings.layout_settings;
  const imageFitClass = IMAGE_FIT_CLASSES[thankyou_image_fit] || IMAGE_FIT_CLASSES.cover;
  const imageFocusClass =
    IMAGE_FOCUS_CLASSES[thankyou_image_focus] || IMAGE_FOCUS_CLASSES.center;
  const allDepartmentsCompleted =
    totalDeptCount > 0 && evaluatedDeptCount >= totalDeptCount;

  return (
    <section className="bg-white rounded-2xl border border-rose-100 shadow-[0_10px_36px_-12px_rgba(225,29,72,0.12)] overflow-hidden">
      <ConfettiCelebration triggerKey={confettiBurst} />
      <div
        className={`grid items-stretch ${
          thankyou_image_layout === 'top' ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
        }`}
      >
        <div
          className={`p-6 sm:p-10 flex flex-col justify-center space-y-5 ${
            thankyou_image_layout === 'top'
              ? 'order-2'
              : thankyou_image_layout === 'left'
                ? 'lg:col-span-6 lg:order-2'
                : 'lg:col-span-6 lg:order-1'
          }`}
        >
          <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-rose-700">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {allDepartmentsCompleted
                ? 'Seluruh Evaluasi Telah Selesai'
                : 'Evaluasi Berhasil Tersimpan'}
            </span>
          </div>

          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#2D1A22] leading-tight text-balance">
            Terima Kasih atas Kontribusi Evaluasi Anda!
          </h1>

          <p className="text-[#5C3D49] text-base leading-relaxed">
            Seluruh penilaian dan pesan konstruktif Anda untuk{' '}
            <span className="font-semibold text-[#2D1A22]">{departmentName}</span> telah tersimpan
            aman di database untuk evaluasi periode {settings.period}.
            {allDepartmentsCompleted && (
              <>
                {' '}
                Anda telah menyelesaikan evaluasi untuk seluruh{' '}
                <span className="font-semibold text-[#2D1A22] tabular-nums">
                  {totalDeptCount} departemen
                </span>
                .
              </>
            )}
          </p>

          <div className="bg-rose-50/70 border border-rose-100 rounded-2xl p-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#5C3D49]">
            <span className="tabular-nums font-medium">1 Evaluasi Departemen Tersimpan</span>
            <span aria-hidden="true" className="text-rose-300">·</span>
            <span className="tabular-nums font-medium">
              {personalCount} Evaluasi Personal Tertulis Tersimpan
            </span>
            {totalDeptCount > 0 && (
              <>
                <span aria-hidden="true" className="text-rose-300">·</span>
                <span className="tabular-nums font-medium text-rose-700">
                  {evaluatedDeptCount}/{totalDeptCount} Departemen Dinilai
                </span>
              </>
            )}
          </div>

          <div className="pt-2 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={onBackToMainDashboard}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 shadow-sm transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap text-center"
            >
              <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Kembali ke Dashboard Utama</span>
            </button>

            <button
              type="button"
              onClick={onEvaluateAnother}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl text-sm font-semibold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap text-center"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {allDepartmentsCompleted ? 'Nilai Ulang Departemen' : 'Evaluasi Departemen Lain'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setConfettiBurst((prev) => prev + 1)}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-xl text-sm font-medium text-[#5C3D49] bg-white hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer whitespace-normal sm:whitespace-nowrap text-center"
            >
              <Sparkles className="w-4 h-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>Rayakan Lagi</span>
            </button>
          </div>
        </div>

        <div
          className={`bg-rose-50/70 p-6 sm:p-8 flex items-center justify-center ${
            thankyou_image_layout === 'top'
              ? 'order-1'
              : thankyou_image_layout === 'left'
                ? 'lg:col-span-6 lg:order-1'
                : 'lg:col-span-6 lg:order-2'
          }`}
        >
          {!imgError ? (
            <img
              src={thankyouImageSrc}
              alt={`Ilustrasi ucapan terima kasih ${settings.org_name}`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className={`w-full max-w-md max-h-[340px] rounded-2xl shadow-sm ${imageFitClass} ${imageFocusClass}`}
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
