import React, { useState } from 'react';
import { Check, Instagram, Loader2, Mail, MapPin, Phone } from 'lucide-react';
import { BusinessSettings } from '../types/studio';
import { subscribeNewsletter } from '../lib/firestorePublic';
import { isValidEmail } from '../lib/validation';
import { BrandLogo } from './BrandMark';

interface FooterProps {
  settings: BusinessSettings;
}

export function Footer({ settings }: FooterProps) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setStatusMsg({ type: 'err', text: 'Please enter a valid email address.' });
      return;
    }
    setSubmitting(true);
    setStatusMsg(null);
    try {
      await subscribeNewsletter(email);
      setEmail('');
      setStatusMsg({
        type: 'ok',
        text: 'Thank you for joining the Lumière wellness journal.',
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to subscribe right now.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const instagramHandle = settings.instagram.replace(/^@/, '');

  return (
    <footer className="px-4 sm:px-6 lg:px-8 pt-10 pb-8">
      <div className="max-w-[1320px] mx-auto bg-white rounded-[24px] border border-[#E3B77A]/70 shadow-luxury overflow-hidden">
        <div className="p-6 sm:p-10 lg:p-12 grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Brand & Newsletter */}
          <div className="md:col-span-5 space-y-4">
            <BrandLogo />
            <p className="text-sm text-[#6B6B6B] max-w-sm leading-relaxed">
              Your trusted beauty and wellness sanctuary in Los Angeles for healthier hair, radiant
              skin, and mindful restoration.
            </p>

            <form onSubmit={handleSubscribe} className="max-w-sm pt-2">
              <label htmlFor="footer-newsletter" className="sr-only">
                Subscribe to studio updates
              </label>
              <div className="flex items-center rounded-full border border-[#E3B77A] bg-[#F7F6F4] p-1 focus-within:ring-2 focus-within:ring-[#B8610F]">
                <input
                  id="footer-newsletter"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="flex-1 min-w-0 bg-transparent px-4 py-2 text-sm text-[#141414] placeholder:text-[#6B6B6B] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-full bg-[#B8610F] hover:bg-[#8F4A08] disabled:opacity-60 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
                >
                  {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                  <span>Subscribe</span>
                </button>
              </div>
              {statusMsg && (
                <p
                  className={`mt-2 text-xs flex items-center gap-1 ${
                    statusMsg.type === 'ok' ? 'text-emerald-700' : 'text-red-600'
                  }`}
                >
                  {statusMsg.type === 'ok' && <Check className="w-3.5 h-3.5" />}
                  <span>{statusMsg.text}</span>
                </p>
              )}
            </form>
          </div>

          {/* Link Columns */}
          <div className="md:col-span-2">
            <h3 className="font-display text-base font-semibold text-[#141414] mb-3">
              Services
            </h3>
            <ul className="space-y-2 text-sm text-[#6B6B6B]">
              <li>
                <a href="#services" className="hover:text-[#B8610F] transition-colors">
                  Haircut &amp; Styling
                </a>
              </li>
              <li>
                <a href="#services" className="hover:text-[#B8610F] transition-colors">
                  Facial &amp; Skincare
                </a>
              </li>
              <li>
                <a href="#services" className="hover:text-[#B8610F] transition-colors">
                  Nails &amp; Manicure
                </a>
              </li>
              <li>
                <a href="#services" className="hover:text-[#B8610F] transition-colors">
                  Brows &amp; Lashes
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-display text-base font-semibold text-[#141414] mb-3">
              Studio
            </h3>
            <ul className="space-y-2 text-sm text-[#6B6B6B]">
              <li>
                <a href="#about" className="hover:text-[#B8610F] transition-colors">
                  About Us
                </a>
              </li>
              <li>
                <a href="#gallery" className="hover:text-[#B8610F] transition-colors">
                  Gallery
                </a>
              </li>
              <li>
                <a href="#team" className="hover:text-[#B8610F] transition-colors">
                  Meet Our Team
                </a>
              </li>
              <li>
                <a href="#reviews" className="hover:text-[#B8610F] transition-colors">
                  Client Reviews
                </a>
              </li>
              <li>
                <a href="#booking" className="hover:text-[#B8610F] transition-colors">
                  Book Appointment
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h3 className="font-display text-base font-semibold text-[#141414] mb-3">
              Contact
            </h3>
            <a
              href={`tel:${settings.phone.replace(/[^+\d]/g, '')}`}
              className="flex items-center gap-2 text-sm text-[#6B6B6B] hover:text-[#B8610F] transition-colors"
            >
              <Phone className="w-4 h-4 text-[#B8610F] shrink-0" />
              <span className="tabular-nums">{settings.phone}</span>
            </a>
            <a
              href={`mailto:${settings.email}`}
              className="flex items-center gap-2 text-sm text-[#6B6B6B] hover:text-[#B8610F] transition-colors"
            >
              <Mail className="w-4 h-4 text-[#B8610F] shrink-0" />
              <span className="truncate">{settings.email}</span>
            </a>
            <div className="flex items-start gap-2 text-sm text-[#6B6B6B]">
              <MapPin className="w-4 h-4 text-[#B8610F] shrink-0 mt-0.5" />
              <span>{settings.address}</span>
            </div>

            <div className="pt-2 flex items-center gap-2.5">
              <a
                href={`https://instagram.com/${instagramHandle}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-9 h-9 rounded-full border border-[#E3B77A] text-[#4A2508] hover:bg-[#B8610F] hover:text-white hover:border-[#B8610F] inline-flex items-center justify-center transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href={`mailto:${settings.email}`}
                aria-label="Email Lumière Beauty Studio"
                className="w-9 h-9 rounded-full border border-[#E3B77A] text-[#4A2508] hover:bg-[#B8610F] hover:text-white hover:border-[#B8610F] inline-flex items-center justify-center transition-colors"
              >
                <Mail className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>

        <div className="bg-[#8F4A08] text-[#FFF3EA] px-6 py-3.5 text-center text-xs flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            © {new Date().getFullYear()} {settings.studioName}. All rights reserved.
          </span>
          <span className="text-[#FFF3EA]/85">
            Lumière Beauty Studio is a fictional business created for design practice.
          </span>
        </div>
      </div>
    </footer>
  );
}
