import React from 'react';
import { motion } from 'framer-motion';
import { BusinessSettings } from '../types/studio';
import { STUDIO_IMAGES } from '../data/seedData';
import { EditorialEmblem, SafeImage } from './BrandMark';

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
    <section
      id="hero"
      className="relative w-full min-h-[86vh] lg:min-h-[92vh] bg-[#1F2C36] overflow-hidden flex flex-col justify-end"
    >
      {/* Full-bleed Sunlit Editorial Portrait */}
      <div className="absolute inset-0">
        <SafeImage
          src={STUDIO_IMAGES.hero}
          alt="Sunlit editorial beauty portrait at Lumière Beauty Studio"
          className="w-full h-full object-cover object-[center_22%] sm:object-[62%_22%]"
          fallbackLabel="Lumière Beauty Studio"
        />
        {/* Subtle editorial scrims for high legibility without muddying sunlight */}
        <div
          className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/45"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-black/30 via-black/10 to-transparent"
          aria-hidden="true"
        />
      </div>

      {/* Foreground Editorial Content */}
      <div className="relative z-10 w-full max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-10 pt-32 sm:pt-40 pb-6 sm:pb-10 lg:pb-12 flex flex-col justify-end flex-1">
        {/* Mid-Left Tagline + Optional Admin Promo Card */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-8 sm:mb-12 lg:mb-14">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            className="max-w-sm"
          >
            <p className="text-sm sm:text-[15px] text-white/95 font-normal leading-relaxed drop-shadow-sm">
              {settings.tagline || 'Your glow begins here. Welcome to Lumière.'}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={onBookClick}
                className="text-base sm:text-lg font-medium text-white border-b border-white/85 pb-0.5 hover:text-white/80 hover:border-white transition-colors cursor-pointer"
              >
                Book an Appointment
              </button>
              <button
                type="button"
                onClick={onExploreServices}
                className="text-xs uppercase tracking-[0.16em] text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                Explore Menu
              </button>
            </div>
          </motion.div>

          {/* Optional Floating Promo Card controlled from Admin Settings */}
          {settings.promoCardEnabled && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.12 }}
              className="w-full sm:w-80 bg-black/45 backdrop-blur-md border border-white/25 p-5 text-white"
            >
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-white/75 mb-1.5">
                {settings.promoBadge || 'LIMITED OFFER'}
              </p>
              <p className="font-display text-lg font-semibold uppercase tracking-tight leading-snug">
                {settings.promoTitle}
              </p>
              <p className="text-xs text-white/80 mt-1.5 leading-relaxed">
                {settings.promoSubtitle}
              </p>
              <button
                type="button"
                onClick={onBookClick}
                className="mt-3.5 text-[11px] font-medium uppercase tracking-[0.16em] text-white border-b border-white/70 pb-0.5 hover:border-white transition-colors cursor-pointer"
              >
                Reserve Offer
              </button>
            </motion.div>
          )}
        </div>

        {/* Monumental Edge-to-Edge Editorial Display Masthead */}
        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, ease: 'easeOut' }}
          className="font-display font-bold uppercase text-white tracking-[-0.04em] leading-[0.86] select-none w-full flex items-baseline justify-between text-[13vw] sm:text-[11.8vw] lg:text-[11.2vw] xl:text-[148px]"
        >
          <span className="inline-flex items-center">
            <span>BEA</span>
            <EditorialEmblem className="w-[0.76em] h-[0.76em] mx-[-0.02em] translate-y-[0.03em] shrink-0" />
            <span>TY</span>
          </span>
          <span className="ml-[0.18em]">SALON</span>
        </motion.h1>
      </div>
    </section>
  );
}
