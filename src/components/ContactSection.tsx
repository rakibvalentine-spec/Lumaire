import React from 'react';
import { Clock, Instagram, Mail, MapPin, Phone } from 'lucide-react';
import { BusinessSettings, DayKey } from '../types/studio';
import { formatTimeDisplay } from '../lib/calendarUtils';

interface ContactSectionProps {
  settings: BusinessSettings;
}

const ORDERED_DAYS: { key: DayKey; label: string }[] = [
  { key: 'monday', label: 'Monday' },
  { key: 'tuesday', label: 'Tuesday' },
  { key: 'wednesday', label: 'Wednesday' },
  { key: 'thursday', label: 'Thursday' },
  { key: 'friday', label: 'Friday' },
  { key: 'saturday', label: 'Saturday' },
  { key: 'sunday', label: 'Sunday' },
];

export function ContactSection({ settings }: ContactSectionProps) {
  const mapQuery = encodeURIComponent(settings.address);
  const instagramHandle = settings.instagram.replace(/^@/, '');

  return (
    <section id="contact" className="px-4 sm:px-6 lg:px-8 py-12 md:py-16">
      <div className="max-w-[1320px] mx-auto">
        <div className="mb-8">
          <h2 className="font-display text-3xl sm:text-4xl lg:text-[48px] font-semibold leading-[1.1] text-[#141414]">
            Visit Our Los Angeles Studio
          </h2>
          <p className="text-base text-[#6B6B6B] mt-2">
            Conveniently located in Silver Lake on Sunset Boulevard with complimentary courtyard
            parking.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Contact & Business Hours */}
          <div className="lg:col-span-5 bg-white rounded-[24px] border border-[#E3B77A]/70 p-6 sm:p-8 shadow-luxury flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <a
                href={`https://maps.google.com/?q=${mapQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3.5 group"
              >
                <span className="w-10 h-10 rounded-full bg-[#FFF3EA] border border-[#E3B77A]/70 text-[#B8610F] flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" strokeWidth={1.75} />
                </span>
                <div>
                  <div className="text-xs font-medium text-[#6B6B6B]">Address</div>
                  <div className="text-sm sm:text-base font-medium text-[#141414] group-hover:text-[#B8610F] transition-colors">
                    {settings.address}
                  </div>
                </div>
              </a>

              <a
                href={`tel:${settings.phone.replace(/[^+\d]/g, '')}`}
                className="flex items-start gap-3.5 group"
              >
                <span className="w-10 h-10 rounded-full bg-[#FFF3EA] border border-[#E3B77A]/70 text-[#B8610F] flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" strokeWidth={1.75} />
                </span>
                <div>
                  <div className="text-xs font-medium text-[#6B6B6B]">Phone</div>
                  <div className="text-sm sm:text-base font-medium text-[#141414] group-hover:text-[#B8610F] transition-colors tabular-nums">
                    {settings.phone}
                  </div>
                </div>
              </a>

              <a href={`mailto:${settings.email}`} className="flex items-start gap-3.5 group">
                <span className="w-10 h-10 rounded-full bg-[#FFF3EA] border border-[#E3B77A]/70 text-[#B8610F] flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" strokeWidth={1.75} />
                </span>
                <div>
                  <div className="text-xs font-medium text-[#6B6B6B]">Email</div>
                  <div className="text-sm sm:text-base font-medium text-[#141414] group-hover:text-[#B8610F] transition-colors">
                    {settings.email}
                  </div>
                </div>
              </a>

              <a
                href={`https://instagram.com/${instagramHandle}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3.5 group"
              >
                <span className="w-10 h-10 rounded-full bg-[#FFF3EA] border border-[#E3B77A]/70 text-[#B8610F] flex items-center justify-center shrink-0">
                  <Instagram className="w-4 h-4" strokeWidth={1.75} />
                </span>
                <div>
                  <div className="text-xs font-medium text-[#6B6B6B]">Instagram</div>
                  <div className="text-sm sm:text-base font-medium text-[#141414] group-hover:text-[#B8610F] transition-colors">
                    {settings.instagram}
                  </div>
                </div>
              </a>
            </div>

            <div className="pt-5 border-t border-[#E3B77A]/35">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#4A2508] mb-3">
                <Clock className="w-4 h-4 text-[#B8610F]" strokeWidth={1.75} />
                <span>Business Hours</span>
              </div>
              <dl className="space-y-1.5 text-xs sm:text-sm">
                {ORDERED_DAYS.map(({ key, label }) => {
                  const sched = settings.hours[key];
                  return (
                    <div key={key} className="flex items-center justify-between gap-4">
                      <dt className="text-[#6B6B6B]">{label}</dt>
                      <dd className="font-medium text-[#141414] tabular-nums">
                        {sched?.closed
                          ? 'Closed'
                          : `${formatTimeDisplay(sched?.open || '09:00')} – ${formatTimeDisplay(
                              sched?.close || '19:00'
                            )}`}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          </div>

          {/* Embedded Google Map */}
          <div className="lg:col-span-7 rounded-[24px] overflow-hidden border border-[#E3B77A]/70 shadow-luxury min-h-[340px] bg-[#F7F6F4]">
            <iframe
              title="Lumière Beauty Studio Location Map"
              src={`https://maps.google.com/maps?q=${mapQuery}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
              className="w-full h-full min-h-[380px] border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
