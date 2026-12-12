import React, { useEffect, useState } from 'react';
import {
  DEFAULT_GALLERY,
  DEFAULT_REVIEWS,
  DEFAULT_SERVICES,
  DEFAULT_SETTINGS,
  DEFAULT_TEAM,
} from './data/seedData';
import {
  fetchApprovedReviews,
  fetchPublicGallery,
  fetchPublicServices,
  fetchPublicSettings,
  fetchPublicTeam,
} from './lib/firestorePublic';
import { BusinessSettings, GalleryItem, Review, Service, TeamMember } from './types/studio';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { AboutSection } from './components/AboutSection';
import { ServicesSection } from './components/ServicesSection';
import { ReviewsSection } from './components/ReviewsSection';
import { StorySection } from './components/StorySection';
import { BookingSection } from './components/BookingSection';
import { TeamSection } from './components/TeamSection';
import { GallerySection } from './components/GallerySection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';

export default function App() {
  const [services, setServices] = useState<Service[]>(DEFAULT_SERVICES);
  const [team, setTeam] = useState<TeamMember[]>(DEFAULT_TEAM);
  const [gallery, setGallery] = useState<GalleryItem[]>(DEFAULT_GALLERY);
  const [reviews, setReviews] = useState<Review[]>(DEFAULT_REVIEWS);
  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  const [preselectedServiceId, setPreselectedServiceId] = useState<string | null>(null);
  const [preselectedStaffId, setPreselectedStaffId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      fetchPublicServices(),
      fetchPublicTeam(),
      fetchPublicGallery(),
      fetchApprovedReviews(),
      fetchPublicSettings(),
    ])
      .then(([svcRes, teamRes, galRes, revRes, setRes]) => {
        if (!active) return;
        if (svcRes.status === 'fulfilled') setServices(svcRes.value);
        if (teamRes.status === 'fulfilled') setTeam(teamRes.value);
        if (galRes.status === 'fulfilled') setGallery(galRes.value);
        if (revRes.status === 'fulfilled') setReviews(revRes.value);
        if (setRes.status === 'fulfilled') setSettings(setRes.value);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectService = (service: Service) => {
    setPreselectedServiceId(service.id);
    scrollToSection('booking');
  };

  const handleBookWithMember = (member: TeamMember) => {
    setPreselectedStaffId(member.id);
    scrollToSection('booking');
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-white text-[#111111]">
        <Navbar onBookClick={() => scrollToSection('booking')} />

        <main>
          <HeroSection
            settings={settings}
            onBookClick={() => scrollToSection('booking')}
            onExploreServices={() => scrollToSection('services')}
          />

          <AboutSection onReadStory={() => scrollToSection('story')} />

          <ServicesSection
            services={services}
            loading={loading}
            onSelectService={handleSelectService}
          />

          <ReviewsSection reviews={reviews} loading={loading} />

          <StorySection
            teamCount={team.filter((t) => t.active).length}
            onMeetTeam={() => scrollToSection('team')}
          />

          <BookingSection
            services={services}
            team={team}
            settings={settings}
            preselectedServiceId={preselectedServiceId}
            preselectedStaffId={preselectedStaffId}
          />

          <TeamSection
            team={team}
            loading={loading}
            onBookWithMember={handleBookWithMember}
          />

          <GallerySection items={gallery} loading={loading} />

          <ContactSection settings={settings} />
        </main>

        <Footer settings={settings} />
      </div>
    </ErrorBoundary>
  );
}
