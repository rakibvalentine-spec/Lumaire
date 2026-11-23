import React from 'react';
import { ArrowRight } from 'lucide-react';
import { SwirlBackdrop } from './BrandMark';

interface CtaBannerProps {
  onBookClick: () => void;
}

export function CtaBanner({ onBookClick }: CtaBannerProps) {
  return (
    <section className="px-4 sm:px-6 lg:px-8 py-8">
      <div className="max-w-[1320px] mx-auto">
        <div className="relative rounded-[24px] overflow-hidden amber-gradient px-6 py-12 sm:px-12 sm:py-16 text-center shadow-luxury">
          <SwirlBackdrop className="absolute inset-0 w-full h-full opacity-90" />

          <div className="relative z-10 max-w-2xl mx-auto">
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[48px] font-semibold leading-[1.1] text-white mb-3">
              Ready to Get Wellness Care
            </h2>
            <p className="text-sm sm:text-base text-[#FFF3EA]/90 mb-7">
              Reserve your personalized facial, hair styling, nail ritual, or lash session in
              seconds.
            </p>
            <button
              type="button"
              onClick={onBookClick}
              className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-white hover:bg-[#FFF3EA] text-[#4A2508] text-sm sm:text-base font-semibold transition-colors duration-200 shadow-luxury focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span>Book Appointment</span>
              <ArrowRight className="w-4 h-4 text-[#B8610F]" strokeWidth={2} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
