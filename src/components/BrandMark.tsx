import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';

export function LotusIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M20 4C17.2 8.8 16 14 16 19.5C16 23 17.8 25.5 20 26.5C22.2 25.5 24 23 24 19.5C24 14 22.8 8.8 20 4Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16 19.5C13.5 14 10 10.5 6.5 9.5C6 15 8.5 21 13.5 24.5C15.6 25.9 18 26.5 20 26.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M24 19.5C26.5 14 30 10.5 33.5 9.5C34 15 31.5 21 26.5 24.5C24.4 25.9 22 26.5 20 26.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11 23C7.5 21.5 4.5 19.2 3 16.5C4.5 22.5 9.5 27 16.5 27.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M29 23C32.5 21.5 35.5 19.2 37 16.5C35.5 22.5 30.5 27 23.5 27.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BrandLogo({
  variant = 'dark',
  compact = false,
}: {
  variant?: 'dark' | 'light';
  compact?: boolean;
}) {
  const textColor = variant === 'light' ? 'text-white' : 'text-[#4A2508]';
  const subColor = variant === 'light' ? 'text-white/75' : 'text-[#6B6B6B]';

  return (
    <span className="inline-flex items-center gap-2.5 select-none shrink-0">
      <LotusIcon className={`w-7 h-6 ${variant === 'light' ? 'text-[#E3B77A]' : 'text-[#B8610F]'}`} />
      <span className="flex flex-col leading-none">
        <span className={`font-display text-xl font-semibold tracking-tight ${textColor}`}>
          Lumière
        </span>
        {!compact && (
          <span className={`text-[9px] tracking-[0.22em] uppercase mt-0.5 ${subColor}`}>
            Beauty Studio
          </span>
        )}
      </span>
    </span>
  );
}

export function SwirlBackdrop({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1200 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none select-none ${className}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M-60 280C120 120 340 40 540 160C740 280 940 220 1260 40"
        stroke="rgba(255,243,234,0.28)"
        strokeWidth="1.5"
      />
      <path
        d="M-40 220C180 60 420 260 680 120C920 -10 1080 180 1260 120"
        stroke="rgba(255,243,234,0.22)"
        strokeWidth="1.25"
      />
      <path
        d="M40 340C240 190 480 60 720 200C960 340 1100 100 1280 210"
        stroke="rgba(255,243,234,0.18)"
        strokeWidth="1.25"
      />
      <path
        d="M920 20C980 120 1100 190 1240 280"
        stroke="rgba(255,243,234,0.2)"
        strokeWidth="1.25"
      />
      <path
        d="M260 10C180 110 90 180 -40 290"
        stroke="rgba(255,243,234,0.2)"
        strokeWidth="1.25"
      />
    </svg>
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
        className={`bg-gradient-to-br from-[#FFF3EA] via-[#F4DFC8] to-[#E3B77A]/50 flex flex-col items-center justify-center p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sparkles className="w-6 h-6 text-[#B8610F]/70 mb-1.5" strokeWidth={1.5} />
        <span className="text-xs font-medium text-[#4A2508]/80 line-clamp-2">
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
