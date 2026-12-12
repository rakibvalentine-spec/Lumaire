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
        text: 'Thank you for joining the Lumière journal.',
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
    <footer className="espresso-gradient text-white">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-10 pt-16 sm:pt-20 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-14 border-b border-white/15">
          {/* Brand & Newsletter */}
          <div className="md:col-span-5 space-y-5">
            <BrandLogo variant="light" />
            <p className="text-base text-white/80 max-w-sm leading-relaxed">
              A calm, sunlit beauty sanctuary in Los Angeles dedicated to
              bare-skin radiance, effortless hair, and mindful self-care.
            </p>

            <form onSubmit={handleSubscribe} className="max-w-md pt-1">
              <label
                htmlFor="footer-newsletter"
                className="block text-xs font-semibold uppercase tracking-[0.16em] text-white/75 mb-2.5"
              >
                Studio Journal &amp; Seasonal Offers
              </label>
              <div className="flex items-stretch border border-white/30 bg-white/5 focus-within:border-white/80">
                <input
                  id="footer-newsletter"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="flex-1 min-w-0 bg-transparent px-4 py-3 text-base text-white placeholder:text-white/55 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-3 bg-white text-[#111111] hover:bg-white/90 disabled:opacity-60 text-sm font-semibold uppercase tracking-[0.12em] transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>Subscribe</span>
                </button>
              </div>
              {statusMsg && (
                <p
                  className={`mt-2.5 text-sm flex items-center gap-1.5 ${
                    statusMsg.type === 'ok' ? 'text-emerald-300' : 'text-red-300'
                  }`}
                >
                  {statusMsg.type === 'ok' && <Check className="w-4 h-4" />}
                  <span>{statusMsg.text}</span>
                </p>
              )}
            </form>
          </div>

          {/* Link Columns */}
          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-white/75 mb-4">
              Services
            </h3>
            <ul className="space-y-3 text-base text-white/85">
              <li>
                <a href="#services" className="hover:text-white transition-colors">
                  Facial &amp; Skincare
                </a>
              </li>
              <li>
                <a href="#services" className="hover:text-white transition-colors">
                  Haircut &amp; Styling
                </a>
              </li>
              <li>
                <a href="#services" className="hover:text-white transition-colors">
                  Nails &amp; Manicure
                </a>
              </li>
              <li>
                <a href="#services" className="hover:text-white transition-colors">
                  Brows &amp; Lashes
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-white/75 mb-4">
              Studio
            </h3>
            <ul className="space-y-3 text-base text-white/85">
              <li>
                <a href="#about" className="hover:text-white transition-colors">
                  About Us
                </a>
              </li>
              <li>
                <a href="#story" className="hover:text-white transition-colors">
                  Our Story
                </a>
              </li>
              <li>
                <a href="#reviews" className="hover:text-white transition-colors">
                  Real Results
                </a>
              </li>
              <li>
                <a href="#team" className="hover:text-white transition-colors">
                  Specialists
                </a>
              </li>
              <li>
                <a href="#gallery" className="hover:text-white transition-colors">
                  Gallery
                </a>
              </li>
              <li>
                <a href="#booking" className="hover:text-white transition-colors">
                  Book Appointment
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3.5">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-white/75 mb-4">
              Contact
            </h3>
            <a
              href={`tel:${settings.phone.replace(/[^+\d]/g, '')}`}
              className="flex items-center gap-2.5 text-base text-white/85 hover:text-white transition-colors"
            >
              <Phone className="w-4 h-4 text-white/70 shrink-0" strokeWidth={1.5} />
              <span className="tabular-nums">{settings.phone}</span>
            </a>
            <a
              href={`mailto:${settings.email}`}
              className="flex items-center gap-2.5 text-base text-white/85 hover:text-white transition-colors"
            >
              <Mail className="w-4 h-4 text-white/70 shrink-0" strokeWidth={1.5} />
              <span className="truncate">{settings.email}</span>
            </a>
            <div className="flex items-start gap-2.5 text-base text-white/80">
              <MapPin className="w-4 h-4 text-white/70 shrink-0 mt-1" strokeWidth={1.5} />
              <span>{settings.address}</span>
            </div>

            <div className="pt-3 flex items-center gap-3">
              <a
                href={`https://instagram.com/${instagramHandle}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-10 h-10 border border-white/30 text-white/90 hover:bg-white hover:text-[#111111] hover:border-white inline-flex items-center justify-center transition-colors"
              >
                <Instagram className="w-4 h-4" strokeWidth={1.5} />
              </a>
              <a
                href={`mailto:${settings.email}`}
                aria-label="Email Lumière Beauty Studio"
                className="w-10 h-10 border border-white/30 text-white/90 hover:bg-white hover:text-[#111111] hover:border-white inline-flex items-center justify-center transition-colors"
              >
                <Mail className="w-4 h-4" strokeWidth={1.5} />
              </a>
            </div>
          </div>
        </div>

        <div className="pt-7 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-white/70">
          <span>
            © {new Date().getFullYear()} {settings.studioName}. All rights reserved.
          </span>
          <span>
            Lumière Beauty Studio is a fictional business created for design practice.
          </span>
        </div>
      </div>
    </footer>
  );
}
