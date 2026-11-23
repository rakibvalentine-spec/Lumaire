import React from 'react';
import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { STUDIO_IMAGES } from '../data/seedData';
import { BusinessSettings } from '../types/studio';
import { SafeImage, SwirlBackdrop } from './BrandMark';

interface HeroSectionProps {
  settings: BusinessSettings;
  onBookClick: () => void;
  onExploreServices: () => void;
}

export function HeroSection({
  settings,
  onBookClick,
  onExploreServices,
}: HeroSectionProps) {
  return (
    <section id="top" className="px-4 sm:px-6 lg:px-8 pt-4 pb-10">
      <div className="max-w-[1320px] mx-auto">
        <div className="relative rounded-[24px] overflow-hidden border border-[#E3B77A]/60 shadow-luxury min-h-[500px] md:min-h-[580px] flex items-end md:items-center">
          {/* Background Image */}
          <img
            src={STUDIO_IMAGES.hero}
            alt="Serene guest at Lumière Beauty Studio in warm golden sunlight"
            className="absolute inset-0 w-full h-full object-cover object-center"
            referrerPolicy="no-referrer"
          />

          {/* Contrast Scrim & Decorative Swirls */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#2B1404]/85 via-[#4A2508]/55 to-[#2B1404]/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#2B1404]/70 via-transparent to-transparent md:hidden" />
          <SwirlBackdrop className="absolute inset-0 w-full h-full opacity-55" />

          {/* Content Container */}
          <div className="relative z-10 w-full px-6 py-10 sm:px-10 md:px-14 md:py-16 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-2xl"
            >
              <p className="text-xs sm:text-sm font-medium tracking-[0.18em] uppercase text-[#E3B77A] mb-3">
                {settings.tagline || 'Look Good • Feel Great'}
              </p>

              <h1 className="font-display text-[42px] sm:text-[56px] lg:text-[72px] font-semibold leading-[1.03] tracking-tight text-white [text-wrap:balance] mb-4">
                Your Beauty, Our Passion.
              </h1>

              <p className="text-base sm:text-lg text-[#FFF3EA]/90 leading-relaxed max-w-xl mb-8">
                Discover a personalized beauty experience with expert stylists, premium treatments,
                and a relaxing atmosphere.
              </p>

              <div className="flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={onBookClick}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#B8610F] hover:bg-[#D98324] text-white text-sm sm:text-base font-medium transition-colors duration-200 shadow-luxury whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3B77A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#2B1404]"
                >
                  <span>Book an Appointment</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </button>

                <button
                  type="button"
                  onClick={onExploreServices}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-[#FFF3EA]/70 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white text-sm sm:text-base font-medium transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3B77A]"
                >
                  <span>Explore Our Services</span>
                </button>
              </div>
            </motion.div>

            {/* Optional Floating Promo Card controlled from Admin Settings */}
            {settings.promoCardEnabled && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                className="w-full max-w-[330px] bg-white/95 backdrop-blur-md rounded-[20px] border border-[#E3B77A] p-4 shadow-luxury flex items-center gap-4 shrink-0"
              >
                <div className="relative w-20 h-20 rounded-[14px] overflow-hidden shrink-0 border border-[#E3B77A]/50">
                  <SafeImage
                    src={STUDIO_IMAGES.interior}
                    alt="Lumière Sanctuary Treatment Room"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-2xl font-bold text-[#B8610F] leading-none">
                    {settings.promoBadge || '60% OFF'}
                  </div>
                  <div className="text-sm font-semibold text-[#141414] mt-1 leading-snug truncate">
                    {settings.promoTitle || 'First-Visit Glow Package'}
                  </div>
                  <div className="text-xs text-[#6B6B6B] mt-0.5 line-clamp-2">
                    {settings.promoSubtitle || 'On Select Treatments'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onBookClick}
                  aria-label="Claim offer and book appointment"
                  className="w-10 h-10 rounded-full bg-[#B8610F] hover:bg-[#8F4A08] text-white inline-flex items-center justify-center shrink-0 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A2508]"
                >
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
