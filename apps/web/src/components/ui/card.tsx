import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const cardVariants = cva('rounded-[4px] border-2 border-poster-navy transition-all', {
  variants: {
    tone: {
      paper: 'bg-poster-paper text-poster-navy shadow-poster',
      cream: 'bg-poster-cream text-poster-navy shadow-poster',
      mint: 'bg-poster-mint text-poster-navy shadow-poster',
      blue: 'bg-poster-blue text-poster-cream shadow-poster',
      navy: 'bg-poster-navy text-poster-cream shadow-poster',
      vermilion: 'bg-poster-vermilion text-poster-paper shadow-poster',
      pink: 'bg-poster-pink text-poster-navy shadow-poster'
    },
    interactive: {
      true: 'hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-poster-lg active:translate-x-[1px] active:translate-y-[1px] active:shadow-poster-sm',
      false: ''
    }
  },
  defaultVariants: {
    tone: 'paper',
    interactive: false
  }
});

export interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, tone, interactive, ...props }, ref) => (
    <div ref={ref} className={cn(cardVariants({ tone, interactive }), className)} {...props} />
  )
);
Card.displayName = 'Card';

const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('flex flex-col space-y-1.5 p-5', className)} {...props} />
  )
);
CardHeader.displayName = 'CardHeader';

const CardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h3
      ref={ref}
      className={cn(
        'font-display text-xl uppercase leading-tight tracking-[0.02em]',
        className
      )}
      {...props}
    />
  )
);
CardTitle.displayName = 'CardTitle';

const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p ref={ref} className={cn('text-sm leading-relaxed opacity-85', className)} {...props} />
));
CardDescription.displayName = 'CardDescription';

const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('p-5 pt-0', className)} {...props} />
  )
);
CardContent.displayName = 'CardContent';

const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('flex items-center p-5 pt-0', className)} {...props} />
  )
);
CardFooter.displayName = 'CardFooter';

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent, cardVariants };
