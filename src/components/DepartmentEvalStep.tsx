import { useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, AlertCircle, MessageSquareHeart } from 'lucide-react';
import type { Department, IndicatorMeta } from '../types';
import { StarRating } from './StarRating';

interface DepartmentEvalStepProps {
  department: Department;
  indicators: IndicatorMeta[];
  scoreLabels: Record<number, string>;
  onBack: () => void;
  onSubmitSuccess: (scores: Record<string, number>, feedback: string) => Promise<void>;
}

export function DepartmentEvalStep({
  department,
  indicators,
  scoreLabels,
  onBack,
  onSubmitSuccess,
}: DepartmentEvalStepProps) {
  const [scores, setScores] = useState<Record<string, number>>({
    score_proker: 0,
    score_coordination: 0,
    score_communication: 0,
    score_innovation: 0,
    score_impact: 0,
  });
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const feedbackRef = useRef<HTMLTextAreaElement | null>(null);

  const completedCount = indicators.filter((ind) => (scores[ind.key] || 0) > 0).length;
  const isStarsComplete = completedCount === indicators.length;
  const isFeedbackFilled = feedback.trim().length > 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isStarsComplete) {
      setErrorMsg(
        `Mohon berikan penilaian skala 1–5 untuk seluruh ${indicators.length} indikator departemen.`
      );
      return;
    }

    if (!isFeedbackFilled) {
      setErrorMsg(
        'Mohon isi kolom kritik, saran, dan apresiasi untuk departemen sebelum melanjutkan.'
      );
      feedbackRef.current?.focus();
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onSubmitSuccess(scores, feedback.trim());
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan evaluasi departemen. Silakan coba beberapa saat lagi.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="bg-white rounded-2xl border border-rose-100 p-6 sm:p-8 shadow-[0_6px_24px_-8px_rgba(225,29,72,0.08)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-rose-100">
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-rose-700">
              Evaluasi Kinerja Departemen
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#2D1A22]">
              {department.name}
            </h1>
            {department.description && (
              <p className="text-sm text-[#6B4A57] max-w-2xl leading-relaxed">
                {department.description}
              </p>
            )}
          </div>
          <div className="text-xs sm:text-sm font-mono tabular-nums text-[#7E5A68] shrink-0">
            {completedCount}/{indicators.length} Indikator Terisi
          </div>
        </div>

        {/* Indicators */}
        <div className="divide-y divide-rose-100/80">
          {indicators.map((indicator, idx) => (
            <div key={indicator.key} className="py-5 sm:py-6 space-y-2">
              <div className="space-y-1">
                <label className="block font-display font-semibold text-base sm:text-lg text-[#2D1A22]">
                  {idx + 1}. {indicator.label}
                </label>
                <p className="text-sm text-[#6B4A57]">{indicator.description}</p>
              </div>
              <StarRating
                id={`dept-${indicator.key}`}
                label={indicator.label}
                value={scores[indicator.key] || 0}
                scoreLabels={scoreLabels}
                onChange={(val) => {
                  setScores((prev) => ({ ...prev, [indicator.key]: val }));
                  if (errorMsg) setErrorMsg(null);
                }}
              />
            </div>
          ))}
        </div>

        {/* Mandatory Feedback */}
        <div className="pt-6 border-t border-rose-100 space-y-2.5">
          <label
            htmlFor="dept-feedback"
            className="flex flex-wrap items-center gap-2 font-display font-semibold text-base text-[#2D1A22]"
          >
            <MessageSquareHeart className="w-4 h-4 text-rose-600" aria-hidden="true" />
            <span>
              Kritik, Saran, dan Apresiasi untuk Departemen{' '}
              <span className="text-rose-600" aria-hidden="true">
                *
              </span>
            </span>
            <span className="text-xs font-medium text-rose-700">(Wajib diisi)</span>
          </label>
          <p className="text-xs sm:text-sm text-[#6B4A57]">
            Tulis kritik, saran, maupun apresiasi secara jujur dan membangun untuk perkembangan
            departemen.
          </p>
          <textarea
            ref={feedbackRef}
            id="dept-feedback"
            rows={4}
            required
            aria-required="true"
            value={feedback}
            onChange={(e) => {
              setFeedback(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Contoh: Program kerja sudah berjalan sangat seru dan bermanfaat. Ke depannya publikasi kegiatan bisa diinfokan lebih awal..."
            className="w-full rounded-xl border border-rose-200 bg-[#FFF9FA] px-4 py-3 text-sm text-[#2D1A22] placeholder:text-[#A38490] focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-400 transition-shadow"
          />
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-900 flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Actions */}
        <div className="mt-8 pt-6 border-t border-rose-100 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl text-sm font-medium text-[#5C3D49] bg-white hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Ganti Departemen</span>
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 shadow-sm transition-colors cursor-pointer disabled:opacity-60"
          >
            <span>{submitting ? 'Menyimpan Evaluasi...' : 'Lanjut ke Evaluasi Personal →'}</span>
            {!submitting && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
          </button>
        </div>
      </div>
    </form>
  );
}
