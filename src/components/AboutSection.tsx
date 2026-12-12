import React from 'react';
import { motion } from 'framer-motion';

interface AboutSectionProps {
  onReadStory: () => void;
}

export function AboutSection({ onReadStory }: AboutSectionProps) {
  return (
    <section id="about" className="bg-white py-20 sm:py-28 lg:py-32">
      <div className="max-w-[1160px] mx-auto px-5 sm:px-8 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#525252] mb-5">
          About Us
        </p>

        <motion.h2
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.6 }}
          className="font-display font-bold uppercase text-[#111111] tracking-[-0.025em] leading-[1.05] text-[clamp(2.25rem,6vw,4.75rem)]"
        >
          <span className="block">WE HELP CREATE</span>
          <span className="block">MOMENTS OF BEAUTY</span>
          <span className="block">FOR YOU AND YOUR GLOW</span>
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55, delay: 0.1 }}
          className="mt-8 sm:mt-10 max-w-2xl mx-auto text-base sm:text-lg leading-relaxed text-[#4A4A4A]"
        >
          Lumière Beauty Studio is a serene beauty sanctuary in Los Angeles,
          offering expert care for skin, nails, brows, and hair. We provide
          personalized consultations to select treatments that precisely address
          each client&apos;s individual needs.
        </motion.p>

        <div className="mt-8 sm:mt-10">
          <button
            type="button"
            onClick={onReadStory}
            className="editorial-link text-base sm:text-lg font-medium text-[#111111] cursor-pointer"
          >
            Read More
          </button>
        </div>
      </div>
    </section>
  );
}
