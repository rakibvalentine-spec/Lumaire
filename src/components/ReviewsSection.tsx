import React, { useRef } from 'react';
import { ArrowLeft, ArrowRight, Quote, Star } from 'lucide-react';
import { Review } from '../types/studio';

interface ReviewsSectionProps {
  reviews: Review[];
  loading: boolean;
}

export function ReviewsSection({ reviews, loading }: ReviewsSectionProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollBy = (dir: 'prev' | 'next') => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({
      left: dir === 'next' ? 380 : -380,
      behavior: 'smooth',
    });
  };

  return (
    <section id="reviews" className="px-4 sm:px-6 lg:px-8 py-12 md:py-16">
      <div className="max-w-[1320px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[48px] font-semibold leading-[1.1] text-[#141414]">
              Customer Reviews
            </h2>
            <p className="text-base text-[#6B6B6B] mt-2">
              Real words from guests who made Lumière part of their wellness ritual.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => scrollBy('prev')}
              aria-label="Previous reviews"
              className="w-11 h-11 rounded-full border border-[#B8610F] text-[#B8610F] bg-white hover:bg-[#FFF3EA] inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8610F]"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => scrollBy('next')}
              aria-label="Next reviews"
              className="w-11 h-11 rounded-full bg-[#B8610F] hover:bg-[#8F4A08] text-white inline-flex items-center justify-center transition-colors shadow-luxury focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A2508]"
            >
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-[220px] rounded-[24px] bg-white/70 border border-[#E3B77A]/40 animate-pulse"
              />
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="bg-white rounded-[24px] border border-[#E3B77A]/60 p-10 text-center text-[#6B6B6B]">
            Verified client reviews will appear here soon.
          </div>
        ) : (
          <div
            ref={scrollRef}
            className="flex gap-6 overflow-x-auto snap-x snap-mandatory pb-3 scroll-smooth"
          >
            {reviews.map((review) => (
              <article
                key={review.id}
                className="snap-start shrink-0 w-[300px] sm:w-[370px] bg-white rounded-[24px] border border-[#E3B77A]/70 p-6 shadow-luxury flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className="flex items-center gap-1"
                      aria-label={`Rated ${review.rating} out of 5 stars`}
                    >
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${
                            i < review.rating
                              ? 'text-[#B8610F] fill-[#B8610F]'
                              : 'text-[#E3B77A]/40'
                          }`}
                        />
                      ))}
                    </div>
                    <Quote className="w-5 h-5 text-[#E3B77A]" strokeWidth={1.5} />
                  </div>
                  <p className="text-sm sm:text-[15px] text-[#141414] leading-relaxed">
                    “{review.comment}”
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-[#E3B77A]/25 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#4A2508]">{review.clientName}</span>
                  <span className="text-[#6B6B6B]">
                    {review.serviceName} · {review.dateLabel}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
