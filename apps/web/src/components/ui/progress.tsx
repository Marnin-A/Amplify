import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number;
  max?: number;
  tone?: 'mint' | 'blue' | 'vermilion' | 'pink' | 'amber' | 'navy';
  label?: string;
}

const FILL_CLASS: Record<NonNullable<ProgressProps['tone']>, string> = {
  mint: 'fill-poster-mint',
  blue: 'fill-poster-blue',
  vermilion: 'fill-poster-vermilion',
  pink: 'fill-poster-pink',
  amber: 'fill-poster-amber',
  navy: 'fill-poster-navy'
};

/**
 * Strict-CSP-safe progress bar rendered with SVG geometry instead of inline style={{ width }}.
 */
const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(
  ({ className, value, max = 100, tone = 'mint', label, ...props }, ref) => {
    const safeMax = max > 0 ? max : 100;
    const clamped = Math.max(0, Math.min(safeMax, value));
    const pct = Math.round((clamped / safeMax) * 100);

    return (
      <div
        ref={ref}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={Math.round(clamped)}
        aria-label={label}
        className={cn(
          'relative h-3 w-full overflow-hidden rounded-[2px] border-2 border-poster-navy bg-poster-cream',
          className
        )}
        {...props}
      >
        <svg
          viewBox="0 0 100 10"
          preserveAspectRatio="none"
          className="block h-full w-full"
          aria-hidden="true"
        >
          <rect x="0" y="0" width={pct} height="10" className={FILL_CLASS[tone]} />
          <line x1="60" y1="0" x2="60" y2="10" className="stroke-poster-navy" strokeWidth="1" strokeDasharray="2 1.5" />
        </svg>
      </div>
    );
  }
);
Progress.displayName = 'Progress';

export { Progress };
