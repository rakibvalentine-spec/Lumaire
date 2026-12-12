import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandMark';

interface NavbarProps {
  onBookClick: () => void;
}

const NAV_LINKS = [
  { label: 'About Us', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Reviews', href: '#reviews' },
  { label: 'Story', href: '#story' },
  { label: 'Contact', href: '#contact' },
];

export function Navbar({ onBookClick }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNavClick = (href: string) => {
    setMobileOpen(false);
    const id = href.replace('#', '');
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-white/95 backdrop-blur-md border-b border-[#E4E4E7] py-3.5'
          : 'bg-gradient-to-b from-black/35 to-transparent py-5 sm:py-6'
      }`}
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-10">
        <nav
          aria-label="Primary Navigation"
          className="flex items-center justify-between gap-6"
        >
          {/* Left Zone: Brand Wordmark */}
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="shrink-0 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#111111]"
            aria-label="Lumière Beauty Studio Home"
          >
            <BrandLogo variant={scrolled ? 'dark' : 'light'} compact />
          </a>

          {/* Center Zone: Clean Uppercase Micro-Tracked Links */}
          <ul className="hidden lg:flex items-center gap-8">
            {NAV_LINKS.map((link) => (
              <li key={link.href} className="shrink-0">
                <a
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(link.href);
                  }}
                  className={`text-[11px] font-medium uppercase tracking-[0.16em] whitespace-nowrap transition-colors ${
                    scrolled
                      ? 'text-[#525252] hover:text-[#111111]'
                      : 'text-white/90 hover:text-white'
                  }`}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          {/* Right Zone: Editorial Glass / Carbon CTA */}
          <div className="hidden lg:flex items-center shrink-0">
            <button
              type="button"
              onClick={onBookClick}
              className={`px-5 py-2.5 text-xs font-medium tracking-[0.04em] whitespace-nowrap shrink-0 rounded-[2px] transition-all cursor-pointer ${
                scrolled
                  ? 'bg-[#111111] text-white hover:bg-[#2B1E16]'
                  : 'bg-white/15 hover:bg-white/25 text-white border border-white/30 backdrop-blur-md'
              }`}
            >
              Book an Appointment
            </button>
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className={`lg:hidden p-2 rounded-[2px] transition-colors cursor-pointer ${
              scrolled
                ? 'text-[#111111] hover:bg-[#F5F5F6]'
                : 'text-white hover:bg-white/15'
            }`}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="w-5 h-5" strokeWidth={1.5} />
            ) : (
              <Menu className="w-5 h-5" strokeWidth={1.5} />
            )}
          </button>
        </nav>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden mt-4 bg-white border border-[#E4E4E7] p-6 shadow-editorial">
            <ul className="flex flex-col divide-y divide-[#E4E4E7]">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick(link.href);
                    }}
                    className="block py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-[#111111] hover:text-[#666666] transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onBookClick();
              }}
              className="mt-5 w-full py-3.5 px-5 bg-[#111111] hover:bg-[#2B1E16] text-white text-xs font-medium uppercase tracking-[0.14em] rounded-[2px] transition-colors cursor-pointer"
            >
              Book an Appointment
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
