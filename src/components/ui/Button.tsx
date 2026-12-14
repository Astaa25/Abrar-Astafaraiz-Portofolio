'use client';

import React from 'react';
import { cn } from '@/lib/utils/cn';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost' | 'admin-primary';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      children,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-medium rounded-xl transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98] cursor-pointer';

    const sizeStyles = {
      sm: 'px-3 py-1.5 text-xs gap-1.5',
      md: 'px-4 py-2 text-sm gap-2',
      lg: 'px-6 py-3 text-base gap-2.5',
    };

    const variantStyles = {
      primary:
        'bg-[#C8FF3D] hover:bg-[#B8F229] text-[#0B0B0F] shadow-sm hover:shadow focus:ring-[#2B5400] dark:bg-[#C8FF3D] dark:text-[#0B0B0F] dark:hover:bg-[#D6FF6B]',
      secondary:
        'bg-[#EAE5D9] hover:bg-[#DFD9C9] text-[#121212] focus:ring-[#2B5400] dark:bg-[#1C1C26] dark:hover:bg-[#262634] dark:text-[#F2F2EE]',
      outline:
        'border border-[#DCD6C8] hover:border-[#2B5400] hover:bg-[#EAE5D9]/60 text-[#121212] focus:ring-[#2B5400] dark:border-[#2C2C3A] dark:hover:border-[#C8FF3D] dark:hover:bg-[#1C1C26] dark:text-[#F2F2EE]',
      danger:
        'bg-[#C43D4B] hover:bg-[#A82F42] text-white shadow-sm focus:ring-[#C43D4B]',
      ghost:
        'hover:bg-[#EAE5D9] text-[#5B5954] hover:text-[#121212] dark:hover:bg-[#1C1C26] dark:text-[#B7B7C2] dark:hover:text-[#F2F2EE]',
      'admin-primary':
        'bg-[#C8FF3D] hover:bg-[#B8F229] text-[#0B0B0F] border border-[#121212]/10 shadow-sm hover:shadow focus:ring-[#2B5400] dark:bg-[#C8FF3D] dark:text-[#0B0B0F] dark:hover:bg-[#D6FF6B]',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, sizeStyles[size], variantStyles[variant], className)}
        {...props}
      >
        {isLoading ? (
          <svg
            className="animate-spin -ml-1 mr-2 h-4 w-4 text-current"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v8H4z"
            ></path>
          </svg>
        ) : (
          leftIcon
        )}
        {children}
        {!isLoading && rightIcon}
      </button>
    );
  }
);

Button.displayName = 'Button';
