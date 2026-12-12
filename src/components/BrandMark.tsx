import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';

/**
 * Geometric split-arch / hourglass emblem inspired by the uploaded editorial reference.
 */
export function EditorialEmblem({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M5 4H11.5C11.5 9.2 13.4 12.2 16 12.2C18.6 12.2 20.5 9.2 20.5 4H27C27 11.4 23.1 16 19.2 16C23.1 16 27 20.6 27 28H20.5C20.5 22.8 18.6 19.8 16 19.8C13.4 19.8 11.5 22.8 11.5 28H5C5 20.6 8.9 16 12.8 16C8.9 16 5 11.4 5 4Z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * Editorial Brand Wordmark (LUMIÈRE) with geometric split-arch 'U' mark.
 */
export function BrandLogo({
  variant = 'dark',
  compact = false,
}: {
  variant?: 'dark' | 'light';
  compact?: boolean;
}) {
  const textColor = variant === 'light' ? 'text-white' : 'text-[#111111]';
  const subColor = variant === 'light' ? 'text-white/70' : 'text-[#666666]';

  return (
    <span className="inline-flex flex-col leading-none select-none shrink-0">
      <span
        className={`font-display text-lg sm:text-xl font-bold tracking-[0.14em] uppercase inline-flex items-center ${textColor}`}
      >
        <span>L</span>
        <EditorialEmblem className="w-[15px] h-[15px] mx-[1px] -mt-[1px]" />
        <span>MIÈRE</span>
      </span>
      {!compact && (
        <span className={`text-xs tracking-[0.22em] uppercase mt-1 ${subColor}`}>
          Beauty Studio
        </span>
      )}
    </span>
  );
}

/**
 * Minimalist square white corner badge glyph seen on service category cards.
 */
export function CornerEmblem({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center bg-white/95 text-[#111111] ${className}`}
      aria-hidden="true"
    >
      <EditorialEmblem className="w-4 h-4" />
    </span>
  );
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`bg-[#F5F5F6] flex flex-col items-center justify-center p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sparkles className="w-5 h-5 text-[#525252] mb-1.5" strokeWidth={1.5} />
        <span className="text-sm font-medium text-[#525252] line-clamp-2">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}
