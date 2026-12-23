import * as React from 'react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-10 w-full rounded-[4px] border-2 border-poster-navy bg-poster-paper px-3 py-2 font-sans text-sm text-poster-navy shadow-poster-sm placeholder:text-poster-navy/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-poster-blue focus-visible:ring-offset-1 focus-visible:ring-offset-poster-cream disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

export { Input };
