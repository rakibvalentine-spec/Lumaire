import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import { SERVICE_CATEGORIES, Service, ServiceCategory } from '../types/studio';
import { STUDIO_IMAGES } from '../data/seedData';
import { CornerEmblem, SafeImage } from './BrandMark';

interface ServicesSectionProps {
  services: Service[];
  loading: boolean;
  onSelectService: (service: Service) => void;
}

type FilterOption = 'All' | ServiceCategory;

interface EditorialPillar {
  key: string;
  label: string;
  image: string;
  categories: ServiceCategory[];
  targetFilter: FilterOption;
}

const EDITORIAL_PILLARS: EditorialPillar[] = [
  {
    key: 'skincare',
    label: 'SKIN CARE',
    image: STUDIO_IMAGES.facial,
    categories: ['Facial & Skincare'],
    targetFilter: 'Facial & Skincare',
  },
  {
    key: 'body_nails',
    label: 'NAILS & BROWS',
    image: STUDIO_IMAGES.body,
    categories: ['Nails & Manicure', 'Brows & Lashes'],
    targetFilter: 'Nails & Manicure',
  },
  {
    key: 'hair',
    label: 'HAIR TREATMENTS',
    image: STUDIO_IMAGES.hair,
    categories: ['Haircut & Styling'],
    targetFilter: 'Haircut & Styling',
  },
];

export function ServicesSection({
  services,
  loading,
  onSelectService,
}: ServicesSectionProps) {
  const [activeFilter, setActiveFilter] = useState<FilterOption>('All');
  const [menuExpanded, setMenuExpanded] = useState(true);

  const visibleServices = useMemo(() => {
    const active = services.filter((s) => s.active);
    if (activeFilter === 'All') return active;
    return active.filter((s) => s.category === activeFilter);
  }, [services, activeFilter]);

  const countForCategories = (cats: ServiceCategory[]) =>
    services.filter((s) => s.active && cats.includes(s.category)).length;

  const handlePillarClick = (pillar: EditorialPillar) => {
    setActiveFilter(pillar.targetFilter);
    setMenuExpanded(true);
    const el = document.getElementById('service-menu-grid');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleViewAll = () => {
    setActiveFilter('All');
    setMenuExpanded(true);
    const el = document.getElementById('service-menu-grid');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="services"
      className="bg-[#F5F5F6] py-20 sm:py-28 border-y border-[#E4E4E7]"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        {/* Centered Editorial Heading */}
        <div className="text-center mb-10 sm:mb-14">
          <h2 className="font-display font-bold uppercase text-[#111111] tracking-[-0.02em] text-3xl sm:text-5xl">
            OUR SERVICES
          </h2>
        </div>

        {/* 3 Square Editorial Showcase Tiles matching the uploaded reference */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
          {EDITORIAL_PILLARS.map((pillar, idx) => {
            const count = countForCategories(pillar.categories);
            const isSelected = activeFilter === pillar.targetFilter;
            return (
              <motion.button
                key={pillar.key}
                type="button"
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
                onClick={() => handlePillarClick(pillar)}
                className={`group relative aspect-square w-full overflow-hidden bg-[#E9E9EC] text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] ${
                  isSelected ? 'ring-1 ring-[#111111]' : ''
                }`}
              >
                <SafeImage
                  src={pillar.image}
                  alt={pillar.label}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
                  <div>
                    <p className="font-display text-sm sm:text-base font-bold uppercase tracking-[0.04em] text-white">
                      {pillar.label}
                    </p>
                    <p className="text-[11px] text-white/80 mt-0.5 tabular-nums">
                      {count} {count === 1 ? 'service' : 'services'}
                    </p>
                  </div>
                  <CornerEmblem className="w-6 h-6 shrink-0 transition-transform duration-300 group-hover:scale-105" />
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Centered Underlined View All */}
        <div className="text-center mt-8 sm:mt-10">
          <button
            type="button"
            onClick={handleViewAll}
            className="editorial-link text-sm sm:text-[15px] font-medium text-[#111111] cursor-pointer"
          >
            View All
          </button>
        </div>

        {/* Full Live Firestore Service Menu */}
        {menuExpanded && (
          <div id="service-menu-grid" className="mt-14 sm:mt-16 pt-12 border-t border-[#E4E4E7]">
            {/* Minimalist Category Filter Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
              <div className="flex items-center gap-6 overflow-x-auto no-scrollbar pb-1">
                {(['All', ...SERVICE_CATEGORIES] as FilterOption[]).map((cat) => {
                  const active = activeFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveFilter(cat)}
                      className={`text-xs uppercase tracking-[0.14em] whitespace-nowrap pb-2 border-b-2 transition-colors cursor-pointer ${
                        active
                          ? 'border-[#111111] text-[#111111] font-semibold'
                          : 'border-transparent text-[#666666] hover:text-[#111111]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
              <span className="text-xs text-[#666666] tabular-nums">
                {visibleServices.length}{' '}
                {visibleServices.length === 1 ? 'treatment' : 'treatments'}
              </span>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div
                    key={i}
                    className="h-44 bg-white border border-[#E4E4E7] animate-pulse"
                  />
                ))}
              </div>
            ) : visibleServices.length === 0 ? (
              <div className="bg-white border border-[#E4E4E7] p-10 text-center text-sm text-[#666666]">
                No treatments currently available in this category.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {visibleServices.map((service) => (
                  <article
                    key={service.id}
                    className="group bg-white border border-[#E4E4E7] hover:border-[#111111]/40 transition-colors flex flex-col justify-between"
                  >
                    <div className="p-5 sm:p-6 flex flex-col flex-1">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#666666]">
                            {service.category}
                          </p>
                          <h3 className="font-display text-lg font-bold uppercase tracking-tight text-[#111111] mt-1">
                            {service.name}
                          </h3>
                        </div>
                        <span className="font-display text-xl font-bold text-[#111111] tabular-nums shrink-0">
                          ${service.price}
                          {service.priceSuffix}
                        </span>
                      </div>

                      <p className="text-xs sm:text-[13px] text-[#666666] leading-relaxed mt-3 line-clamp-2 flex-1">
                        {service.description}
                      </p>

                      <div className="mt-5 pt-4 border-t border-[#E4E4E7] flex items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-1.5 text-xs text-[#666666] tabular-nums">
                          <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                          {service.durationMinutes} min
                        </span>

                        <button
                          type="button"
                          onClick={() => onSelectService(service)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-[#111111] hover:text-[#2B1E16] group-hover:underline underline-offset-4 cursor-pointer"
                        >
                          Book
                          <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
