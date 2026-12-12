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
    <section id="contact" className="bg-white py-20 sm:py-28 border-t border-[#E4E4E7]">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#666666]">
              Location &amp; Hours
            </p>
            <h2 className="font-display font-bold uppercase text-[#111111] tracking-[-0.02em] text-3xl sm:text-5xl mt-2">
              VISIT OUR STUDIO
            </h2>
          </div>
          <p className="text-sm text-[#666666] max-w-md leading-relaxed">
            Located in Silver Lake on Sunset Boulevard with complimentary
            courtyard parking.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Contact & Business Hours */}
          <div className="lg:col-span-5 bg-[#F5F5F6] border border-[#E4E4E7] p-6 sm:p-8 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <a
                href={`https://maps.google.com/?q=${mapQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-4 group"
              >
                <span className="w-10 h-10 bg-white border border-[#E4E4E7] text-[#111111] flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" strokeWidth={1.5} />
                </span>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#666666]">
                    Address
                  </div>
                  <div className="text-sm sm:text-[15px] font-medium text-[#111111] group-hover:underline underline-offset-4 mt-0.5">
                    {settings.address}
                  </div>
                </div>
              </a>

              <a
                href={`tel:${settings.phone.replace(/[^+\d]/g, '')}`}
                className="flex items-start gap-4 group"
              >
                <span className="w-10 h-10 bg-white border border-[#E4E4E7] text-[#111111] flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" strokeWidth={1.5} />
                </span>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#666666]">
                    Phone
                  </div>
                  <div className="text-sm sm:text-[15px] font-medium text-[#111111] group-hover:underline underline-offset-4 tabular-nums mt-0.5">
                    {settings.phone}
                  </div>
                </div>
              </a>

              <a href={`mailto:${settings.email}`} className="flex items-start gap-4 group">
                <span className="w-10 h-10 bg-white border border-[#E4E4E7] text-[#111111] flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" strokeWidth={1.5} />
                </span>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#666666]">
                    Email
                  </div>
                  <div className="text-sm sm:text-[15px] font-medium text-[#111111] group-hover:underline underline-offset-4 mt-0.5">
                    {settings.email}
                  </div>
                </div>
              </a>

              <a
                href={`https://instagram.com/${instagramHandle}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-4 group"
              >
                <span className="w-10 h-10 bg-white border border-[#E4E4E7] text-[#111111] flex items-center justify-center shrink-0">
                  <Instagram className="w-4 h-4" strokeWidth={1.5} />
                </span>
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#666666]">
                    Instagram
                  </div>
                  <div className="text-sm sm:text-[15px] font-medium text-[#111111] group-hover:underline underline-offset-4 mt-0.5">
                    {settings.instagram}
                  </div>
                </div>
              </a>
            </div>

            <div className="pt-6 border-t border-[#E4E4E7]">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#111111] mb-4">
                <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Business Hours</span>
              </div>
              <dl className="space-y-2 text-xs sm:text-sm">
                {ORDERED_DAYS.map(({ key, label }) => {
                  const sched = settings.hours[key];
                  return (
                    <div key={key} className="flex items-center justify-between gap-4">
                      <dt className="text-[#666666]">{label}</dt>
                      <dd className="font-medium text-[#111111] tabular-nums">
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
          <div className="lg:col-span-7 overflow-hidden border border-[#E4E4E7] min-h-[380px] bg-[#F5F5F6]">
            <iframe
              title="Lumière Beauty Studio Location Map"
              src={`https://maps.google.com/maps?q=${mapQuery}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
              className="w-full h-full min-h-[380px] border-0 grayscale-[35%] contrast-[1.02]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
