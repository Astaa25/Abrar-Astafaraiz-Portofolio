'use client';

import React from 'react';
import { cn } from '@/lib/utils/cn';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, helperText, id, rows = 3, ...props }, ref) => {
    const textareaId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full space-y-1.5 text-left">
        {label && (
          <label htmlFor={textareaId} className="block text-xs font-semibold text-[#121212] dark:text-[#F2F2EE]">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          className={cn(
            'block w-full rounded-xl border border-[#DCD6C8] bg-white px-3.5 py-2.5 text-sm text-[#121212] placeholder:text-[#8C8980] transition-colors focus:border-[#2B5400] focus:outline-none focus:ring-2 focus:ring-[#2B5400]/20 disabled:cursor-not-allowed disabled:bg-[#EAE5D9]/50 dark:border-[#2B2B38] dark:bg-[#14141B] dark:text-[#F2F2EE] dark:placeholder:text-[#787887] dark:focus:border-[#C8FF3D] dark:focus:ring-[#C8FF3D]/20',
            error && 'border-[#C43D4B] focus:border-[#C43D4B] focus:ring-[#C43D4B]/20',
            className
          )}
          {...props}
        />
        {error && <p className="text-xs text-[#C43D4B]">{error}</p>}
        {helperText && !error && <p className="text-xs text-[#5B5954] dark:text-[#8C8C99]">{helperText}</p>}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
