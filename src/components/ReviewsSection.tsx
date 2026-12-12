import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { Review } from '../types/studio';
import { STUDIO_IMAGES } from '../data/seedData';
import { InlineBracket, SafeImage } from './BrandMark';

interface ReviewsSectionProps {
  reviews: Review[];
  loading: boolean;
}

function getReviewThumbnails(serviceName: string, index: number): [string, string] {
  const lower = serviceName.toLowerCase();
  if (lower.includes('hair') || lower.includes('balayage') || lower.includes('blowout')) {
    return [STUDIO_IMAGES.hair, STUDIO_IMAGES.hero];
  }
  if (lower.includes('lash') || lower.includes('brow')) {
    return [STUDIO_IMAGES.brows, STUDIO_IMAGES.resultsGlow];
  }
  if (lower.includes('nail') || lower.includes('manicure') || lower.includes('pedicure')) {
    return [STUDIO_IMAGES.nails, STUDIO_IMAGES.body];
  }
  return index % 2 === 0
    ? [STUDIO_IMAGES.resultsGlow, STUDIO_IMAGES.facial]
    : [STUDIO_IMAGES.facial, STUDIO_IMAGES.resultsGlow];
}

export function ReviewsSection({ reviews, loading }: ReviewsSectionProps) {
  const approved = useMemo(() => reviews.filter((r) => r.approved), [reviews]);
  const [page, setPage] = useState(0);

  const pageSize = 2;
  const totalPages = Math.max(1, Math.ceil(approved.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const displayed = approved.slice(safePage * pageSize, safePage * pageSize + pageSize);

  const avgRating = useMemo(() => {
    if (approved.length === 0) return '4.9';
    const sum = approved.reduce((acc, r) => acc + (Number(r.rating) || 5), 0);
    return (sum / approved.length).toFixed(1);
  }, [approved]);

  return (
    <section id="reviews" className="bg-white py-20 sm:py-28">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        {/* Monumental Bracketed Editorial Headline */}
        <div className="text-center mb-12 sm:mb-16">
          <h2 className="font-display font-bold uppercase text-[#111111] tracking-[-0.025em] leading-[1.06] text-[clamp(1.85rem,5vw,3.9rem)]">
            <span className="block">
              REAL
              <InlineBracket lines={[avgRating, 'AVERAGE', 'RATING']} />
              RESULTS
            </span>
            <span className="block">NO FILTERS NO RETOUCHING</span>
            <span className="block">
              JUST
              <InlineBracket lines={['1600+', 'REVIEWS']} />
              REAL PEOPLE
            </span>
          </h2>
        </div>

        {/* 2-Column Editorial Review Cards */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-80 border border-[#E4E4E7] bg-[#F5F5F6] animate-pulse"
              />
            ))}
          </div>
        ) : approved.length === 0 ? (
          <div className="border border-[#E4E4E7] p-12 text-center text-sm text-[#666666]">
            Client testimonials will appear here once approved.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {displayed.map((review, idx) => {
                const [thumbA, thumbB] = getReviewThumbnails(
                  review.serviceName,
                  safePage * pageSize + idx
                );
                const numericScore = Number(review.rating || 5).toFixed(1);

                return (
                  <article
                    key={review.id}
                    className="bg-white border border-[#E4E4E7] p-6 sm:p-8 flex flex-col justify-between min-h-[340px]"
                  >
                    <div>
                      {/* Rating Row */}
                      <div className="flex items-center gap-2 mb-5">
                        <div className="flex items-center gap-0.5" aria-label={`${numericScore} out of 5 stars`}>
                          {Array.from({ length: 5 }).map((_, starIdx) => (
                            <Star
                              key={starIdx}
                              className={`w-3.5 h-3.5 ${
                                starIdx < Math.round(review.rating)
                                  ? 'fill-[#111111] text-[#111111]'
                                  : 'text-[#D4D4D8]'
                              }`}
                              strokeWidth={1.5}
                            />
                          ))}
                        </div>
                        <span className="text-xs font-semibold text-[#111111] tabular-nums">
                          {numericScore}
                        </span>
                      </div>

                      {/* Review Text */}
                      <p className="text-sm sm:text-[15px] leading-relaxed text-[#444444]">
                        {review.comment}
                      </p>

                      {/* Paired Unretouched Results Thumbnails */}
                      <div className="mt-6 flex items-center gap-2">
                        <div className="w-20 h-20 overflow-hidden bg-[#F5F5F6] border border-[#E4E4E7]">
                          <SafeImage
                            src={thumbA}
                            alt={`${review.serviceName} result before and glow`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="w-20 h-20 overflow-hidden bg-[#F5F5F6] border border-[#E4E4E7]">
                          <SafeImage
                            src={thumbB}
                            alt={`${review.serviceName} real client finish`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Client Meta */}
                    <div className="mt-6 pt-4 border-t border-[#E4E4E7]">
                      <p className="text-sm font-semibold text-[#111111]">
                        {review.clientName}
                      </p>
                      <p className="text-xs text-[#666666] mt-0.5">
                        {review.serviceName}
                        {review.dateLabel ? ` · ${review.dateLabel}` : ''}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Minimal Pagination Dots & Arrow Controls */}
            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-between">
                <div className="flex items-center gap-2" role="tablist" aria-label="Review pages">
                  {Array.from({ length: totalPages }).map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setPage(idx)}
                      aria-label={`Show review page ${idx + 1}`}
                      aria-selected={safePage === idx}
                      className={`h-1.5 transition-all cursor-pointer ${
                        safePage === idx
                          ? 'w-6 bg-[#111111]'
                          : 'w-1.5 bg-[#D4D4D8] hover:bg-[#999999]'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((p) => (p - 1 + totalPages) % totalPages)}
                    className="w-10 h-10 border border-[#E4E4E7] hover:border-[#111111] flex items-center justify-center text-[#111111] transition-colors cursor-pointer"
                    aria-label="Previous reviews"
                  >
                    <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((p) => (p + 1) % totalPages)}
                    className="w-10 h-10 bg-[#111111] hover:bg-[#2B1E16] text-white flex items-center justify-center transition-colors cursor-pointer"
                    aria-label="Next reviews"
                  >
                    <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
