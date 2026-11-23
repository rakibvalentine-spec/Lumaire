import React from 'react';
import { ArrowRight } from 'lucide-react';
import { TeamMember } from '../types/studio';
import { SafeImage } from './BrandMark';

interface TeamSectionProps {
  team: TeamMember[];
  loading: boolean;
  onBookWithMember: (member: TeamMember) => void;
}

export function TeamSection({ team, loading, onBookWithMember }: TeamSectionProps) {
  return (
    <section id="team" className="px-4 sm:px-6 lg:px-8 py-12 md:py-16">
      <div className="max-w-[1320px] mx-auto">
        <div className="max-w-2xl mb-8">
          <h2 className="font-display text-3xl sm:text-4xl lg:text-[48px] font-semibold leading-[1.1] text-[#141414]">
            Meet Our Team
          </h2>
          <p className="text-base text-[#6B6B6B] mt-2">
            Warm, licensed specialists dedicated to thoughtful craft and restorative results.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-[420px] rounded-[24px] bg-white/70 border border-[#E3B77A]/40 animate-pulse"
              />
            ))}
          </div>
        ) : team.length === 0 ? (
          <div className="bg-white rounded-[24px] border border-[#E3B77A]/60 p-10 text-center text-[#6B6B6B]">
            Team profiles will appear here once added.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {team.map((member) => {
              const firstName = member.name.split(' ')[0];
              return (
                <article
                  key={member.id}
                  className="bg-white rounded-[24px] border border-[#E3B77A]/70 shadow-luxury overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[4/4] overflow-hidden bg-[#F7F6F4]">
                      <SafeImage
                        src={member.photoUrl}
                        alt={`${member.name} — ${member.role}`}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <div className="p-6 pb-4">
                      <div className="text-xs font-medium text-[#B8610F] mb-1">
                        {member.role}
                      </div>
                      <h3 className="font-display text-2xl font-semibold text-[#141414]">
                        {member.name}
                      </h3>
                      <p className="text-sm text-[#6B6B6B] mt-2 leading-relaxed">
                        {member.bio}
                      </p>
                    </div>
                  </div>
                  <div className="px-6 pb-6 pt-2">
                    <button
                      type="button"
                      onClick={() => onBookWithMember(member)}
                      className="inline-flex items-center gap-2 text-sm font-medium text-[#4A2508] hover:text-[#B8610F] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8610F] rounded"
                    >
                      <span>Book with {firstName}</span>
                      <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
