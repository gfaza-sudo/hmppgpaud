import { useState } from 'react';
import { Star } from 'lucide-react';
import { SCORE_LABELS } from '../lib/constants';

interface StarRatingProps {
  id: string;
  value: number;
  onChange: (score: number) => void;
  label: string;
  scoreLabels?: Record<number, string>;
}

export function StarRating({
  id,
  value,
  onChange,
  label,
  scoreLabels = SCORE_LABELS,
}: StarRatingProps) {
  const [hovered, setHovered] = useState<number>(0);
  const displayScore = hovered || value;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
      <div
        className="flex items-center gap-1.5 sm:gap-2"
        role="radiogroup"
        aria-label={label}
        onMouseLeave={() => setHovered(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const isActive = star <= displayScore;
          const desc = scoreLabels[star] || SCORE_LABELS[star];
          return (
            <button
              key={`${id}-${star}`}
              type="button"
              role="radio"
              aria-checked={value === star}
              aria-label={`${star} dari 5 - ${desc}`}
              onClick={() => onChange(star)}
              onMouseEnter={() => setHovered(star)}
              className={`group min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer ${
                isActive
                  ? 'bg-rose-50 border-rose-300 text-rose-500 scale-[1.03]'
                  : 'bg-[#FFF9FA] border-rose-100 text-rose-200 hover:border-rose-200 hover:text-rose-300'
              }`}
            >
              <Star
                className={`w-6 h-6 transition-transform duration-150 ${
                  isActive ? 'fill-rose-500 text-rose-500' : 'fill-transparent'
                }`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>

      <div className="text-xs sm:text-sm font-medium min-h-[20px] flex items-center gap-2">
        {displayScore > 0 ? (
          <>
            <span className="font-mono tabular-nums font-semibold text-rose-700">
              {displayScore}/5
            </span>
            <span aria-hidden="true" className="text-rose-300">·</span>
            <span className="text-[#5C3D49]">
              {scoreLabels[displayScore] || SCORE_LABELS[displayScore]}
            </span>
          </>
        ) : (
          <span className="text-[#8C6D79]">Pilih skala 1 hingga 5</span>
        )}
      </div>
    </div>
  );
}
