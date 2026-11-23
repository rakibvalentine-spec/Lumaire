import React, { useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Clock } from 'lucide-react';
import { SERVICE_CATEGORIES, Service, ServiceCategory } from '../types/studio';
import { SafeImage } from './BrandMark';

interface ServicesSectionProps {
  services: Service[];
  loading: boolean;
  onSelectService: (service: Service) => void;
}

export function ServicesSection({
  services,
  loading,
  onSelectService,
}: ServicesSectionProps) {
  const [activeCategory, setActiveCategory] = useState<'All' | ServiceCategory>('All');
  const scrollRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    if (activeCategory === 'All') return services;
    return services.filter((s) => s.category === activeCategory);
  }, [services, activeCategory]);

  const scrollCarousel = (dir: 'prev' | 'next') => {
    if (!scrollRef.current) return;
    const step = 360;
    scrollRef.current.scrollBy({
      left: dir === 'next' ? step : -step,
      behavior: 'smooth',
    });
  };

  return (
    <section id="services" className="px-4 sm:px-6 lg:px-8 py-12 md:py-16">
      <div className="max-w-[1320px] mx-auto">
        {/* Header + Carousel Arrows */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[48px] font-semibold leading-[1.1] text-[#141414]">
              Our Services &amp; Pricing
            </h2>
            <p className="text-base text-[#6B6B6B] mt-2">
              Curated hair, skincare, nail, and brow artistry tailored to your natural glow.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => scrollCarousel('prev')}
              aria-label="Previous services"
              className="w-11 h-11 rounded-full border border-[#B8610F] text-[#B8610F] bg-white hover:bg-[#FFF3EA] inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8610F]"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => scrollCarousel('next')}
              aria-label="Next services"
              className="w-11 h-11 rounded-full bg-[#B8610F] hover:bg-[#8F4A08] text-white inline-flex items-center justify-center transition-colors shadow-luxury focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A2508]"
            >
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          className="flex items-center gap-2 overflow-x-auto pb-2 mb-6 no-scrollbar"
          role="tablist"
          aria-label="Service Categories"
        >
          {(['All', ...SERVICE_CATEGORIES] as const).map((cat) => {
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(cat)}
                className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8610F] ${
                  isActive
                    ? 'bg-[#4A2508] text-white'
                    : 'bg-white border border-[#E3B77A]/70 text-[#141414] hover:bg-[#F7F6F4]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Services Carousel */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-[370px] rounded-[24px] bg-white/70 border border-[#E3B77A]/40 animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-[24px] border border-[#E3B77A]/60 p-10 text-center text-[#6B6B6B]">
            No services are currently listed in this category.
          </div>
        ) : (
          <div
            ref={scrollRef}
            className="flex gap-6 overflow-x-auto snap-x snap-mandatory pb-4 scroll-smooth"
          >
            {filtered.map((service) => (
              <article
                key={service.id}
                className="snap-start shrink-0 w-[290px] sm:w-[330px] bg-white rounded-[24px] border border-[#E3B77A]/70 shadow-luxury overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  <div className="aspect-[4/3] overflow-hidden bg-[#F7F6F4]">
                    <SafeImage
                      src={service.imageUrl}
                      alt={service.name}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-5 pb-3">
                    <div className="flex items-center gap-2 text-xs text-[#6B6B6B] mb-1.5">
                      <span>{service.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-[#B8610F]" strokeWidth={1.5} />
                        {service.durationMinutes} min
                      </span>
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-[#141414] leading-snug">
                      {service.name}
                    </h3>
                    <p className="text-sm text-[#6B6B6B] mt-1.5 line-clamp-2 leading-relaxed">
                      {service.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 flex items-center justify-between border-t border-[#E3B77A]/25 mt-2">
                  <div className="font-display text-2xl font-bold text-[#B8610F] tabular-nums">
                    ${service.price}
                    {service.priceSuffix}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectService(service)}
                    aria-label={`Book ${service.name}`}
                    className="inline-flex items-center gap-2 pl-4 pr-2.5 py-2 rounded-full bg-[#B8610F] hover:bg-[#8F4A08] text-white text-xs font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A2508]"
                  >
                    <span>Book</span>
                    <span className="w-6 h-6 rounded-full bg-white/20 inline-flex items-center justify-center">
                      <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
                    </span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
