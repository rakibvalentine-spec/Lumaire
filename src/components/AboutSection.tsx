import React from 'react';
import { ArrowRight, Leaf, Sparkles, Star } from 'lucide-react';
import { STUDIO_IMAGES } from '../data/seedData';
import { LotusIcon, SafeImage } from './BrandMark';

interface AboutSectionProps {
  onBookClick: () => void;
}

const FEATURES = [
  {
    icon: 'lotus',
    title: 'Expert Care',
    description:
      'Licensed master estheticians, colorists, and brow artists tailoring every treatment to you.',
  },
  {
    icon: 'sparkles',
    title: 'Premium Quality',
    description:
      'Botanical clean-beauty formulations and clinical skincare actives chosen for gentle radiance.',
  },
  {
    icon: 'leaf',
    title: 'Relaxing Experience',
    description:
      'Sunlit travertine suites, warm linen, and unhurried appointments on Sunset Boulevard.',
  },
] as const;

export function AboutSection({ onBookClick }: AboutSectionProps) {
  return (
    <section id="about" className="px-4 sm:px-6 lg:px-8 py-12 md:py-16">
      <div className="max-w-[1320px] mx-auto">
        {/* Centered Editorial Intro */}
        <div className="max-w-3xl mx-auto text-center mb-10">
          <h2 className="font-display text-3xl sm:text-4xl lg:text-[48px] font-semibold leading-[1.1] text-[#141414] [text-wrap:balance] mb-4">
            Personalized Beauty &amp; Mindful Self-Care
          </h2>
          <p className="text-base sm:text-[17px] text-[#6B6B6B] leading-relaxed mb-6">
            At Lumière Beauty Studio, we believe that beauty begins with self-care. Our team is
            dedicated to providing personalized beauty treatments in a relaxing and welcoming
            environment. From professional hair styling to advanced skincare, we help you look and
            feel your best.
          </p>
          <button
            type="button"
            onClick={onBookClick}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#B8610F] hover:bg-[#8F4A08] text-white text-sm font-medium transition-colors duration-200 shadow-luxury focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A2508] focus-visible:ring-offset-2"
          >
            <span>Book Appointment</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Bento Image Grid + Stat Card (matches Wireframe Section 2) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 mb-12 items-stretch">
          {/* Left Hero Interior Photo with Rating Chip */}
          <div className="md:col-span-5 relative rounded-[24px] overflow-hidden border border-[#E3B77A]/60 shadow-luxury min-h-[280px]">
            <SafeImage
              src={STUDIO_IMAGES.interior}
              alt="Private sunlit wellness treatment suite at Lumière Beauty Studio"
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur-sm border border-[#E3B77A] rounded-full px-4 py-2 inline-flex items-center gap-2 shadow-luxury">
              <Star className="w-4 h-4 text-[#B8610F] fill-[#B8610F]" />
              <span className="text-xs sm:text-sm font-medium text-[#141414] tabular-nums">
                4.9/5 Rating · 2,000+ Clients
              </span>
            </div>
          </div>

          {/* Middle Stacked Duo */}
          <div className="md:col-span-4 grid grid-rows-2 gap-5">
            <div className="rounded-[24px] overflow-hidden border border-[#E3B77A]/60 shadow-luxury min-h-[160px]">
              <SafeImage
                src={STUDIO_IMAGES.facial}
                alt="Botanical hydrating facial mask ritual"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="rounded-[24px] overflow-hidden border border-[#E3B77A]/60 shadow-luxury min-h-[160px]">
              <SafeImage
                src={STUDIO_IMAGES.nails}
                alt="Clean luxury gel manicure on cream linen"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Right Stat Card */}
          <div className="md:col-span-3 bg-[#F7F6F4] rounded-[24px] border border-[#E3B77A]/70 p-6 sm:p-7 shadow-luxury flex flex-col justify-between">
            <div>
              <div className="font-display text-5xl lg:text-[56px] font-bold text-[#4A2508] leading-none tabular-nums">
                100%
              </div>
              <div className="text-base font-semibold text-[#B8610F] mt-2">
                Client Satisfaction
              </div>
              <p className="text-xs text-[#6B6B6B] mt-1 tabular-nums">
                Rated 4.9/5 across Los Angeles studio visits
              </p>
            </div>

            <div className="pt-6 mt-6 border-t border-[#E3B77A]/40">
              <p className="text-sm text-[#141414] leading-relaxed">
                “Amazing experience! Calm atmosphere, attentive specialists, and my skin felt
                radiant for weeks.”
              </p>
              <div className="flex items-center gap-2.5 mt-4">
                <img
                  src={STUDIO_IMAGES.teamSarah}
                  alt="Sarah M., studio client"
                  className="w-8 h-8 rounded-full object-cover border border-[#E3B77A]"
                  referrerPolicy="no-referrer"
                />
                <div className="text-xs">
                  <div className="font-medium text-[#141414]">Sarah M.</div>
                  <div className="text-[#6B6B6B]">Verified Studio Guest</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Why Choose Us Feature Strip */}
        <div className="text-center mb-6">
          <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#141414]">
            Transforming Your Visit Into Pure Relaxation
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {FEATURES.map((feat) => (
            <div
              key={feat.title}
              className="bg-white rounded-[20px] border border-[#E3B77A]/60 p-6 shadow-luxury flex flex-col items-center text-center"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#FFF3EA] border border-[#E3B77A]/60 flex items-center justify-center text-[#B8610F] mb-4">
                {feat.icon === 'lotus' && <LotusIcon className="w-6 h-6" />}
                {feat.icon === 'sparkles' && <Sparkles className="w-5 h-5" strokeWidth={1.5} />}
                {feat.icon === 'leaf' && <Leaf className="w-5 h-5" strokeWidth={1.5} />}
              </div>
              <h4 className="font-display text-xl font-semibold text-[#141414] mb-1.5">
                {feat.title}
              </h4>
              <p className="text-sm text-[#6B6B6B] leading-relaxed max-w-xs">
                {feat.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
