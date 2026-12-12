import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { GalleryItem } from '../types/studio';
import { SafeImage } from './BrandMark';

interface GallerySectionProps {
  items: GalleryItem[];
  loading: boolean;
}

export function GallerySection({ items, loading }: GallerySectionProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % items.length
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + items.length) % items.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, items.length]);

  const activeItem = lightboxIndex !== null ? items[lightboxIndex] : null;

  return (
    <section
      id="gallery"
      className="bg-[#F5F5F6] py-20 sm:py-28 border-t border-[#E4E4E7]"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#525252]">
              Inside the Studio
            </p>
            <h2 className="font-display font-bold uppercase text-[#111111] tracking-[-0.02em] text-3xl sm:text-5xl mt-2">
              STUDIO GALLERY
            </h2>
          </div>
          <p className="text-base text-[#4A4A4A] max-w-md leading-relaxed">
            Natural light, architectural stillness, and unretouched results from
            our Los Angeles treatment suites.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div
                key={i}
                className="aspect-square bg-white border border-[#E4E4E7] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {items.map((item, idx) => {
              const spanClass =
                idx === 0
                  ? 'col-span-2 row-span-2 aspect-square'
                  : 'aspect-square';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className={`group relative overflow-hidden bg-white border border-[#E4E4E7] text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] ${spanClass}`}
                >
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-5">
                    <p className="text-xs font-medium uppercase tracking-[0.16em] text-white/85">
                      {item.category}
                    </p>
                    <p className="font-display text-base font-semibold uppercase text-white mt-0.5">
                      {item.title}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Editorial Dark Lightbox */}
      {activeItem && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            className="absolute top-5 right-5 w-10 h-10 border border-white/25 text-white hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close gallery preview"
          >
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>

          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((lightboxIndex - 1 + items.length) % items.length);
                }}
                className="absolute left-4 sm:left-8 w-11 h-11 border border-white/25 text-white hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-5 h-5" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((lightboxIndex + 1) % items.length);
                }}
                className="absolute right-4 sm:right-8 w-11 h-11 border border-white/25 text-white hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Next photo"
              >
                <ChevronRight className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </>
          )}

          <div
            className="max-w-4xl w-full flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <SafeImage
              src={activeItem.imageUrl}
              alt={activeItem.title}
              className="max-h-[76vh] w-auto object-contain border border-white/15"
            />
            <div className="mt-4 text-center">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/80">
                {activeItem.category} · {lightboxIndex + 1} / {items.length}
              </p>
              <p className="font-display text-xl uppercase text-white mt-1">
                {activeItem.title}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
