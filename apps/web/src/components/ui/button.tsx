import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[4px] border-2 border-poster-navy font-mono text-xs font-bold uppercase tracking-[0.08em] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-poster-blue focus-visible:ring-offset-2 focus-visible:ring-offset-poster-cream disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-poster-vermilion text-poster-paper shadow-poster hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-poster-lg active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
        cobalt:
          'bg-poster-blue text-poster-cream shadow-poster hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-poster-lg active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
        mint:
          'bg-poster-mint text-poster-navy shadow-poster hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-poster-lg active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
        cream:
          'bg-poster-cream text-poster-navy shadow-poster-sm hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-poster active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
        navy:
          'bg-poster-navy text-poster-cream shadow-poster-sm hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-poster active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
        outline:
          'bg-poster-paper text-poster-navy shadow-poster-sm hover:bg-poster-cream hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-poster active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
        ghost:
          'border-transparent bg-transparent text-poster-navy shadow-none hover:border-poster-navy hover:bg-poster-cream',
        destructive:
          'bg-poster-vermilion text-poster-cream shadow-poster hover:bg-[#c52d12] hover:-translate-x-[1px] hover:-translate-y-[1px] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
        link:
          'border-0 bg-transparent px-0 shadow-none text-poster-blue underline decoration-2 underline-offset-4 hover:text-poster-vermilion'
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 px-3 text-[11px]',
        lg: 'h-12 px-6 text-sm',
        icon: 'h-10 w-10'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
