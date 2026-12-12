import React from 'react';
import { motion } from 'framer-motion';
import { InlineBracket } from './BrandMark';

interface AboutSectionProps {
  onReadStory: () => void;
}

export function AboutSection({ onReadStory }: AboutSectionProps) {
  return (
    <section id="about" className="bg-white py-20 sm:py-28 lg:py-32">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 text-center">
        <motion.h2
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.6 }}
          className="font-display font-bold uppercase text-[#111111] tracking-[-0.025em] leading-[1.06] text-[clamp(2rem,6vw,4.75rem)]"
        >
          <span className="block">
            WE
            <InlineBracket lines={['ABOUT US']} />
            HELP CREATE
          </span>
          <span className="block">MOMENTS OF BEAUTY</span>
          <span className="block">
            FOR YOU
            <InlineBracket lines={['ABOUT US']} />
            AND
          </span>
          <span className="block">
            YOUR GLOW
            <InlineBracket lines={['ABOUT US']} />
          </span>
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55, delay: 0.1 }}
          className="mt-8 sm:mt-10 max-w-lg mx-auto text-sm sm:text-[15px] leading-relaxed text-[#666666]"
        >
          Lumière Beauty Studio is a serene beauty sanctuary in Los Angeles,
          offering expert care for skin, nails, brows, and hair. We provide
          personalized consultations to select treatments that precisely address
          each client&apos;s individual needs.
        </motion.p>

        <div className="mt-7 sm:mt-8">
          <button
            type="button"
            onClick={onReadStory}
            className="editorial-link text-sm sm:text-[15px] font-medium text-[#111111] cursor-pointer"
          >
            Read More
          </button>
        </div>
      </div>
    </section>
  );
}
