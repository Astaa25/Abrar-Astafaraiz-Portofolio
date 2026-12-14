'use client';

import React from 'react';
import { cn } from '@/lib/utils/cn';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, helperText, leftIcon, id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full space-y-1.5 text-left">
        {label && (
          <label htmlFor={inputId} className="block text-xs font-semibold text-[#121212] dark:text-[#F2F2EE]">
            {label}
          </label>
        )}
        <div className="relative rounded-xl shadow-xs">
          {leftIcon && (
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#5B5954] dark:text-[#8C8C99]">
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              'block w-full rounded-xl border border-[#DCD6C8] bg-white px-3.5 py-2.5 text-sm text-[#121212] placeholder:text-[#8C8980] transition-colors focus:border-[#2B5400] focus:outline-none focus:ring-2 focus:ring-[#2B5400]/20 disabled:cursor-not-allowed disabled:bg-[#EAE5D9]/50 dark:border-[#2B2B38] dark:bg-[#14141B] dark:text-[#F2F2EE] dark:placeholder:text-[#787887] dark:focus:border-[#C8FF3D] dark:focus:ring-[#C8FF3D]/20',
              Boolean(leftIcon) && 'pl-10',
              error && 'border-[#C43D4B] focus:border-[#C43D4B] focus:ring-[#C43D4B]/20',
              className
            )}
            {...props}
          />
        </div>
        {error && <p className="text-xs text-[#C43D4B]">{error}</p>}
        {helperText && !error && <p className="text-xs text-[#5B5954] dark:text-[#8C8C99]">{helperText}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';
