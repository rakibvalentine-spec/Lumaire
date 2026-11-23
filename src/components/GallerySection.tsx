import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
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
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % items.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + items.length) % items.length
        );
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxIndex, items.length]);

  const activeItem = lightboxIndex !== null ? items[lightboxIndex] : null;

  return (
    <section id="gallery" className="px-4 sm:px-6 lg:px-8 py-12 md:py-16">
      <div className="max-w-[1320px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[48px] font-semibold leading-[1.1] text-[#141414]">
              Inside Lumière Studio
            </h2>
            <p className="text-base text-[#6B6B6B] mt-2">
              Sunlit treatment suites, natural artistry, and signature salon moments.
            </p>
          </div>
          <span className="text-xs font-medium text-[#6B6B6B]">
            Select any photo to expand
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="aspect-[4/3] rounded-[20px] bg-white/70 border border-[#E3B77A]/40 animate-pulse"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-[24px] border border-[#E3B77A]/60 p-10 text-center text-[#6B6B6B]">
            Studio gallery images will appear here soon.
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 auto-rows-[180px] sm:auto-rows-[210px]">
            {items.map((item, index) => {
              const spanClass =
                index === 0
                  ? 'col-span-2 row-span-2'
                  : index === 5
                  ? 'col-span-2 row-span-1'
                  : 'col-span-1 row-span-1';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightboxIndex(index)}
                  className={`${spanClass} group relative rounded-[20px] overflow-hidden border border-[#E3B77A]/60 shadow-luxury text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8610F]`}
                  aria-label={`View ${item.title}`}
                >
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#2B1404]/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-end justify-between p-4">
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-[#E3B77A]">
                        {item.category}
                      </div>
                      <div className="text-sm font-medium text-white">{item.title}</div>
                    </div>
                    <span className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-sm text-white inline-flex items-center justify-center">
                      <Expand className="w-4 h-4" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {activeItem && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-[#141414]/90 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-white rounded-[24px] overflow-hidden border border-[#E3B77A] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-[#141414] max-h-[75vh] flex items-center justify-center">
              <SafeImage
                src={activeItem.imageUrl}
                alt={activeItem.title}
                className="max-h-[75vh] w-full object-contain"
              />
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Close lightbox"
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/90 text-[#141414] hover:bg-white inline-flex items-center justify-center shadow-md"
              >
                <X className="w-5 h-5" />
              </button>

              {items.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((lightboxIndex - 1 + items.length) % items.length)
                    }
                    aria-label="Previous image"
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-[#141414] hover:bg-white inline-flex items-center justify-center shadow-md"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxIndex((lightboxIndex + 1) % items.length)}
                    aria-label="Next image"
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-[#141414] hover:bg-white inline-flex items-center justify-center shadow-md"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="px-6 py-4 flex items-center justify-between gap-4 bg-white">
              <div>
                <div className="text-xs font-medium text-[#B8610F]">{activeItem.category}</div>
                <div className="font-display text-xl font-semibold text-[#141414]">
                  {activeItem.title}
                </div>
              </div>
              <div className="text-xs text-[#6B6B6B] tabular-nums">
                {lightboxIndex + 1} / {items.length}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
