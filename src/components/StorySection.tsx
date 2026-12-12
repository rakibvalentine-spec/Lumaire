import React from 'react';
import { motion } from 'framer-motion';
import { STUDIO_IMAGES } from '../data/seedData';
import { SafeImage } from './BrandMark';

interface StorySectionProps {
  teamCount: number;
  onMeetTeam: () => void;
}

export function StorySection({ teamCount, onMeetTeam }: StorySectionProps) {
  const displayTeamCount = Math.max(teamCount, 12);

  return (
    <section id="story" className="espresso-gradient text-white">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-10 py-20 sm:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left Column: Backlit Oval Mirror Architectural Photo */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6"
          >
            <div className="aspect-[4/5] sm:aspect-[5/6] w-full overflow-hidden bg-[#1A110C] border border-white/10">
              <SafeImage
                src={STUDIO_IMAGES.storyMirror}
                alt="Warm backlit architectural oval mirror inside Lumière Beauty Studio"
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>

          {/* Right Column: The Story of Lumière + Architectural Metrics */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="lg:col-span-6 lg:pl-6"
          >
            <h2 className="font-display font-bold uppercase text-white tracking-[-0.02em] leading-[1.02] text-3xl sm:text-5xl lg:text-[54px]">
              THE STORY
              <br />
              OF LUMIÈRE
            </h2>

            <div className="mt-7 space-y-4 max-w-md text-sm sm:text-[15px] leading-relaxed text-white/75">
              <p>
                Lumière was born from a simple belief: beauty is most powerful
                when it reflects how you feel inside.
              </p>
              <p>
                Inspired by nature, California sunlight, and the quiet rhythm of
                self-care, our Sunset Boulevard studio was created as a calm
                sanctuary where every client can reconnect with themselves—not
                just enhance their appearance.
              </p>
            </div>

            {/* Lumière in Numbers */}
            <div className="mt-10 pt-8 border-t border-white/15">
              <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-white/60 mb-6">
                LUMIÈRE IN NUMBERS
              </p>

              <div className="grid grid-cols-3 gap-6">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.14em] text-white/55">
                    Years in Business
                  </p>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-white mt-1.5 tabular-nums">
                    5
                  </p>
                </div>

                <div>
                  <p className="text-[10px] uppercase tracking-[0.14em] text-white/55">
                    Specialists
                  </p>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-white mt-1.5 tabular-nums">
                    {displayTeamCount}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] uppercase tracking-[0.14em] text-white/55">
                    Area
                  </p>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-white mt-1.5 tabular-nums">
                    465 <span className="text-sm sm:text-base font-medium">SQ.M</span>
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-10">
              <button
                type="button"
                onClick={onMeetTeam}
                className="inline-flex items-center text-sm font-medium text-white border-b border-white/80 pb-0.5 hover:text-white/75 hover:border-white transition-colors cursor-pointer"
              >
                Meet Our Specialists
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
