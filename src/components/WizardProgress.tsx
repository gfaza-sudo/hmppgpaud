import { Check } from 'lucide-react';
import type { WizardStep } from '../types';

interface WizardProgressProps {
  currentStep: WizardStep;
  className?: string;
}

const STEPS: Array<{ id: WizardStep; number: number; label: string }> = [
  { id: 'landing', number: 1, label: 'Pilih Departemen' },
  { id: 'department-eval', number: 2, label: 'Evaluasi Departemen' },
  { id: 'personal-eval', number: 3, label: 'Evaluasi Personal' },
  { id: 'thank-you', number: 4, label: 'Selesai' },
];

export function WizardProgress({ currentStep, className = 'mb-6' }: WizardProgressProps) {
  const currentIndex = STEPS.findIndex((s) => s.id === currentStep);
  const progressPercent = ((currentIndex + 1) / STEPS.length) * 100;

  return (
    <div
      className={`bg-white rounded-2xl border border-rose-100 p-4 sm:p-5 shadow-[0_6px_24px_-8px_rgba(225,29,72,0.08)] ${className}`}
    >
      <div className="flex items-center justify-between gap-4 mb-3">
        <span className="text-xs sm:text-sm font-semibold text-rose-700 font-display">
          Tahap {currentIndex + 1} dari {STEPS.length}: {STEPS[currentIndex]?.label}
        </span>
        <span className="text-xs font-mono tabular-nums text-[#7E5A68]">
          {Math.round(progressPercent)}%
        </span>
      </div>

      {/* Smooth Progress Bar */}
      <div
        className="w-full h-2.5 bg-rose-100 rounded-full overflow-hidden mb-4"
        role="progressbar"
        aria-valuenow={progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progres pengisian evaluasi"
      >
        <div
          className="h-full bg-gradient-to-r from-rose-500 via-pink-500 to-rose-400 rounded-full origin-left transition-transform duration-300 ease-out"
          style={{ transform: `scaleX(${progressPercent / 100})` }}
        />
      </div>

      {/* Step Indicators */}
      <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
        {STEPS.map((step, index) => {
          const isCompleted = index < currentIndex;
          const isCurrent = index === currentIndex;

          return (
            <li
              key={step.id}
              className={`flex items-center gap-2 text-xs font-medium rounded-xl px-2.5 py-2 transition-colors ${
                isCurrent
                  ? 'bg-rose-50 text-rose-900 border border-rose-200'
                  : isCompleted
                    ? 'text-rose-700'
                    : 'text-[#8C6D79]'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono tabular-nums shrink-0 ${
                  isCompleted
                    ? 'bg-rose-500 text-white'
                    : isCurrent
                      ? 'bg-rose-600 text-white'
                      : 'bg-rose-100 text-rose-700'
                }`}
              >
                {isCompleted ? <Check className="w-3 h-3" aria-hidden="true" /> : step.number}
              </span>
              <span className="truncate">{step.label}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
