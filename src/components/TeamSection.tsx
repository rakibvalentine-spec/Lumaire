import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { TeamMember } from '../types/studio';
import { SafeImage } from './BrandMark';

interface TeamSectionProps {
  team: TeamMember[];
  loading: boolean;
  onBookWithMember: (member: TeamMember) => void;
}

export function TeamSection({ team, loading, onBookWithMember }: TeamSectionProps) {
  const activeTeam = team.filter((m) => m.active);

  return (
    <section id="team" className="bg-white py-20 sm:py-28 border-t border-[#E4E4E7]">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#666666]">
              Our Artisans
            </p>
            <h2 className="font-display font-bold uppercase text-[#111111] tracking-[-0.02em] text-3xl sm:text-5xl mt-2">
              MEET THE TEAM
            </h2>
          </div>
          <p className="text-sm text-[#666666] max-w-md leading-relaxed">
            Licensed estheticians, editorial hair colorists, and brow artists
            committed to calm, unhurried care.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="aspect-[3/4] bg-[#F5F5F6] border border-[#E4E4E7] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {activeTeam.map((member) => (
              <article
                key={member.id}
                className="group bg-white border border-[#E4E4E7] flex flex-col"
              >
                <div className="aspect-[4/5] w-full overflow-hidden bg-[#F5F5F6]">
                  <SafeImage
                    src={member.photoUrl}
                    alt={`${member.name} — ${member.role}`}
                    className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-103"
                  />
                </div>
                <div className="p-6 flex flex-col flex-1 justify-between">
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#666666]">
                      {member.role}
                    </p>
                    <h3 className="font-display text-xl font-bold uppercase text-[#111111] mt-1">
                      {member.name}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-[#666666] leading-relaxed mt-3">
                      {member.bio}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[#E4E4E7]">
                    <button
                      type="button"
                      onClick={() => onBookWithMember(member)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-[#111111] hover:underline underline-offset-4 cursor-pointer"
                    >
                      Book with {member.name.split(' ')[0]}
                      <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
