import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-[2px] border-[1.5px] border-poster-navy px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-poster-cream text-poster-navy',
        verified: 'bg-poster-mint text-poster-navy',
        provisional: 'bg-poster-pink text-poster-navy',
        synthetic: 'bg-poster-amber text-poster-navy',
        insufficient: 'bg-poster-navy text-poster-cream',
        restricted: 'bg-poster-vermilion text-poster-paper',
        cobalt: 'bg-poster-blue text-poster-cream',
        pink: 'bg-poster-pink text-poster-navy'
      }
    },
    defaultVariants: {
      variant: 'default'
    }
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
