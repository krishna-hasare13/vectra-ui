import React from 'react';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  theme?: 'dark' | 'light';
  showTagline?: boolean;
}

/**
 * Original geometric VECTRA monogram and brand wordmark.
 * Inspired by vectors, directional warehouse movement, and precision engineering.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  className,
  size = 'md',
  theme = 'light',
  showTagline = false,
}) => {
  const isDark = theme === 'dark';

  const iconSizes = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9',
    lg: 'w-11 h-11',
  };

  const textSizes = {
    sm: 'text-xl',
    md: 'text-2xl',
    lg: 'text-3xl',
  };

  return (
    <div className={cn('flex items-center gap-3 select-none', className)}>
      {/* Geometric Monogram */}
      <div
        className={cn(
          'relative flex items-center justify-center rounded-lg shadow-subtle shrink-0 border transition-all',
          iconSizes[size],
          isDark
            ? 'bg-charcoal border-charcoal-700 text-white'
            : 'bg-charcoal border-charcoal-900 text-white'
        )}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-5/6 h-5/6"
        >
          {/* Vector Chevron Path */}
          <path
            d="M6.5 9.5L16 23.5L25.5 9.5"
            stroke="currentColor"
            strokeWidth="2.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Central Coordinate Node */}
          <circle
            cx="16"
            cy="14.5"
            r="2.2"
            fill="#102A56"
            stroke="currentColor"
            strokeWidth="1.25"
          />
        </svg>
      </div>

      {/* Brand Wordmark & Optional Tagline */}
      <div className="flex flex-col">
        <span
          className={cn(
            'font-display font-bold tracking-[0.08em] leading-none uppercase',
            textSizes[size],
            isDark ? 'text-white' : 'text-charcoal'
          )}
        >
          VECTRA
        </span>
        {showTagline && (
          <span
            className={cn(
              'text-[10.5px] font-medium tracking-[0.04em] mt-1 uppercase',
              isDark ? 'text-charcoal-300' : 'text-text-secondary'
            )}
          >
            Precision in every movement.
          </span>
        )}
      </div>
    </div>
  );
};
