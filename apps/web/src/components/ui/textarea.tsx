import * as React from 'react';
import { cn } from '@/lib/utils';

const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<'textarea'>>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          'flex min-h-[104px] w-full rounded-[4px] border-2 border-poster-navy bg-poster-paper px-3 py-2 font-sans text-sm text-poster-navy shadow-poster-sm placeholder:text-poster-navy/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-poster-blue focus-visible:ring-offset-1 focus-visible:ring-offset-poster-cream disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';

export { Textarea };
