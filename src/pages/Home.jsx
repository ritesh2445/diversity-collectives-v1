import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { 
  ArrowRight, 
  ArrowUpRight, 
  MapPin, 
  Clock, 
  Phone, 
  Heart, 
  ShieldCheck, 
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Users,
  Award,
  Check,
  Lock,
  Gift,
  Star,
  Activity,
  X,
  Send,
  AlertCircle
} from 'lucide-react';
import { 
  orgInfo, 
  programsList, 
  communityGroups,
  liveEvents,
  annualSignatureEvents,
  specialEngagements,
  sponsorsList,
  businessDirectorySeed 
} from '../data/dcvcData';
import { cmsStore } from '../services/cmsStore';
import AnimatedCounter from '../components/AnimatedCounter';
import CardSpotlight from '../components/CardSpotlight';
import AutoSlideImage from '../components/AutoSlideImage.jsx';
import NewsletterSignup from '../components/NewsletterSignup';
import ImpactAutoPopups from '../components/ImpactAutoPopups';
import HomeCalendarSection from '../components/HomeCalendarSection';
import HivScreeningBookingSection from '../components/HivScreeningBookingSection';
import UpcomingWeekSection from '../components/UpcomingWeekSection';
import FlexSpaceBookingSection from '../components/FlexSpaceBookingSection';
import { usePageMeta } from '../utils/seo';
import {
  getActiveHeroTheme,
  subscribeToHeroTheme
} from '../services/heroThemeStore';
import HeroShowcase from '../components/HeroShowcase';
import MobileCarousel from '../components/MobileCarousel.jsx';
import { DEFAULT_PAGE_BLOCKS, upgradeOrNormalizePageLayout } from '../data/siteDefaults';
import { parseEventDate, getLocalizedMonthAbbr, isUpcomingEvent, sortHomepageEvents } from '../utils/eventDates';
import { normalizeScheduleTitleKey } from '../utils/recurringSchedule';
import { translationService } from '../services/translationService';
import { submitContact } from '../services/api';
import { useVolunteerPathwayState } from '../hooks/useVolunteerPathwayEnabled';

export default function Home() {
  const { enabled: volunteerEnabled } = useVolunteerPathwayState();
  usePageMeta({
    title: 'You Are Welcome Here',
    description: 'Diversity Collective Ventura County is a 501(c)(3) nonprofit providing advocacy, visibility, safety, and wellness for the LGBTQ+ community throughout Ventura County.',
    canonicalPath: '/'
  });

  const [currentLang, setCurrentLang] = useState(() => translationService.getLanguage?.() || 'en');
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const [storyForm, setStoryForm] = useState({ name: '', email: '', city: '', story: '', consent: false });
  const [storyStatus, setStoryStatus] = useState('idle');
  const [storyStatusMsg, setStoryStatusMsg] = useState('');

  const handleStorySubmit = async (e) => {
    e.preventDefault();
    if (!storyForm.name.trim()) {
      setStoryStatus('error');
      setStoryStatusMsg('Please enter your name or preferred alias.');
      return;
    }
    if (!storyForm.email.trim() || !storyForm.email.includes('@')) {
      setStoryStatus('error');
      setStoryStatusMsg('Please enter a valid email address.');
      return;
    }
    if (!storyForm.story.trim() || storyForm.story.trim().length < 10) {
      setStoryStatus('error');
      setStoryStatusMsg('Please share at least a few words (10+ characters) for your story.');
      return;
    }
    if (!storyForm.consent) {
      setStoryStatus('error');
      setStoryStatusMsg('Please confirm permission for DCVC to review your story submission.');
      return;
    }

    setStoryStatus('loading');
    const composedMessage = [
      storyForm.city.trim() ? `City / Area: ${storyForm.city.trim()}` : '',
      `Community Story:\n${storyForm.story.trim()}`
    ].filter(Boolean).join('\n\n');

    const res = await submitContact({
      name: storyForm.name.trim(),
      email: storyForm.email.trim(),
      topic: 'Community Story Submission',
      subject: 'Community Story Submission',
      message: composedMessage
    });

    if (res.success) {
      setStoryStatus('success');
      setStoryStatusMsg(res.message || 'Thank you! Your story has been received by our DCVC team.');
      setStoryForm({ name: '', email: '', city: '', story: '', consent: false });
      try {
        confetti({ particleCount: 55, spread: 65, origin: { y: 0.6 }, disableForReducedMotion: true });
      } catch {
        // Safe fallback
      }
    } else {
      setStoryStatus('error');
      setStoryStatusMsg(res.message || 'Unable to submit your story right now. Please try again or email info@diversitycollective.org.');
    }
  };

  useEffect(() => {
    return translationService.subscribe((lang) => setCurrentLang(lang));
  }, []);

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedDonationTier, setSelectedDonationTier] = useState(50);
  const [donationFreq, setDonationFreq] = useState('once');
  const [customDonation, setCustomDonation] = useState('');
  const [selectedEventCategory, setSelectedEventCategory] = useState('all');
  const [cmsPrograms, setCmsPrograms] = useState(() => cmsStore.getPrograms() || programsList);
  const [cmsSpecialEngagements, setCmsSpecialEngagements] = useState(() => cmsStore.getSpecialEngagements() || specialEngagements);
  const [cmsEvents, setCmsEvents] = useState(() => cmsStore.getEvents() || liveEvents);
  const [cmsSponsors, setCmsSponsors] = useState(() => cmsStore.getSponsors() || sponsorsList);
  const [cmsSettings, setCmsSettings] = useState(() => cmsStore.getSettings() || orgInfo);
  const [activeThemeId, setActiveThemeId] = useState(getActiveHeroTheme);

  useEffect(() => {
    const unsubscribe = cmsStore.subscribe((data) => {
      setCmsPrograms(cmsStore.getPrograms());
      setCmsSpecialEngagements(cmsStore.getSpecialEngagements());
      setCmsEvents(cmsStore.getEvents());
      setCmsSponsors(cmsStore.getSponsors());
      setCmsSettings(cmsStore.getSettings());
    });
    return unsubscribe;
  }, []);
  const readStoredLayoutBlocks = () => {
    if (typeof window === 'undefined') return DEFAULT_PAGE_BLOCKS;
    try {
      const stored = localStorage.getItem('dcvc_admin_custom_layout');
      if (!stored) return DEFAULT_PAGE_BLOCKS;
      const upgraded = upgradeOrNormalizePageLayout(JSON.parse(stored));
      if (stored.includes('anctuary')) {
        try {
          localStorage.setItem('dcvc_admin_custom_layout', JSON.stringify(upgraded));
        } catch {}
      }
      return upgraded;
    } catch {
      return DEFAULT_PAGE_BLOCKS;
    }
  };

  const [customLayoutBlocks, setCustomLayoutBlocks] = useState(readStoredLayoutBlocks);

  const customHeroProps = (() => {
    const heroBlock = (customLayoutBlocks || []).find(
      (b) => b.type === 'hero_banner' && b.enabled !== false
    );
    return heroBlock?.props || null;
  })();

  useEffect(() => {
    const handleLayoutUpdate = (e) => {
      if (e?.detail?.blocks) {
        setCustomLayoutBlocks(upgradeOrNormalizePageLayout(e.detail.blocks));
      } else {
        setCustomLayoutBlocks(readStoredLayoutBlocks());
      }
    };
    window.addEventListener('storage', handleLayoutUpdate);
    window.addEventListener('dcvc_layout_updated', handleLayoutUpdate);
    return () => {
      window.removeEventListener('storage', handleLayoutUpdate);
      window.removeEventListener('dcvc_layout_updated', handleLayoutUpdate);
    };
  }, []);

  const [previewViewport, setPreviewViewport] = useState(() => {
    if (typeof window === 'undefined') return undefined;
    return new URLSearchParams(window.location.search).get('viewport') || undefined;
  });

  // Real-time synchronization for Admin Studio Preview iframe
  useEffect(() => {
    const isPreviewFrame = typeof window !== 'undefined' && 
      (window.location.search.includes('admin_preview=1') || window !== window.parent);
    
    if (!isPreviewFrame) return undefined;

    const handlePreviewMsg = (e) => {
      const data = e.data;
      if (!data || data.type !== 'DCVC_PREVIEW_SYNC') return;

      if (data.themeId) {
        setActiveThemeId(data.themeId);
      }
      if (Array.isArray(data.blocks)) {
        setCustomLayoutBlocks(upgradeOrNormalizePageLayout(data.blocks));
      }
      if (data.viewport) {
        setPreviewViewport(data.viewport);
      }
    };

    window.addEventListener('message', handlePreviewMsg);

    // Notify parent admin studio that the preview iframe is ready
    try {
      window.parent?.postMessage({ type: 'DCVC_PREVIEW_READY' }, '*');
    } catch {}

    // In preview mode, intercept link navigation and forward block selection to parent
    const handlePreviewClick = (e) => {
      const link = e.target.closest('a');
      if (link) {
        e.preventDefault();
      }

      const sectionEl = e.target.closest('[data-block-id], header, footer, section');
      if (!sectionEl) return;

      const blockId = sectionEl.getAttribute('data-block-id') ||
        (sectionEl.tagName.toLowerCase() === 'header' ? 'block-hero' : null) ||
        (sectionEl.tagName.toLowerCase() === 'footer' ? 'block-final-cta' : null);

      if (blockId) {
        try {
          window.parent?.postMessage({ type: 'DCVC_SELECT_BLOCK', blockId }, '*');
        } catch {}
      }
    };

    document.addEventListener('click', handlePreviewClick, { capture: true });

    return () => {
      window.removeEventListener('message', handlePreviewMsg);
      document.removeEventListener('click', handlePreviewClick, { capture: true });
    };
  }, []);

  const getBlockProps = (blockType) => {
    const match = (customLayoutBlocks || []).find((b) => b.type === blockType);
    const fallback = DEFAULT_PAGE_BLOCKS.find((b) => b.type === blockType);
    return { ...(fallback?.props || {}), ...(match?.props || {}) };
  };

  const getSectionStyle = (blockType, fallbackOrder) => {
    if (!Array.isArray(customLayoutBlocks) || customLayoutBlocks.length === 0) {
      return { order: fallbackOrder * 10 };
    }
    const idx = customLayoutBlocks.findIndex((b) => b.type === blockType);
    if (idx === -1) {
      if (blockType === 'partnerships_section') {
        const eventsIdx = customLayoutBlocks.findIndex((b) => b.type === 'events_section');
        return { order: eventsIdx >= 0 ? (eventsIdx + 1) * 10 + 5 : fallbackOrder * 10 };
      }
      return { order: fallbackOrder * 10 };
    }
    if (customLayoutBlocks[idx].enabled === false) {
      return { display: 'none' };
    }
    return { order: (idx + 1) * 10 };
  };

  useEffect(() => {
    const unsubscribe = subscribeToHeroTheme((themeId) => {
      setActiveThemeId(themeId);
    });
    return unsubscribe;
  }, []);

  // Dynamic center schedule & live status
  const getCenterStatus = () => {
    try {
      const now = new Date();
      const ptString = now.toLocaleString("en-US", { timeZone: "America/Los_Angeles" });
      const ptDate = new Date(ptString);
      const day = ptDate.getDay();
      const hour = ptDate.getHours();
      const isWeekday = day >= 1 && day <= 5;
      const isOpenNow = isWeekday && hour >= 13 && hour < 17;
      const opensToday = isWeekday && hour < 13;

      let headline = 'Center Open Now';
      if (!isOpenNow) {
        if (opensToday) {
          headline = 'Center Opens Today 1:00 PM';
        } else if (isWeekday) {
          headline = `Center Closed · Opens ${day === 5 ? 'Mon' : 'Tomorrow'} 1 PM`;
        } else {
          headline = 'Center Closed · Opens Monday 1 PM';
        }
      }

      return {
        isOpenNow,
        isWeekday,
        opensToday,
        headline,
        statusText: isOpenNow 
          ? "Center Open Now · Mon–Fri 1:00 PM – 5:00 PM · HIV/STI Screenings 1st Mon 3–7 PM"
          : opensToday
          ? "Center Opens Today 1:00 PM · Mon–Fri 1:00 PM – 5:00 PM · HIV/STI Screenings 1st Mon 3–7 PM"
          : isWeekday
          ? `Center Closed · Opens ${day === 5 ? 'Mon' : 'Tomorrow'} 1:00 PM · Mon–Fri 1:00 PM – 5:00 PM`
          : "Center Closed Weekends · Opens Monday 1:00 PM · Mon–Fri 1:00 PM – 5:00 PM"
      };
    } catch {
      return {
        isOpenNow: false,
        isWeekday: false,
        opensToday: false,
        headline: 'Center Hours: Mon–Fri 1–5 PM',
        statusText: "Center Hours · Mon–Fri 1:00 PM – 5:00 PM · HIV/STI Screenings 1st Mon 3–7 PM"
      };
    }
  };
  const centerStatus = getCenterStatus();

  const impactPopupsProps = getBlockProps('impact_popups');
  const statsProps = getBlockProps('impact_stats');
  const upcomingWeekProps = getBlockProps('upcoming_week');
  const directoryProps = getBlockProps('directory_cta');
  const programsProps = getBlockProps('programs_section');
  const signatureEventsProps = getBlockProps('signature_events');
  const hivScreeningProps = getBlockProps('hiv_screening');
  const calendarProps = getBlockProps('calendar_section');
  const specialEngagementsProps = getBlockProps('special_engagements');
  const flexSpaceProps = getBlockProps('flex_space');
  const givingProps = getBlockProps('zeffy_giving');
  const eventsProps = getBlockProps('events_section');
  const partnershipsProps = getBlockProps('partnerships_section');
  const voicesProps = getBlockProps('community_voices');
  const finalCtaProps = getBlockProps('final_cta');

  const impactStats = [
    {
      value: statsProps.stat1Number || "10+",
      label: statsProps.stat1Label || "Years of Community Service",
      sub: statsProps.stat1Sub || "Defending rights and providing safe harbor in Ventura County since 2014.",
      icon: Award,
      colorClass: "gradient-text-amethyst",
      cardTheme: "card-vibrant-purple",
      borderClass: "border-purple-300 hover:border-[#5A1E65]",
      glowClass: "glow-amethyst",
      iconBg: "bg-purple-100 text-[#5A1E65]"
    },
    {
      value: statsProps.stat2Number || "5,000+",
      label: statsProps.stat2Label || "Health Screenings",
      sub: statsProps.stat2Sub || "Free, confidential HIV/STI testing and care navigation through Diversity SHINES.",
      icon: Activity,
      colorClass: "gradient-text-coastal",
      cardTheme: "card-vibrant-teal",
      borderClass: "border-teal-300 hover:border-teal-600",
      glowClass: "glow-teal",
      iconBg: "bg-teal-100 text-teal-800"
    },
    {
      value: statsProps.stat3Number || "1,200+",
      label: statsProps.stat3Label || "Youth Empowered",
      sub: statsProps.stat3Sub || "Safe peer circles, Pride Prom, and mentorship through Rainbow Umbrella.",
      icon: Users,
      colorClass: "gradient-text-sunset",
      cardTheme: "card-vibrant-amber",
      borderClass: "border-amber-300 hover:border-amber-600",
      glowClass: "glow-amber",
      iconBg: "bg-amber-100 text-amber-800"
    },
    {
      value: statsProps.stat4Number || "100%",
      label: statsProps.stat4Label || "Free & Confidential",
      sub: statsProps.stat4Sub || "No insurance or fees required. Complete privacy and affirming care for all.",
      icon: ShieldCheck,
      colorClass: "gradient-text-indigo",
      cardTheme: "card-vibrant-indigo",
      borderClass: "border-indigo-300 hover:border-indigo-600",
      glowClass: "glow-indigo",
      iconBg: "bg-indigo-100 text-indigo-800"
    }
  ];

  const donationTiers = [
    {
      amount: 25,
      title: "Wellness & Harm Reduction",
      impact: "Provides 5 comprehensive safer-sex and personal wellness packages for local community members."
    },
    {
      amount: 50,
      title: "Confidential Health Screening",
      impact: "Funds 2 free rapid HIV/STI screenings along with personalized health and prevention navigation."
    },
    {
      amount: 100,
      title: "Youth Peer Circle Sponsor",
      impact: "Covers creative workshop supplies and refreshments for a full month of Rainbow Umbrella youth events."
    },
    {
      amount: 250,
      title: "Community Resource Center",
      impact: "Supports public computer workstations, lending library operations, and free drop-in community hours."
    },
    {
      amount: 500,
      title: "Community Program Champion",
      impact: "Subsidizes attendance for low-income youth at the annual Youth Pride Prom and crisis support initiatives."
    }
  ];

  const allSourcePrograms = cmsPrograms || programsList;
  const findProg = (slugPart) => allSourcePrograms.find((p) => p.slug?.includes(slugPart));
  const mapGroupToCard = (item, fallbackImg, bucket) => {
    const matchedProg = allSourcePrograms.find(
      (p) => (p.slug && item.name && p.slug.includes(item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'))) ||
             (p.title && item.name && p.title.toLowerCase().trim() === item.name.toLowerCase().trim())
    );
    const heroImg = matchedProg?.heroImage || fallbackImg;
    const images = matchedProg?.images?.length ? matchedProg.images : [heroImg];
    const hasActiveExternalLink = item.showExternalLink !== false && Boolean(item.externalLink && item.externalLink.trim());
    return {
      slug: item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      title: item.name,
      audience: item.ages,
      tagline: item.category,
      summary: item.description,
      schedule: item.frequency,
      location: item.location,
      heroImage: heroImg,
      images,
      programGroup: bucket,
      ctaLink: hasActiveExternalLink ? item.externalLink : (item.link || '/community'),
      isExternal: hasActiveExternalLink,
      externalLabel: item.externalLinkLabel?.trim() || 'Visit Program Resource'
    };
  };
  const findGroup = (needle, fallbackImg, bucket) => {
    const match = communityGroups.find((g) => g.name.toLowerCase().includes(needle.toLowerCase()));
    return match ? mapGroupToCard(match, fallbackImg, bucket) : null;
  };

  const inferProgramGroup = (prog) => {
    if (prog.programGroup) return prog.programGroup;
    const text = `${prog.category || ''} ${prog.audience || ''} ${prog.title || ''} ${prog.tagline || ''} ${prog.summary || ''} ${prog.slug || ''}`.toLowerCase();
    if (text.includes('youth') || text.includes('unicorn') || text.includes('umbrella') || text.includes('kid') || text.includes('teen') || text.includes('child') || text.includes('family') || text.includes('families')) {
      return 'youth';
    }
    if (text.includes('health') || text.includes('wellness') || text.includes('hiv') || text.includes('testing') || text.includes('shines') || text.includes('recovery') || text.includes('sober')) {
      return 'health';
    }
    if (text.includes('train') || text.includes('educat') || text.includes('workshop')) {
      return 'education';
    }
    return 'adults';
  };

  const mapProgramToCard = (p) => {
    const slug = p.slug || (p.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    let group = p.programGroup;
    if (!group) {
      if (slug.includes('little-unicorns') || slug.includes('rainbow-umbrella')) group = 'youth';
      else if (slug.includes('diversity-shines')) group = 'health';
      else if (slug.includes('pride-training') || slug.includes('training')) group = 'education';
      else if (slug.includes('community-resource-center')) group = 'adults';
      else group = inferProgramGroup(p);
    }
    const isHiddenImage = p.hideImage === true;
    const rawImages = Array.isArray(p.images) ? p.images.filter(Boolean) : [];
    const heroImg = isHiddenImage ? '' : (rawImages[0] || p.heroImage || p.image || '/images/crc-building.jpg');
    const images = isHiddenImage ? [] : (rawImages.length > 0 ? rawImages : (heroImg ? [heroImg] : []));
    const resolvedCtaLink = (p.ctaLink && String(p.ctaLink).trim()) ? String(p.ctaLink).trim() : `/programs/${slug}`;
    return {
      ...p,
      slug,
      title: p.title || 'Untitled Program',
      audience: p.audience || 'All LGBTQ+ community members and affirming allies',
      tagline: p.tagline || p.category || '',
      summary: p.summary || p.description || '',
      schedule: p.schedule || 'See program details',
      location: p.location || 'DCVC Community Resource Center',
      heroImage: heroImg,
      images,
      hideImage: isHiddenImage,
      imageFit: p.imageFit || (slug === 'little-unicorns' || slug === 'community-resource-center' ? 'contain' : 'cover'),
      programGroup: group,
      ctaLink: resolvedCtaLink,
      ctaText: p.ctaText || (group === 'signature' ? 'Read Program Details' : 'Explore Program & Times'),
      isExternal: Boolean(p.isExternal) || /^https?:\/\//i.test(resolvedCtaLink)
    };
  };

  // Official Programs matching dedicated /programs page directly from CMS (respecting Homepage visibility toggle)
  const orderedAllPrograms = useMemo(() => {
    return (cmsPrograms || programsList)
      .filter((p) => p && p.active !== false && p.showOnHomepage !== false)
      .map(mapProgramToCard);
  }, [cmsPrograms]);

  const programCategories = useMemo(() => [
    { id: 'all', label: `All Programs (${orderedAllPrograms.length})` },
    { id: 'youth', label: 'Youth & Families' },
    { id: 'adults', label: 'Adults & Community' },
    { id: 'health', label: 'Health & Wellness' },
    { id: 'education', label: 'Training & Education' }
  ], [orderedAllPrograms.length]);

  const filteredPrograms = useMemo(() => {
    if (selectedCategory === 'all') return orderedAllPrograms;
    return orderedAllPrograms.filter((program) => {
      const g = (program.programGroup || '').toLowerCase();
      const cat = (program.category || '').toLowerCase();
      const aud = (program.audience || '').toLowerCase();
      const slug = (program.slug || '').toLowerCase();

      if (selectedCategory === 'youth') {
        return g === 'youth' || cat.includes('youth') || cat.includes('kid') || aud.includes('youth') || aud.includes('9') || slug.includes('unicorns') || slug.includes('umbrella');
      }
      if (selectedCategory === 'adults') {
        return g === 'adults' || cat.includes('adult') || cat.includes('center') || aud.includes('adult') || aud.includes('all ages') || aud.includes('all lgbtq') || slug.includes('resource-center');
      }
      if (selectedCategory === 'health') {
        return g === 'health' || g === 'recovery' || cat.includes('health') || cat.includes('wellness') || cat.includes('screening') || cat.includes('recovery') || slug.includes('shines');
      }
      if (selectedCategory === 'education') {
        return g === 'education' || cat.includes('train') || cat.includes('educat') || aud.includes('educat') || slug.includes('pride-training') || slug.includes('training');
      }
      return g === selectedCategory || cat === selectedCategory;
    });
  }, [orderedAllPrograms, selectedCategory]);

  const eventCategories = useMemo(() => [
    { id: 'all', label: 'All Events' },
    { id: 'Health & Wellness', label: 'Health & Wellness' },
    { id: 'Youth', label: 'Youth' },
    { id: 'Adult Support', label: 'Adult Support' },
    { id: 'Seniors', label: 'Seniors' },
    { id: 'Professional Growth', label: 'Professional Growth' },
    { id: 'Signature Event', label: 'Signature Event' }
  ], []);

  const [showAllEvents, setShowAllEvents] = useState(false);

  const filteredEvents = useMemo(() => {
    const list = cmsEvents || liveEvents || [];
    // Strictly filter out past events and items toggled off for Homepage visibility,
    // and deduplicate so no event appears repeatedly (e.g. same gathering/date).
    const seenEventKeys = new Set();
    const upcomingList = list.filter((evt) => {
      if (!evt || evt.showOnHomepage === false) return false;
      if (!isUpcomingEvent(evt)) return false;
      const titleKey = normalizeScheduleTitleKey(evt.title) || String(evt.slug || evt.id || '').toLowerCase();
      const dateKey = evt.isoDate || evt.date || `${evt.month || ''}-${evt.day || ''}-${evt.year || ''}`;
      const dedupKey = `${titleKey}::${dateKey}`;
      if (titleKey && seenEventKeys.has(dedupKey)) return false;
      if (titleKey) seenEventKeys.add(dedupKey);
      return true;
    });
    const orderedUpcoming = sortHomepageEvents(upcomingList);
    if (selectedEventCategory === 'all') return orderedUpcoming;
    return orderedUpcoming.filter(evt => {
      const cat = (evt.category || '').toLowerCase();
      const target = selectedEventCategory.toLowerCase();
      return cat === target || cat.includes(target) || target.includes(cat);
    });
  }, [cmsEvents, selectedEventCategory]);

  const displayedEvents = useMemo(() => {
    if (showAllEvents) {
      // 2 rows (6) + next 9 events = 15 events total so the homepage remains clean and concise
      return filteredEvents.slice(0, 15);
    }
    // Exactly 2 rows of 3 columns = 6 events
    return filteredEvents.slice(0, 6);
  }, [filteredEvents, showAllEvents]);

  const activeTierObj = donationTiers.find(t => t.amount === selectedDonationTier) || donationTiers[1];

  const triggerMilestoneConfetti = (e) => {
    try {
      const rect = e?.currentTarget?.getBoundingClientRect();
      const originX = rect ? (rect.left + rect.width / 2) / window.innerWidth : 0.5;
      const originY = rect ? (rect.top + rect.height / 2) / window.innerHeight : 0.7;

      confetti({
        particleCount: 45,
        spread: 70,
        origin: { x: originX, y: originY },
        colors: ['#5A1E65', '#B45309', '#0F172A', '#FAF5FF', '#38BDF8'],
        disableForReducedMotion: true
      });
    } catch {
      // Graceful fallback
    }
  };

  const handleSelectDonationTier = (amount, e) => {
    setSelectedDonationTier(amount);
    triggerMilestoneConfetti(e);
  };

  return (
    <div className="bg-transparent text-slate-800 flex flex-col w-full max-w-full overflow-x-clip">

      {/* ====================================================================
          1. IMPACT QUICK AUTO-SLIDING POP-UPS (NUMBERS ONLY)
          ==================================================================== */}
      <ImpactAutoPopups
        props={impactPopupsProps}
        style={getSectionStyle('impact_popups', 1)}
      />

      {/* ====================================================================
          2. HERO SECTION: DYNAMIC MULTI-THEME DISPATCHER (Synced with Admin Studio)
          ==================================================================== */}
      <div data-block-id="block-hero" style={getSectionStyle('hero_banner', 1)} className="w-full">
        <HeroShowcase
          themeId={activeThemeId}
          heroProps={customHeroProps}
          centerStatus={centerStatus}
          viewport={previewViewport}
          onTriggerConfetti={triggerMilestoneConfetti}
        />
      </div>

      {/* ====================================================================
          IMPACT NUMBERS: ANIMATED COUNT-UP WITH GLASS SPOTLIGHT
          ==================================================================== */}
      <section data-block-id="block-stats" style={getSectionStyle('impact_stats', 2)} className="py-14 md:py-20 bg-gradient-to-b from-purple-100/40 via-teal-100/30 to-amber-100/30 border-b border-purple-200/60 relative overflow-hidden scroll-reveal">
        <div className="container-clean">
          
          <div className="max-w-2xl mb-10 flex flex-col gap-3">
            <span className="glass-pill">
              {statsProps.eyebrow || '10-YEAR TRACK RECORD'}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900">
              {statsProps.headline || 'Trusted community support across Ventura County.'}
            </h2>
            <p className="text-sm sm:text-base text-slate-800 font-medium leading-relaxed">
              {statsProps.description || 'Since 2014, we have provided barrier-free, non-judgmental services to LGBTQ+ individuals, youth, and families.'}
            </p>
          </div>

          <MobileCarousel cols={4} autoScrollMs={5000} className="perspective-1000">
            {impactStats.map((stat) => {
              const StatIcon = stat.icon;
              return (
                <CardSpotlight 
                  key={stat.label}
                  className={`${stat.cardTheme} p-6 md:p-8 ${stat.glowClass} interactive-card-3d relative overflow-hidden h-full`}
                  tilt={true}
                  maxTilt={8}
                  glare={true}
                >
                  <div className="flex flex-col gap-3 relative z-10">
                    <div className="flex items-center justify-between">
                      <div className={`w-11 h-11 rounded-xl ${stat.iconBg} flex items-center justify-center font-bold shadow-xs border border-white/60`}>
                        <StatIcon className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full">
                        {statsProps.badgeText || '100% Verified'}
                      </span>
                    </div>
                    <div className={`font-display text-4xl sm:text-5xl font-black tracking-tight ${stat.colorClass}`}>
                      <AnimatedCounter value={stat.value} />
                    </div>
                    <h3 className="text-base font-bold text-slate-950 pt-0.5">
                      {stat.label}
                    </h3>
                    <p className="text-sm text-slate-800 leading-relaxed font-medium">
                      {stat.sub}
                    </p>
                  </div>
                </CardSpotlight>
              );
            })}
          </MobileCarousel>

        </div>
      </section>

      {/* ====================================================================
          UPCOMING PROGRAMS & EVENTS THIS WEEK
          Positioned directly between Community Impact and Core Programs
          ==================================================================== */}
      <UpcomingWeekSection
        props={upcomingWeekProps}
        style={getSectionStyle('upcoming_week', 2.5)}
        events={cmsEvents}
        homepageOnly={true}
      />

      {/* ====================================================================
          PROGRAMS DIRECTORY: COLLISION-PROOF EXPANDABLE CARDS
          ==================================================================== */}
      <section data-block-id="block-programs" style={getSectionStyle('programs_section', 3)} className="py-14 md:py-20 bg-gradient-to-b from-amber-100/30 via-rose-100/30 to-purple-100/40 border-b border-purple-200/60 relative overflow-hidden scroll-reveal">
        <div className="container-clean">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div className="flex flex-col gap-3 max-w-xl">
              <span className="glass-pill">
                {programsProps.eyebrow || 'CORE INITIATIVES'}
              </span>
              <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900">
                {programsProps.headline || 'Programs for every chapter of life.'}
              </h2>
              <p className="text-slate-600 max-w-xl text-sm leading-relaxed">
                {programsProps.description || 'Explore peer support groups, clinical health screenings, and cultural fellowship programs below.'}
              </p>
            </div>
            <Link to="/programs" className="btn-secondary shrink-0">
              <span>{programsProps.ctaText || 'View All Programs'}</span>
              <ArrowRight className="w-4 h-4 text-[#5A1E65]" />
            </Link>
          </div>

          {/* Clean Category Tabs with Vibrant Active Gradients */}
          <div className="flex flex-wrap items-center gap-2.5 mt-6 mb-8">
            {programCategories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-gradient-to-r from-[#5A1E65] via-purple-700 to-indigo-600 text-white shadow-md shadow-purple-500/25 scale-[1.03]'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-purple-300 hover:bg-purple-50/60 shadow-2xs'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Cards Grid with Unified Equal-Height Cards */}
          <MobileCarousel cols={3} autoScrollMs={4500} className="pt-3 items-stretch sm:auto-rows-fr" cardClassName="h-full flex flex-col">
            {filteredPrograms.map((program) => {
              // Dynamic jewel-toned card themes & badge colors
              let cardTheme = "card-vibrant-purple";
              let audienceBadgeColor = "text-purple-900 bg-purple-100 border-purple-300";
              if (program.slug === 'little-unicorns') {
                cardTheme = "card-vibrant-rose";
                audienceBadgeColor = "text-rose-900 bg-rose-100 border-rose-300";
              } else if (program.slug === 'diversity-shines') {
                cardTheme = "card-vibrant-teal";
                audienceBadgeColor = "text-teal-900 bg-teal-100 border-teal-300";
              } else if (program.slug === 'rainbow-umbrella') {
                cardTheme = "card-vibrant-amber";
                audienceBadgeColor = "text-amber-900 bg-amber-100 border-amber-300";
              } else if (program.slug === 'community-resource-center') {
                cardTheme = "card-vibrant-indigo";
                audienceBadgeColor = "text-indigo-900 bg-indigo-100 border-indigo-300";
              } else if (program.programGroup === 'youth') {
                cardTheme = "card-vibrant-rose";
                audienceBadgeColor = "text-rose-900 bg-rose-100 border-rose-300";
              } else if (program.programGroup === 'recovery') {
                cardTheme = "card-vibrant-teal";
                audienceBadgeColor = "text-teal-900 bg-teal-100 border-teal-300";
              } else {
                cardTheme = "card-vibrant-purple";
                audienceBadgeColor = "text-purple-900 bg-purple-100 border-purple-300";
              }

              return (
                <CardSpotlight 
                  key={program.slug}
                  className={`${cardTheme} h-full w-full overflow-hidden flex flex-col justify-between shadow-md hover:shadow-xl transition-all group`}
                  contentClassName="h-full w-full flex flex-col justify-between"
                  tilt={true}
                  maxTilt={1.5}
                  scale={1.005}
                  glare={true}
                >
                  <div className="flex flex-col flex-1">
                    {!program.hideImage && (
                      <div className="w-full aspect-[16/10] overflow-hidden bg-slate-50 relative shrink-0">
                        <AutoSlideImage
                          images={program.images?.length ? program.images : [program.heroImage || '/images/crc-building.jpg']}
                          alt={program.title}
                          aspectRatio="aspect-[16/10]"
                          className="w-full h-full"
                          imageFit={program.imageFit || 'cover'}
                          fallbackSrc="/images/crc-building.jpg"
                          showDots={true}
                          showArrows={true}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none" />
                      </div>
                    )}

                    <div className="p-6 md:p-8 flex flex-col gap-3 flex-1 min-w-0">
                      <div className="min-h-[1.75rem] flex items-start min-w-0">
                        <span 
                          className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-2xl border w-fit max-w-full block leading-snug break-words shadow-2xs ${program.audienceColor ? '' : audienceBadgeColor}`}
                          style={program.audienceColor ? {
                            color: program.audienceColor,
                            backgroundColor: `${program.audienceColor}15`,
                            borderColor: `${program.audienceColor}35`
                          } : undefined}
                        >
                          {program.audience}
                        </span>
                      </div>
                      <div className="min-h-[3.25rem] flex items-start min-w-0">
                        <h3 className="font-display text-lg sm:text-xl font-black text-slate-950 group-hover:text-[#5A1E65] transition-colors leading-snug break-words">
                          {program.title}
                        </h3>
                      </div>
                      {program.tagline && (
                        <div className="min-h-[2.25rem] flex items-start min-w-0">
                          <p className="text-xs sm:text-sm italic font-serif text-[#5A1E65] font-semibold leading-snug break-words">
                            "{program.tagline}"
                          </p>
                        </div>
                      )}
                      <div className="min-h-[3.75rem] min-w-0">
                        <p className="text-xs sm:text-sm text-slate-800 font-medium leading-relaxed line-clamp-3 break-words">
                          {program.summary}
                        </p>
                      </div>

                      {/* Compact Standardized Logistics Box */}
                      <div className="p-3.5 bg-slate-50/90 rounded-2xl border border-slate-200/90 space-y-1.5 text-xs mt-auto min-h-[5.25rem] flex flex-col justify-center">
                        <div className="flex items-start gap-2 min-w-0">
                          <Clock className="w-3.5 h-3.5 text-[#5A1E65] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <span className="font-bold text-slate-950">When: </span>
                            <span className="text-slate-800 break-words">{program.schedule}</span>
                          </div>
                        </div>
                        <div className="flex items-start gap-2 min-w-0">
                          <MapPin className="w-3.5 h-3.5 text-[#5A1E65] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <span className="font-bold text-slate-950">Where: </span>
                            <span className="text-slate-800 break-words">{program.location}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 md:p-8 pt-0 flex flex-col gap-3 mt-auto">
                    {program.isExternal ? (
                      <a
                        href={program.ctaLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary py-2.5 px-4 text-xs font-bold shadow-md hover:shadow-lg inline-flex items-center justify-center gap-1.5 text-center group"
                      >
                        <span>{program.externalLabel || program.ctaText || 'Visit Program Resource'}</span>
                        <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                      </a>
                    ) : (
                      <Link 
                        to={program.ctaLink || `/programs/${program.slug}`}
                        className="btn-primary py-2.5 px-4 text-xs font-bold shadow-md hover:shadow-lg inline-flex items-center justify-center gap-1.5 text-center group"
                      >
                        <span>{program.ctaText || (program.programGroup === 'signature' ? 'Read Program Details' : 'Explore Program & Times')}</span>
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                      </Link>
                    )}
                  </div>
                </CardSpotlight>
              );
            })}
          </MobileCarousel>

        </div>
      </section>

      {/* ====================================================================
          LGBTQ+ AFFIRMING BUSINESS DIRECTORY SPOTLIGHT
          ==================================================================== */}
      <section data-block-id="block-directory" style={getSectionStyle('directory_cta', 6)} className="py-14 md:py-20 bg-white border-b border-slate-100 scroll-reveal">
        <div className="container-clean">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="flex flex-col gap-3 max-w-2xl min-w-0">
              <span className="glass-pill text-xs font-bold text-[#5A1E65] bg-purple-50 border-purple-200 w-fit">
                {directoryProps.eyebrow || 'VENTURA COUNTY AFFIRMING NETWORK'}
              </span>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-950 tracking-tight">
                {directoryProps.headline || 'Shop, Dine & Connect Safely.'}
              </h2>
              <p className="text-sm sm:text-base text-slate-800 leading-relaxed font-medium">
                {directoryProps.description || 'Discover verified LGBTQ+ owned and affirming businesses across Ventura, Oxnard, Ojai, Camarillo, and the Conejo Valley.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto lg:shrink-0">
              <Link
                to="/directory"
                className="group inline-flex items-center justify-center gap-2 py-3 px-6 rounded-full bg-gradient-to-r from-[#5A1E65] via-[#862396] to-[#4F46E5] hover:brightness-110 !text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-purple-700/25 ring-2 ring-purple-200/70 hover:-translate-y-0.5 active:translate-y-0 transition-all text-center whitespace-nowrap"
              >
                <MapPin className="w-4 h-4 text-amber-300 shrink-0" />
                <span>{directoryProps.ctaText || 'Browse Full Directory'}</span>
                <ArrowRight className="w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </Link>
              <Link
                to="/directory/submit"
                className="group inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full bg-gradient-to-r from-amber-50 via-white to-purple-50 hover:from-amber-100 hover:to-purple-100 !text-[#5A1E65] border-2 border-[#5A1E65]/35 hover:border-[#5A1E65] text-xs sm:text-sm font-extrabold shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 transition-all text-center whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                <span>{directoryProps.secondaryCtaText || 'Submit Your Business'}</span>
                <ArrowUpRight className="w-4 h-4 text-[#5A1E65] shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </Link>
            </div>
          </div>

          <MobileCarousel cols={3} autoScrollMs={4500} className="items-stretch" cardClassName="self-stretch flex flex-col">
            {((cmsStore.getBusinesses?.() || []).filter((b) => b && b.status !== 'pending').length > 0
              ? (cmsStore.getBusinesses?.() || []).filter((b) => b && b.status !== 'pending')
              : businessDirectorySeed
            ).slice(0, 3).map((biz) => (
              <div key={biz.id || biz.slug || biz.name} className="p-6 rounded-3xl bg-slate-50 border border-slate-200/90 hover:border-purple-300 transition-all shadow-xs hover:shadow-lg flex flex-col justify-between gap-4 flex-1">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#5A1E65] bg-purple-50 px-2.5 py-1 rounded-full border border-purple-200">
                      {biz.category}
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-slate-700">{biz.city}</span>
                  </div>
                  <h3 className="font-display text-xl font-black text-slate-950 leading-snug">{biz.name}</h3>
                  <p className="text-sm text-slate-800 leading-relaxed font-medium line-clamp-3">{biz.description}</p>
                </div>
                <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between text-xs mt-auto">
                  <span className="text-emerald-700 font-bold flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>{directoryProps.cardBadgeText || 'Affirming Vetted'}</span>
                  </span>
                  <Link to={biz.slug || biz.id ? `/directory/${biz.slug || biz.id}` : '/directory'} className="text-[#5A1E65] font-black hover:underline inline-flex items-center gap-1 whitespace-nowrap">
                    <span>{directoryProps.cardCtaText || 'View Profile'}</span>
                    <ArrowRight className="w-3 h-3 shrink-0" />
                  </Link>
                </div>
              </div>
            ))}
          </MobileCarousel>
        </div>
      </section>

      {/* ====================================================================
          11. FLEX SPACE: LIVE AVAILABILITY, TIMINGS & SLOT BOOKING SYSTEM
          ==================================================================== */}
      <FlexSpaceBookingSection
        props={flexSpaceProps}
        style={getSectionStyle('flex_space', 11)}
      />

      {/* ====================================================================
          5. SIGNATURE ANNUAL EVENTS (AIDS WALK, PRIDE PROM, VENTURA COUNTY PRIDE)
          ==================================================================== */}
      <section data-block-id="block-signature-events" style={getSectionStyle('signature_events', 5)} className="py-14 md:py-20 bg-gradient-to-b from-white via-purple-50/40 to-amber-50/30 border-b border-purple-200/60 relative overflow-hidden scroll-reveal">
        <div className="container-clean">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div className="flex flex-col gap-3 max-w-xl">
              <span className="glass-pill">
                {signatureEventsProps.eyebrow || 'SIGNATURE ANNUAL EVENTS'}
              </span>
              <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900">
                {signatureEventsProps.headline || 'Events That Unite Ventura County.'}
              </h2>
              <p className="text-slate-700 max-w-xl text-sm font-medium leading-relaxed">
                {signatureEventsProps.description || 'Celebrate, remember, and advocate together at our flagship annual community events.'}
              </p>
            </div>
            <Link to="/events" className="btn-secondary shrink-0">
              <span>{signatureEventsProps.ctaText || 'Explore All Events'}</span>
              <ArrowRight className="w-4 h-4 text-[#5A1E65]" />
            </Link>
          </div>

          <MobileCarousel cols={3} autoScrollMs={5000} className="items-stretch" cardClassName="h-full flex flex-col">
            {(() => {
              return cmsStore.getSignatureEvents().filter((e) => e && e.showOnHomepage !== false).map((sigEvt, idx) => (
              <CardSpotlight
                key={sigEvt.id || sigEvt.title}
                className={`${['card-vibrant-rose', 'card-vibrant-purple', 'card-vibrant-amber', 'card-vibrant-teal', 'card-vibrant-indigo'][idx % 5]} overflow-hidden flex flex-col flex-1 h-full shadow-md hover:shadow-xl`}
                contentClassName="flex flex-col h-full"
                tilt={false}
                maxTilt={0}
                scale={1}
                glare={false}
              >
                {!sigEvt.hideImage && (
                  <div className="aspect-[16/10] overflow-hidden bg-slate-100 relative shrink-0">
                    <AutoSlideImage
                      images={sigEvt.images}
                      alt={sigEvt.title}
                      className="w-full h-full"
                      imageFit="cover"
                      fallbackSrc="/images/community-gathering.jpg"
                    />
                  </div>
                )}
                <div className="p-5 sm:p-6 space-y-2 flex-1 flex flex-col">
                  <span className="inline-block w-fit text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-purple-100 text-[#5A1E65] border border-purple-200 shrink-0">
                    {String(idx + 1).padStart(2, '0')} · {sigEvt.schedule || 'Signature Event'}
                  </span>
                  <h3 className="font-display text-lg sm:text-xl font-black text-slate-950 shrink-0 line-clamp-2 min-h-[3.25rem]">{sigEvt.title}</h3>
                  <p className="text-sm italic font-serif text-[#5A1E65] font-bold shrink-0 line-clamp-2 min-h-[2.5rem]">"{sigEvt.tagline}"</p>
                  <p className="text-sm text-slate-900 font-semibold leading-relaxed line-clamp-3 min-h-[4.25rem] flex-1">{sigEvt.description}</p>
                </div>
                <div className="p-5 sm:p-6 pt-0 mt-auto shrink-0">
                  <Link to={sigEvt.link || (sigEvt.slug ? `/events/${sigEvt.slug}` : '/events')} className="btn-secondary w-full justify-center text-xs font-bold">
                    <span>{sigEvt.ctaText || 'Event Details & Info'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </CardSpotlight>
              ));
            })()}
          </MobileCarousel>
        </div>
      </section>

      {/* ====================================================================
          7. DEDICATED INTERACTIVE COMMUNITY CALENDAR
          ==================================================================== */}
      {/* ====================================================================
          6B. STI AND HIV SCREENING APPOINTMENT BOOKING (ABOVE COMMUNITY CALENDAR)
          ==================================================================== */}
      <HivScreeningBookingSection
        props={hivScreeningProps}
        style={getSectionStyle('hiv_screening', 7)}
      />

      {/* ====================================================================
          7. INTERACTIVE COMMUNITY CALENDAR (HOME GRID)
          ==================================================================== */}
      <HomeCalendarSection
        events={cmsEvents || liveEvents}
        props={calendarProps}
        style={getSectionStyle('calendar_section', 8)}
      />

      {/* ====================================================================
          8. SPECIAL ENGAGEMENTS (HOSTED GROUPS LIKE AMPLIFY ARTS)
          ==================================================================== */}
      <section data-block-id="block-special-engagements" style={getSectionStyle('special_engagements', 8)} className="py-14 md:py-20 bg-gradient-to-b from-indigo-50/40 via-purple-50/40 to-white border-b border-purple-200/60 relative overflow-hidden scroll-reveal">
        <div className="container-clean">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div className="flex flex-col gap-3 max-w-xl">
              <span className="glass-pill">
                {specialEngagementsProps.eyebrow || 'HOSTED AT DCVC'}
              </span>
              <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900">
                {specialEngagementsProps.headline || 'Special Engagements & Hosted Collectives'}
              </h2>
              <p className="text-slate-700 max-w-xl text-sm font-medium leading-relaxed">
                {specialEngagementsProps.description || 'Partner organizations and creative youth collectives we are currently hosting inside our Community Resource Center.'}
              </p>
            </div>
            <Link to="/contact" className="btn-secondary shrink-0">
              <span>{specialEngagementsProps.ctaText || 'Inquire About Hosting'}</span>
              <ArrowRight className="w-4 h-4 text-[#5A1E65]" />
            </Link>
          </div>

          <MobileCarousel cols={2} autoScrollMs={5000} className="items-stretch" cardClassName="h-full flex flex-col">
            {cmsSpecialEngagements.filter((eng) => eng && eng.showOnHomepage !== false).map((eng) => {
              const sePhoto = eng.hideImage ? '' : ((Array.isArray(eng.images) && eng.images[0]) || eng.image || '');
              return (
              <CardSpotlight
                key={eng.id}
                className="card-vibrant-indigo overflow-hidden h-full w-full flex flex-col shadow-md hover:shadow-xl"
                contentClassName="flex flex-col justify-between h-full"
                tilt={true}
                maxTilt={2.2}
                scale={1.006}
                glare={true}
              >
                <div className="flex flex-col flex-1">
                  {sePhoto && (
                    <div className={`w-full aspect-[16/9] shrink-0 overflow-hidden relative ${eng.imageFit === 'contain' ? 'bg-[#f3efe8]' : 'bg-slate-100'}`}>
                      <img
                        src={sePhoto}
                        alt={eng.title}
                        className={`w-full h-full block ${eng.imageFit === 'contain' ? 'object-contain object-center p-1.5' : 'object-cover object-center'}`}
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      />
                    </div>
                  )}
                  <div className="p-6 sm:p-7 flex-1 flex flex-col gap-2.5">
                    <div>
                      <span className="inline-block text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-950 border border-indigo-300">
                        {eng.host}
                      </span>
                    </div>
                    <h3 className="font-display text-xl sm:text-2xl font-black text-slate-950 leading-snug line-clamp-1 min-h-[1.75rem]">{eng.title}</h3>
                    <p className="text-xs sm:text-sm font-bold text-[#5A1E65] line-clamp-1">{eng.schedule} · {eng.audience}</p>
                    <p className="text-sm text-slate-900 font-medium leading-relaxed line-clamp-3 min-h-[4.5rem]">{eng.description}</p>
                  </div>
                </div>
                <div className="px-6 sm:px-7 pb-6 sm:pb-7 pt-2 mt-auto">
                  <Link
                    to={eng.link && !['/programs', '/community'].includes(eng.link) ? eng.link : `/special-engagements/${eng.slug || eng.id}`}
                    className="btn-secondary w-full justify-center text-xs font-bold"
                  >
                    <span>{eng.ctaText || 'Learn More'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </CardSpotlight>
              );
            })}
          </MobileCarousel>
        </div>
      </section>

      {/* ====================================================================
          HIGHLY EYE-CATCHING & BEAUTIFUL GIVING STUDIO (Streamlined & Re-optimized)
          ==================================================================== */}
      <section id="giving" data-block-id="block-giving" style={getSectionStyle('zeffy_giving', 8)} className="py-10 sm:py-14 md:py-16 bg-gradient-to-br from-[#FCF5FF] via-[#F6ECFF] to-[#FFF6EB] border-b border-purple-200/70 relative overflow-hidden scroll-reveal">
        
        {/* Ambient Specular Backdrops */}
        <div 
          className="absolute -top-16 left-1/4 w-96 h-96 bg-fuchsia-300/25 rounded-full blur-3xl pointer-events-none" 
          aria-hidden="true" 
        />
        <div 
          className="absolute -bottom-16 right-10 w-80 h-80 bg-amber-200/35 rounded-full blur-3xl pointer-events-none" 
          aria-hidden="true" 
        />
        <div 
          className="absolute top-1/2 -left-16 w-72 h-72 bg-teal-200/25 rounded-full blur-3xl pointer-events-none" 
          aria-hidden="true" 
        />

        <div className="container-clean relative z-10">
          
          <div className="max-w-2xl mx-auto text-center mb-6 sm:mb-8 flex flex-col items-center gap-2.5">
            <span className="glass-pill text-[11px] sm:text-xs font-bold text-[#5A1E65] py-0.5 sm:py-1 px-3.5 bg-purple-50/90 border-purple-200/80 shadow-xs">
              {givingProps.eyebrow || '❤️ 501(C)(3) COMMUNITY PHILANTHROPY'}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-950 tracking-tight leading-tight">
              {givingProps.headline || 'Every Gift Directly Sustains Our Safe Harbor.'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-xl">
              {givingProps.description || 'We never charge fees for rapid HIV testing, drop-in care, or youth circles. Community contributions keep our doors open.'}
            </p>

            {/* Compact Frequency Switcher */}
            <div className="inline-flex items-center p-1 rounded-full bg-slate-200/80 border border-slate-300/80 shadow-inner mt-1">
              <button
                type="button"
                onClick={() => setDonationFreq('once')}
                className={`py-1.5 px-4 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  donationFreq === 'once'
                    ? 'bg-white text-slate-900 shadow-xs scale-102'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                One-Time Gift
              </button>
              <button
                type="button"
                onClick={() => setDonationFreq('monthly')}
                className={`py-1.5 px-4 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  donationFreq === 'monthly'
                    ? 'bg-[#5A1E65] text-white shadow-xs scale-102'
                    : 'text-slate-600 hover:text-[#5A1E65]'
                }`}
              >
                <span>GEM Membership</span>
                <span className={`text-[9px] uppercase font-bold px-1.5 py-0.2 rounded-full ${
                  donationFreq === 'monthly' ? 'bg-amber-400 text-slate-950' : 'bg-purple-100 text-[#5A1E65]'
                }`}>
                  ★ Give Every Month
                </span>
              </button>
            </div>
          </div>

          {/* Desktop Master Giving Studio Card with 3D Depth & Specular Glow (Restored for Desktop View) */}
          <div className="hidden lg:block max-w-6xl mx-auto rounded-3xl bg-white shadow-2xl border-2 border-purple-200/90 overflow-hidden preserve-3d glow-amethyst">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              
              {/* Left Column: Interactive Tiers & Custom Amount */}
              <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-8 border-b lg:border-b-0 lg:border-r border-slate-100 bg-white/95">
                
                <div className="flex flex-col gap-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-950 uppercase tracking-wider flex items-center gap-1.5">
                      <Gift className="w-4 h-4 text-[#5A1E65]" />
                      <span>Select Gift Tier {donationFreq === 'monthly' ? '(GEM Membership)' : ''}</span>
                    </span>
                    <span className="text-xs text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/60">
                      100% Tax-Deductible
                    </span>
                  </div>

                  {/* Dynamic Tier Cards Grid with 3D Interaction */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {donationTiers.map((tier) => {
                      const isSelected = selectedDonationTier === tier.amount && !customDonation;
                      return (
                        <button
                          key={tier.amount}
                          type="button"
                          onClick={(e) => {
                            setCustomDonation('');
                            handleSelectDonationTier(tier.amount, e);
                          }}
                          className={`p-4 rounded-2xl text-left transition-all border-2 flex flex-col justify-between gap-2 cursor-pointer interactive-card-3d relative overflow-hidden ${
                            isSelected
                              ? 'bg-gradient-to-br from-purple-50 via-white to-purple-50/60 border-[#5A1E65] shadow-lg scale-102 ring-2 ring-purple-400/30'
                              : 'bg-slate-50/80 border-slate-200/90 hover:bg-white hover:border-purple-300 shadow-xs'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className={`font-display text-2xl font-black ${isSelected ? 'text-[#5A1E65]' : 'text-slate-900'}`}>
                              ${tier.amount}
                            </span>
                            {isSelected ? (
                              <span className="w-6 h-6 rounded-full bg-[#5A1E65] text-white flex items-center justify-center text-xs shadow-xs">
                                <Check className="w-3.5 h-3.5" />
                              </span>
                            ) : (
                              <span className="text-[11px] font-bold text-slate-400">
                                {tier.amount === 50 ? 'Recommended' : ''}
                              </span>
                            )}
                          </div>
                          <div>
                            <span className="text-xs font-bold text-slate-900 block leading-tight">
                              {tier.title}
                            </span>
                            <span className="text-[11px] text-slate-500 line-clamp-1 mt-0.5 font-medium">
                              {tier.impact}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Amount Field */}
                  <div className="pt-2">
                    <label className="text-xs font-bold text-slate-800 block mb-1.5">
                      Or Enter Custom Amount ($):
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-400 text-base">$</span>
                      <input
                        type="number"
                        min="5"
                        placeholder="Enter any custom amount (e.g. 75, 150, 500)"
                        value={customDonation}
                        onChange={(e) => {
                          setCustomDonation(e.target.value);
                          if (e.target.value && Number(e.target.value) > 0) {
                            setSelectedDonationTier(Number(e.target.value));
                          }
                        }}
                        className="w-full pl-9 pr-4 py-3.5 rounded-xl border-2 border-slate-200 focus:border-[#5A1E65] focus:ring-4 focus:ring-purple-200/50 text-sm font-bold text-slate-900 outline-none transition-all shadow-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* Trust & Transparency Footnote */}
                <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200 flex items-center gap-3 text-xs text-slate-700">
                  <ShieldCheck className="w-6 h-6 text-[#5A1E65] flex-shrink-0" />
                  <div>
                    <span>Official 501(c)(3) Federal Non-Profit · Tax ID (EIN): <strong className="text-slate-950">{orgInfo.ein}</strong></span>
                    <span className="block text-[11px] text-slate-500 font-medium">Every contribution is tax-deductible to the full extent of the law.</span>
                  </div>
                </div>

              </div>

              {/* Right Column: High-Impact Visual Real-World Preview in 3D Atmosphere */}
              <div className="lg:col-span-5 p-5 xs:p-6 sm:p-10 bg-gradient-to-br from-slate-950 via-[#33083F] to-slate-950 text-white flex flex-col justify-between gap-6 sm:gap-8 relative overflow-hidden preserve-3d">
                
                {/* Specular Violet Ambient Aura */}
                <div 
                  className="absolute -top-20 -right-20 w-72 h-72 bg-purple-600/30 rounded-full blur-3xl pointer-events-none animate-pulse duration-1000" 
                  aria-hidden="true" 
                />
                <div 
                  className="absolute -bottom-20 -left-20 w-64 h-64 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" 
                  aria-hidden="true" 
                />

                <div className="flex flex-col gap-6 relative z-10">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black tracking-widest uppercase text-amber-300 bg-amber-400/15 px-3 py-1 rounded-full border border-amber-400/40 shadow-xs">
                      LIVE IMPACT PREVIEW
                    </span>
                    <span className="text-xs font-semibold text-purple-200">
                      {donationFreq === 'monthly' ? 'Recurring Monthly (GEM Membership)' : 'One-Time Direct'}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs text-purple-200 uppercase font-bold tracking-wider">Your Community Gift:</span>
                    <div className="font-display text-3xl sm:text-5xl font-black text-white flex items-baseline gap-2">
                      <span className="text-amber-300">${customDonation ? customDonation : selectedDonationTier}</span>
                      {donationFreq === 'monthly' && <span className="text-sm font-semibold text-purple-200">/ month</span>}
                    </div>
                  </div>

                  <div className="p-4 sm:p-5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex flex-col gap-2 shadow-inner">
                    <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 fill-amber-300 flex-shrink-0" />
                      <span>{customDonation ? 'Custom Community Sustainer Gift' : activeTierObj.title}</span>
                    </span>
                    <p className="text-xs sm:text-sm text-slate-100 leading-relaxed font-serif italic">
                      "{customDonation 
                        ? `Your generous gift of $${customDonation} provides flexible barrier-free support, hot meals for youth, and free health testing navigation across Ventura County.`
                        : activeTierObj.impact}"
                    </p>
                  </div>

                  {/* Impact Metrics List */}
                  <div className="space-y-2.5 text-xs text-slate-200 font-medium">
                    <div className="flex items-center gap-2.5">
                      <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                      <span>100% of gift supports local community programs</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                      <span>Instant tax receipt delivered to your email</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                      <span>Bank-grade 256-bit encrypted official processing</span>
                    </div>
                  </div>
                </div>

                {/* Master Action Button with Amber Glow */}
                <div className="flex flex-col gap-3 relative z-10 w-full">
                  <a
                    href={orgInfo.donationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={triggerMilestoneConfetti}
                    className="w-full py-3.5 sm:py-4 px-4 sm:px-8 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 text-slate-950 font-black text-xs sm:text-base tracking-wide flex items-center justify-center gap-2 shadow-[0_10px_30px_-5px_rgba(245,158,11,0.45)] hover:shadow-[0_16px_40px_-5px_rgba(245,158,11,0.6)] hover:scale-102 transition-all cursor-pointer text-center"
                  >
                    <Heart className="w-4 h-4 fill-current text-rose-700 animate-bounce flex-shrink-0" />
                    <span>Complete ${customDonation ? customDonation : selectedDonationTier} Gift Online {donationFreq === 'monthly' ? '/ Month' : ''}</span>
                    <ArrowUpRight className="w-4 h-4 flex-shrink-0" />
                  </a>
                  <p className="text-[10px] xs:text-[11px] text-center text-slate-300 flex items-center justify-center gap-1.5 font-medium flex-wrap">
                    <Lock className="w-3 h-3 text-slate-400 flex-shrink-0" />
                    <span>Secure redirect to Official Diversity Collective Donor Portal</span>
                  </p>
                </div>

              </div>

            </div>
          </div>

          {/* Mobile/Tablet Streamlined Giving Studio Card with Edge Lights & Vibrant Accents */}
          <div className="block lg:hidden max-w-3xl mx-auto p-[1.5px] rounded-3xl bg-gradient-to-br from-fuchsia-400/80 via-amber-300/80 to-indigo-400/80 shadow-[0_18px_45px_-12px_rgba(126,34,206,0.28)] hover:shadow-[0_22px_55px_-10px_rgba(168,85,247,0.38)] transition-all duration-300">
            <div className="relative overflow-hidden rounded-[calc(1.5rem-1.5px)] bg-gradient-to-br from-white via-purple-50/45 to-amber-50/40 p-5 sm:p-7">
              {/* Top Edge Light Rim */}
              <div
                className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-rose-400 via-amber-300 via-teal-300 to-purple-500"
                aria-hidden="true"
              />
              {/* Subtle Corner Edge Glows */}
              <div
                className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-fuchsia-300/20 blur-3xl pointer-events-none"
                aria-hidden="true"
              />
              <div
                className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-amber-300/20 blur-3xl pointer-events-none"
                aria-hidden="true"
              />

              <div className="relative z-10 flex flex-col gap-4 pt-1">

                {/* Tier Selection Pills */}
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-[11px] font-black text-slate-950 uppercase tracking-wider flex items-center gap-1.5">
                      <Gift className="w-3.5 h-3.5 text-fuchsia-700" />
                      <span>Select Amount {donationFreq === 'monthly' ? '(Monthly)' : ''}</span>
                    </span>
                    <span className="text-[10px] text-emerald-800 font-bold bg-gradient-to-r from-emerald-50 to-teal-50 px-2.5 py-0.5 rounded-full border border-emerald-200/80 shadow-2xs">
                      100% Tax-Deductible
                    </span>
                  </div>

                  <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                    {donationTiers.map((tier) => {
                      const isSelected = selectedDonationTier === tier.amount && !customDonation;
                      return (
                        <button
                          key={tier.amount}
                          type="button"
                          onClick={(e) => {
                            setCustomDonation('');
                            handleSelectDonationTier(tier.amount, e);
                          }}
                          className={`py-2.5 px-2 rounded-xl font-bold transition-all border text-center cursor-pointer flex flex-col items-center justify-center relative ${
                            isSelected
                              ? 'bg-gradient-to-br from-[#5A1E65] via-purple-700 to-fuchsia-600 text-white border-fuchsia-400/70 shadow-lg shadow-purple-500/25 scale-102 ring-2 ring-fuchsia-300/60'
                              : 'bg-white/90 hover:bg-gradient-to-br hover:from-purple-50 hover:to-fuchsia-50 text-slate-800 border-purple-200/70 hover:border-purple-400 shadow-2xs'
                          }`}
                        >
                          <span className="text-base sm:text-lg font-black leading-none">${tier.amount}</span>
                          {tier.amount === 50 && (
                            <span className={`text-[8px] font-extrabold uppercase mt-0.5 tracking-tight ${isSelected ? 'text-amber-300' : 'text-fuchsia-700'}`}>
                              Popular
                            </span>
                          )}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => {
                        if (!customDonation) setCustomDonation('75');
                      }}
                      className={`py-2.5 px-2 rounded-xl font-bold transition-all border text-center cursor-pointer flex flex-col items-center justify-center col-span-4 sm:col-span-1 ${
                        customDonation
                          ? 'bg-gradient-to-br from-[#5A1E65] via-purple-700 to-fuchsia-600 text-white border-fuchsia-400/70 shadow-lg shadow-purple-500/25 ring-2 ring-fuchsia-300/60'
                          : 'bg-white/90 hover:bg-gradient-to-br hover:from-purple-50 hover:to-amber-50 text-slate-800 border-purple-200/70 hover:border-purple-400 shadow-2xs'
                      }`}
                    >
                      <span className="text-xs sm:text-sm font-black">Custom</span>
                      <span className={`text-[8px] font-semibold ${customDonation ? 'text-purple-100' : 'text-slate-500'}`}>Any $</span>
                    </button>
                  </div>
                </div>

                {/* Custom Input Field (shown if Custom selected or filled) */}
                {customDonation && (
                  <div className="p-3 bg-purple-50/70 rounded-2xl border border-purple-200/90 animate-fadeIn">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-700 whitespace-nowrap">Custom Amount:</span>
                      <div className="relative flex-1">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 font-black text-slate-400 text-sm">$</span>
                        <input
                          type="number"
                          min="5"
                          placeholder="Enter gift amount"
                          value={customDonation}
                          onChange={(e) => {
                            setCustomDonation(e.target.value);
                            if (e.target.value && Number(e.target.value) > 0) {
                              setSelectedDonationTier(Number(e.target.value));
                            }
                          }}
                          className="w-full pl-7 pr-3 py-1.5 rounded-xl border border-purple-300 bg-white text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-purple-400"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Dynamic Impact Callout Banner */}
                <div className="p-3 sm:p-4 rounded-2xl bg-gradient-to-r from-purple-100/80 via-fuchsia-50/80 to-amber-100/70 border border-purple-300/70 flex items-start gap-3 shadow-xs">
                  <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#5A1E65] to-fuchsia-600 text-amber-300 flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                    <Star className="w-3.5 h-3.5 fill-amber-300" />
                  </span>
                  <div className="min-w-0">
                    <span className="text-xs font-black text-slate-950 block leading-tight">
                      {customDonation ? `Custom Gift of $${customDonation}` : activeTierObj.title}
                      {donationFreq === 'monthly' ? ' (GEM Membership)' : ''}
                    </span>
                    <p className="text-[11px] sm:text-xs text-slate-700 leading-snug mt-0.5 font-medium">
                      {customDonation
                        ? `Your $${customDonation} gift provides flexible barrier-free support, hot meals for youth, and free health testing navigation across Ventura County.`
                        : activeTierObj.impact}
                    </p>
                  </div>
                </div>

                {/* Prominent Action Button with Confetti */}
                <div className="flex flex-col gap-2 pt-1">
                  <Link
                    to={`/donate?amount=${customDonation || selectedDonationTier}&frequency=${donationFreq === 'monthly' ? 'monthly' : 'once'}`}
                    onClick={triggerMilestoneConfetti}
                    className="w-full py-3 sm:py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 hover:from-amber-200 hover:to-orange-300 !text-slate-950 font-black text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2 shadow-[0_10px_28px_-5px_rgba(245,158,11,0.5)] hover:shadow-[0_14px_34px_-5px_rgba(245,158,11,0.65)] hover:-translate-y-0.5 transition-all cursor-pointer text-center"
                  >
                    <Heart className="w-4 h-4 fill-current text-rose-700 animate-bounce shrink-0" />
                    <span className="truncate max-w-[80%] text-center">
                      Complete ${customDonation ? customDonation : selectedDonationTier} Gift Online {donationFreq === 'monthly' ? '/ Month' : ''}
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </Link>

                  {/* Trust and Non-profit Footnote in 1 line */}
                  <div className="flex items-center justify-center gap-2 text-[10px] sm:text-[11px] text-slate-600 flex-wrap text-center pt-1">
                    <span className="flex items-center gap-1 font-semibold text-slate-800">
                      <ShieldCheck className="w-3.5 h-3.5 text-fuchsia-700" />
                      <span>Official 501(c)(3)</span>
                    </span>
                    <span>·</span>
                    <span>Tax ID (EIN): <strong className="text-slate-900">{orgInfo.ein}</strong></span>
                    <span>·</span>
                    <span className="flex items-center gap-1">
                      <Lock className="w-3 h-3 text-slate-500" />
                      <span>Bank-grade 256-bit encrypted donor portal</span>
                    </span>
                  </div>
                </div>

              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ====================================================================
          UPCOMING EVENTS: BALANCED ROWS WITH GLASS CARDS
          ==================================================================== */}
      <section data-block-id="block-events" style={getSectionStyle('events_section', 4)} className="py-14 md:py-20 bg-gradient-to-b from-purple-100/40 via-rose-100/30 to-amber-100/30 border-b border-purple-200/60 relative overflow-hidden scroll-reveal">
        <div className="container-clean">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div className="flex flex-col gap-3 max-w-xl">
              <span className="glass-pill">
                {eventsProps.eyebrow || 'EVENTS & CALENDAR'}
              </span>
              <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900">
                {eventsProps.headline || 'Upcoming Community Events'}
              </h2>
            </div>
            <Link 
              to="/events" 
              className="btn-secondary"
            >
              <span>{eventsProps.ctaText || 'View Full Calendar'}</span>
              <Calendar className="w-4 h-4 text-slate-500" />
            </Link>
          </div>

          {/* Filter Pills with Vibrant Active State */}
          <div className="flex flex-wrap items-center gap-2.5 my-6">
            {eventCategories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedEventCategory(cat.id)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  selectedEventCategory === cat.id
                    ? 'bg-gradient-to-r from-[#5A1E65] to-purple-700 text-white shadow-md shadow-purple-500/20 scale-[1.03]'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-purple-300 hover:bg-purple-50/60 shadow-2xs'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Events List (2 balanced rows of 3 on desktop, swipable on mobile) */}
          <MobileCarousel cols={3} autoScrollMs={5000} className="items-stretch" cardClassName="h-full flex flex-col">
            {displayedEvents.map((evt, idx) => {
              const dateGradients = [
                'from-purple-800 via-[#5A1E65] to-indigo-900 text-white shadow-purple-500/25',
                'from-amber-500 via-orange-500 to-rose-600 text-white shadow-amber-500/25',
                'from-emerald-600 via-teal-600 to-cyan-700 text-white shadow-teal-500/25',
                'from-rose-600 via-pink-600 to-purple-800 text-white shadow-rose-500/25',
                'from-blue-600 via-indigo-600 to-purple-700 text-white shadow-blue-500/25',
                'from-violet-600 via-purple-700 to-fuchsia-800 text-white shadow-violet-500/25',
                'from-emerald-700 via-teal-700 to-slate-900 text-white shadow-emerald-500/25'
              ];

              let catBadge = "text-purple-800 bg-purple-100/70 border-purple-200";
              const catLower = (evt.category || '').toLowerCase();
              if (catLower.includes('youth')) catBadge = "text-amber-800 bg-amber-100/70 border-amber-200";
              else if (catLower.includes('health') || catLower.includes('screen')) catBadge = "text-teal-800 bg-teal-100/70 border-teal-200";
              else if (catLower.includes('senior') || catLower.includes('55')) catBadge = "text-emerald-800 bg-emerald-100/70 border-emerald-200";
              else if (catLower.includes('growth') || catLower.includes('toastmaster')) catBadge = "text-indigo-800 bg-indigo-100/70 border-indigo-200";
              else if (catLower.includes('pride') || catLower.includes('signature') || catLower.includes('walk') || catLower.includes('gala')) catBadge = "text-rose-800 bg-rose-100/70 border-rose-200";

              const isHomeFeatured = (evt.featuredOnHomepage === true || evt.isHighlighted === true) && !evt.isCancelled;
              return (
                <CardSpotlight
                  key={evt.id}
                  className={`${['card-vibrant-purple', 'card-vibrant-rose', 'card-vibrant-amber', 'card-vibrant-teal', 'card-vibrant-indigo'][idx % 5]} p-5 sm:p-6 shadow-sm hover:shadow-xl transition-all duration-200 flex-1 h-full flex flex-col justify-between rounded-3xl border-2 ${isHomeFeatured ? 'border-amber-400 ring-2 ring-amber-300/80 shadow-md' : 'border-purple-200/70'} overflow-hidden group`}
                  contentClassName="flex flex-col justify-between h-full"
                  tilt={false}
                  maxTilt={0}
                  scale={1}
                  glare={false}
                >
                  <div className="flex flex-col justify-between h-full gap-3.5">
                    
                    {/* Event Photography Header (or clean gradient badge header if Admin removed photo) */}
                    {evt.hideImage ? (
                      <div className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-gradient-to-r from-purple-900 via-[#5A1E65] to-indigo-900 text-white flex-wrap">
                        {(() => {
                          const parsed = parseEventDate(evt);
                          const badgeMonth = parsed
                            ? getLocalizedMonthAbbr(parsed.monthIndex, currentLang)
                            : (evt.month || 'EVT');
                          const badgeDay = evt.day || parsed?.dayStr || '—';
                          return (
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black uppercase tracking-wider text-amber-300 notranslate" translate="no">{badgeMonth}</span>
                              <span className="font-display text-lg font-black">{badgeDay}</span>
                            </div>
                          );
                        })()}
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {isHomeFeatured && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 shadow-xs">
                              <Star className="w-3 h-3 fill-slate-950 shrink-0" />
                              <span>{evt.highlightBadge || 'Featured Event'}</span>
                            </span>
                          )}
                          <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${catBadge}`}>
                            {evt.category}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-slate-100 shadow-xs border border-purple-200/60">
                        <AutoSlideImage
                          images={Array.isArray(evt.images) && evt.images.length > 0 ? evt.images : [evt.image || '/images/community-gathering.jpg']}
                          alt={evt.title}
                          className="w-full h-full"
                          imageFit="cover"
                          fallbackSrc="/images/community-gathering.jpg"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                        
                        {/* Floating Date Badge */}
                        <div className="absolute bottom-2.5 left-2.5">
                          {(() => {
                            const parsed = parseEventDate(evt);
                            const badgeMonth = parsed
                              ? getLocalizedMonthAbbr(parsed.monthIndex, currentLang)
                              : (evt.month || 'EVT');
                            const badgeDay = evt.day || parsed?.dayStr || '—';
                            return (
                              <div className={`flex flex-col items-center justify-center min-w-[68px] sm:min-w-[74px] px-3 py-2 rounded-xl bg-gradient-to-b ${dateGradients[idx % dateGradients.length]} text-white shadow-md backdrop-blur-xs`}>
                                <span className="text-[10px] font-black uppercase tracking-wider text-amber-200 leading-tight notranslate" translate="no">
                                  {badgeMonth}
                                </span>
                                <span className="font-display text-xl sm:text-2xl font-black leading-none pt-0.5">{badgeDay}</span>
                              </div>
                            );
                          })()}
                        </div>

                        {/* Featured & Category Chips */}
                        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5 pointer-events-none">
                          {isHomeFeatured ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 shadow-md shrink-0">
                              <Star className="w-3 h-3 fill-slate-950 shrink-0" />
                              <span>{evt.highlightBadge || 'Featured Event'}</span>
                            </span>
                          ) : <span />}
                          <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full shadow-xs backdrop-blur-md truncate max-w-[140px] ${catBadge}`}>
                            {evt.category}
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-xs text-slate-700 flex items-center gap-1.5 font-bold">
                        <Clock className="w-3.5 h-3.5 text-[#5A1E65]" /> {evt.time}
                      </span>
                      <span className="text-[11px] text-slate-500 font-semibold truncate">
                        📍 {evt.location || 'Ventura'}
                      </span>
                    </div>

                    <div className="flex flex-col gap-1.5 flex-1">
                      <h3 className="font-display text-lg font-black text-slate-950 pt-0.5 line-clamp-2 group-hover:text-[#5A1E65] transition-colors">
                        {evt.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-700 font-medium leading-relaxed line-clamp-2">
                        {evt.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-purple-100/80 mt-auto flex items-center justify-end relative z-20">
                      <Link 
                        to={evt.slug ? `/events/${evt.slug}` : '/events'}
                        className="btn-secondary text-xs py-2 px-4 w-full text-center font-bold justify-center"
                      >
                        <span>{evt.ctaText || 'Details & RSVP'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>

                  </div>
                </CardSpotlight>
              );
            })}
          </MobileCarousel>

          {/* Centered View All Action */}
          {filteredEvents.length > 6 && (
            <div className="flex flex-col items-center justify-center pt-8 text-center gap-3">
              <button
                type="button"
                onClick={() => setShowAllEvents((prev) => !prev)}
                className="btn-primary py-3 px-8 text-sm font-extrabold shadow-md hover:shadow-xl inline-flex items-center gap-2 cursor-pointer transition-all hover:scale-[1.02]"
              >
                <span>
                  {showAllEvents
                    ? 'Show Less Events'
                    : `View All Events (${Math.min(filteredEvents.length - 6, 9)} More)`}
                </span>
                <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${showAllEvents ? 'rotate-180' : ''}`} />
              </button>
              <div className="flex items-center gap-3 flex-wrap justify-center">
                <p className="text-xs text-slate-500 font-medium">
                  {showAllEvents
                    ? `Showing ${displayedEvents.length} upcoming events`
                    : `Showing 2 rows (${displayedEvents.length} events)`}
                </p>
                {filteredEvents.length > 15 && showAllEvents && (
                  <>
                    <span className="text-slate-300">·</span>
                    <Link
                      to="/events"
                      className="text-xs font-bold text-[#5A1E65] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Open Full Calendar ({filteredEvents.length} total)</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </>
                )}
              </div>
            </div>
          )}

        </div>
      </section>

      {/* ====================================================================
          PARTNERSHIPS & OFFICIAL SPONSORS SHOWCASE
          ==================================================================== */}
      <section
        data-block-id="block-partnerships"
        style={getSectionStyle('partnerships_section', 5)}
        className="py-16 md:py-22 bg-gradient-to-br from-[#230B34] via-[#46155E] to-[#1A2552] border-y border-purple-400/25 relative overflow-hidden scroll-reveal"
      >
        {/* Subtle Pride Spectrum Top Accent Hairline */}
        <div
          className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[#FF4D6D] via-[#FDB813] via-[#10B981] to-[#8B5CF6]"
          aria-hidden="true"
        />
        {/* Ambient Decorative Glow Orbs */}
        <div
          className="pointer-events-none absolute -top-28 -left-24 w-80 h-80 rounded-full bg-fuchsia-500/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-28 right-0 w-96 h-96 rounded-full bg-amber-400/15 blur-3xl"
          aria-hidden="true"
        />

        <div className="container-clean relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="flex flex-col gap-3.5 max-w-2xl min-w-0">
              <span className="inline-flex items-center gap-2 w-fit rounded-full px-3.5 py-1.5 text-[11px] font-black uppercase tracking-[0.16em] text-[#FFD166] bg-white/10 border border-white/20 backdrop-blur-md">
                <Award className="w-3.5 h-3.5 text-[#FDB813] shrink-0" />
                <span>{partnershipsProps.eyebrow || 'CIVIC & COMMUNITY ALLIANCES'}</span>
              </span>
              <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-black text-white tracking-tight leading-tight break-words">
                {partnershipsProps.headline || 'Partnerships & Official Sponsors.'}
              </h2>
              <p className="text-sm sm:text-base text-purple-100/90 leading-relaxed break-words">
                {partnershipsProps.description || 'Collaboration with public health agencies, philanthropic foundations, and regional allies powers free programs across all 10 Ventura County cities.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/sponsors"
                className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold bg-[#FDB813] hover:bg-[#ffca3a] !text-[#230B34] shadow-lg shadow-amber-500/25 transition-all hover:-translate-y-0.5"
              >
                <span>{partnershipsProps.ctaText || 'View All Sponsors & Partners'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
              <Link
                to="/sponsorships"
                className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold !text-white bg-white/18 hover:bg-white/28 border-2 border-white/65 shadow-md backdrop-blur-md transition-all hover:-translate-y-0.5"
              >
                <Sparkles className="w-4 h-4 text-[#FFD166] shrink-0" />
                <span>{partnershipsProps.secondaryCtaText || 'Become a 2027 Sponsor'}</span>
              </Link>
            </div>
          </div>

          {/* Horizontal Auto-Moving Partnerships Strip */}
          <div className="partners-marquee-wrap py-3">
            <div
              className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-20 bg-gradient-to-r from-[#280D3B] via-[#280D3B]/75 to-transparent z-10"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-20 bg-gradient-to-l from-[#1D2452] via-[#1D2452]/75 to-transparent z-10"
              aria-hidden="true"
            />

            <div className="partners-marquee-track">
              {[0, 1].map((dupIndex) => {
                const isDuplicate = dupIndex === 1;
                const partnerThemes = [
                  {
                    ribbon: 'from-[#7C3AED] via-[#C026D3] to-[#EC4899]',
                    ring: 'ring-purple-200',
                    pill: 'bg-purple-100 text-[#5A1E65] border-purple-200',
                    footerBg: 'bg-purple-50/80 border-purple-100',
                    badgeText: 'text-[#5A1E65]',
                    ctaBg: 'bg-[#5A1E65] hover:bg-[#461550] !text-white',
                    monogram: 'from-[#5A1E65] to-[#9333EA]',
                  },
                  {
                    ribbon: 'from-[#F59E0B] via-[#F97316] to-[#EC4899]',
                    ring: 'ring-amber-200',
                    pill: 'bg-amber-100 text-amber-900 border-amber-200',
                    footerBg: 'bg-amber-50/80 border-amber-100',
                    badgeText: 'text-amber-900',
                    ctaBg: 'bg-amber-600 hover:bg-amber-700 !text-white',
                    monogram: 'from-amber-500 to-orange-600',
                  },
                  {
                    ribbon: 'from-[#0D9488] via-[#06B6D4] to-[#3B82F6]',
                    ring: 'ring-teal-200',
                    pill: 'bg-teal-100 text-teal-900 border-teal-200',
                    footerBg: 'bg-teal-50/80 border-teal-100',
                    badgeText: 'text-teal-900',
                    ctaBg: 'bg-teal-700 hover:bg-teal-800 !text-white',
                    monogram: 'from-teal-600 to-cyan-600',
                  },
                  {
                    ribbon: 'from-[#4F46E5] via-[#7C3AED] to-[#0EA5E9]',
                    ring: 'ring-indigo-200',
                    pill: 'bg-indigo-100 text-indigo-900 border-indigo-200',
                    footerBg: 'bg-indigo-50/80 border-indigo-100',
                    badgeText: 'text-indigo-900',
                    ctaBg: 'bg-indigo-700 hover:bg-indigo-800 !text-white',
                    monogram: 'from-indigo-600 to-violet-600',
                  },
                ];

                return (
                  <div
                    key={dupIndex}
                    aria-hidden={isDuplicate ? 'true' : undefined}
                    className="flex items-stretch gap-5 shrink-0"
                  >
                    {(cmsSponsors || sponsorsList).map((partner, idx) => {
                      const theme = partnerThemes[idx % partnerThemes.length];
                      const monogramText = (partner.shortName || partner.name || 'DC')
                        .replace(/[^A-Za-z0-9]/g, '')
                        .slice(0, 4)
                        .toUpperCase() || 'DC';
                      const partnerLink = partner.url || '';

                      return (
                        <div
                          key={`${dupIndex}-${partner.shortName || partner.name || idx}`}
                          className="w-[300px] sm:w-[332px] shrink-0 rounded-2xl bg-white shadow-xl shadow-black/20 hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col justify-between border border-white/80"
                        >
                          {/* Vibrant Jewel-Tone Top Accent Bar */}
                          <div className={`h-2 w-full bg-gradient-to-r ${theme.ribbon}`} aria-hidden="true" />

                          <div className="p-5 flex-1 flex flex-col gap-3.5 min-w-0">
                            <div className="flex items-start gap-3.5 min-w-0">
                              <div className={`w-14 h-14 rounded-2xl bg-white ring-2 ${theme.ring} shadow-sm overflow-hidden flex items-center justify-center shrink-0 p-1.5 relative`}>
                                {partner.logo ? (
                                  <img
                                    src={partner.logo}
                                    alt={isDuplicate ? '' : partner.name}
                                    loading="eager"
                                    className="w-full h-full object-contain rounded-xl"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                      const fallback = e.currentTarget.nextElementSibling;
                                      if (fallback) fallback.style.display = 'flex';
                                    }}
                                  />
                                ) : null}
                                <span
                                  style={{ display: partner.logo ? 'none' : 'flex' }}
                                  className={`w-full h-full rounded-xl bg-gradient-to-br ${theme.monogram} text-white font-display font-black text-xs tracking-wider items-center justify-center`}
                                  aria-hidden="true"
                                >
                                  {monogramText}
                                </span>
                              </div>

                              <div className="min-w-0 flex-1 flex flex-col gap-1">
                                {partner.shortName && (
                                  <span className={`inline-block w-fit text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${theme.pill}`}>
                                    {partner.shortName}
                                  </span>
                                )}
                                <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-950 leading-snug break-words">
                                  {partner.name}
                                </h3>
                              </div>
                            </div>

                            {partner.role && (
                              <p className="text-sm text-slate-700 font-medium leading-relaxed break-words">
                                {partner.role}
                              </p>
                            )}
                          </div>

                          <div className={`px-5 py-3 border-t ${theme.footerBg} flex flex-wrap items-center justify-between gap-2 text-xs`}>
                            <span className={`${theme.badgeText} font-extrabold inline-flex items-center gap-1.5`}>
                              <Award className="w-3.5 h-3.5 shrink-0" />
                              <span>{partnershipsProps.partnerBadgeText || 'Official Partner'}</span>
                            </span>
                            {partnerLink ? (
                              <a
                                href={partnerLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                tabIndex={isDuplicate ? -1 : undefined}
                                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-bold text-[11px] transition-colors ${theme.ctaBg}`}
                              >
                                <span>{partnershipsProps.cardCtaText || 'Visit Partner'}</span>
                                <ArrowUpRight className="w-3 h-3 shrink-0" />
                              </a>
                            ) : (
                              <Link
                                to="/sponsors"
                                tabIndex={isDuplicate ? -1 : undefined}
                                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-bold text-[11px] transition-colors ${theme.ctaBg}`}
                              >
                                <span>{partnershipsProps.cardCtaText || 'Visit Partner'}</span>
                                <ArrowRight className="w-3 h-3 shrink-0" />
                              </Link>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          TESTIMONIALS & COMMUNITY VOICES: 3D EDITORIAL GRID
          ==================================================================== */}
      <section data-block-id="block-voices" style={getSectionStyle('community_voices', 9)} className="py-14 md:py-20 bg-gradient-to-b from-amber-100/30 via-purple-100/40 to-indigo-100/35 border-b border-purple-200/60 relative overflow-hidden scroll-reveal">
        <div className="container-clean">
          
          <div className="max-w-2xl mx-auto text-center mb-10 flex flex-col items-center gap-3">
            <span className="glass-pill text-xs font-bold text-[#5A1E65] bg-purple-50 border-purple-200">
              {voicesProps.eyebrow || 'COMMUNITY VOICES'}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-black text-slate-950 tracking-tight">
              {voicesProps.headline || "In our community's words."}
            </h2>
            <p className="text-sm sm:text-base text-slate-800 font-medium">
              {voicesProps.description || 'Real stories of care, belonging, and connection from every city in Ventura County.'}
            </p>
          </div>

          <div className="max-w-3xl mx-auto rounded-3xl bg-gradient-to-br from-[#0F2933] via-[#143A47] to-[#1B324B] border border-teal-300/20 shadow-xl p-8 sm:p-12 text-center relative overflow-hidden">
            {/* Subtle matte atmospheric tint */}
            <div
              className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-teal-400/10 blur-3xl pointer-events-none"
              aria-hidden="true"
            />
            <div
              className="absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-sky-400/10 blur-3xl pointer-events-none"
              aria-hidden="true"
            />

            <div className="relative z-10 space-y-5">
              <span className="inline-flex items-center px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest bg-teal-400/10 border border-teal-300/25 text-teal-200">
                {voicesProps.cardEyebrow || 'Community Voices · Ventura County'}
              </span>

              <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {voicesProps.cardHeadline || 'Sharing Authentic Stories Across Ventura County'}
              </h3>

              <p className="text-sm sm:text-base text-slate-200/90 font-normal leading-relaxed max-w-xl mx-auto">
                {voicesProps.cardDescription || 'We are currently gathering authentic community stories from LGBTQ+ individuals, youth, seniors, and families across Ventura County. Have an experience, reflection, or story to share?'}
              </p>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setStoryStatus('idle');
                    setStoryStatusMsg('');
                    setStoryModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#F4A261] hover:bg-[#F7B277] !text-slate-950 font-bold text-xs sm:text-sm shadow-sm hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
                >
                  <span>{voicesProps.ctaText || 'Submit Your Story to DCVC'}</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ====================================================================
          NEWSLETTER SIGNUP DISPATCH
          ==================================================================== */}
      <section data-block-id="block-newsletter" style={getSectionStyle('newsletter_section', 10)} className="py-12 bg-white">
        <div className="container-clean">
          <NewsletterSignup />
        </div>
      </section>

      {/* ====================================================================
          FINAL CALL TO ACTION: LUXURY 3D AURORA ARCHITECTURE
          ==================================================================== */}
      <section data-block-id="block-final-cta" style={getSectionStyle('final_cta', 11)} className="py-20 md:py-28 aurora-bg text-white relative overflow-hidden scroll-reveal">
        
        {/* Specular Ambient Glow Orbs */}
        <div 
          className="absolute -bottom-24 left-1/3 w-[36rem] h-[36rem] rounded-full bg-purple-500/20 blur-3xl pointer-events-none animate-pulse duration-1000" 
          aria-hidden="true" 
        />
        <div 
          className="absolute -top-24 right-1/4 w-[30rem] h-[30rem] rounded-full bg-amber-400/15 blur-3xl pointer-events-none" 
          aria-hidden="true" 
        />

        <div className="container-clean text-center flex flex-col items-center gap-6 max-w-3xl mx-auto relative z-10">
          
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 text-xs font-bold text-amber-300 border border-amber-400/30 backdrop-blur-md shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>{finalCtaProps.eyebrow || 'SUPPORT OUR 501(C)(3) MISSION'}</span>
          </span>

          <h2 className="font-display text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-white leading-tight tracking-tight">
            {finalCtaProps.headlineLine1 || '"We do what we do,'} <br className="hidden sm:inline" />
            <span className="font-serif italic font-normal text-amber-300">{finalCtaProps.headlineAccent || 'because of you."'}</span>
          </h2>

          <p className="text-sm md:text-base text-purple-100 leading-relaxed font-serif italic max-w-xl mx-auto">
            {finalCtaProps.description || 'Diversity Collective of Ventura County is solely dedicated to advocating for and caring for our local LGBTQ+ community. Your generosity ensures our doors remain open, safe, and free for all.'}
          </p>

          <div className="pt-3 flex flex-wrap items-center justify-center gap-3 sm:gap-4 w-full">
            <Link
              to="/donate"
              className="w-full sm:w-auto py-3.5 sm:py-4 px-5 sm:px-8 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 text-slate-950 font-black text-xs sm:text-base tracking-wide flex items-center justify-center gap-2 shadow-[0_10px_30px_-5px_rgba(245,158,11,0.5)] hover:shadow-[0_15px_40px_-5px_rgba(245,158,11,0.7)] hover:scale-103 transition-all cursor-pointer text-center max-w-full"
            >
              <Heart className="w-4 h-4 fill-current text-rose-700 animate-bounce flex-shrink-0" />
              <span className="truncate max-w-[280px] sm:max-w-none text-center">{finalCtaProps.primaryCtaText || 'Make a Community Gift Online'}</span>
              <ArrowRight className="w-4 h-4 flex-shrink-0" />
            </Link>
            {volunteerEnabled && finalCtaProps.showSecondaryCta !== false && (
              <Link
                to="/volunteer"
                className="w-full sm:w-auto py-3.5 sm:py-4 px-5 sm:px-8 rounded-2xl border-2 border-white/20 hover:border-white/50 bg-white/10 hover:bg-white/15 text-white text-xs sm:text-sm font-bold transition-all backdrop-blur-md interactive-card-3d flex items-center justify-center text-center max-w-full"
              >
                <span className="truncate max-w-[280px] sm:max-w-none text-center">{finalCtaProps.secondaryCtaText || 'Explore Volunteer Roles'}</span>
              </Link>
            )}
          </div>

          <p className="text-xs text-purple-200/80 pt-2 font-medium">
            Federal EIN: {orgInfo.ein} · California Registered 501(c)(3) Nonprofit · 100% Tax-Deductible
          </p>

        </div>
      </section>

      {storyModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="story-modal-title"
          onClick={() => setStoryModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-8 relative max-h-[90vh] overflow-y-auto text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setStoryModalOpen(false)}
              aria-label="Close story submission modal"
              className="absolute top-4 right-4 p-2 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1.5 mb-5 pr-8">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-100 text-[#5A1E65]">
                Community Voices · Ventura County
              </span>
              <h3 id="story-modal-title" className="font-display text-2xl font-black text-slate-950">
                Submit Your Story to DCVC
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Share an experience, reflection, or moment of belonging with our community. You may use your first name or a preferred alias.
              </p>
            </div>

            {storyStatus === 'success' ? (
              <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-sm text-emerald-950">Story Received!</h4>
                    <p className="text-xs text-emerald-900 mt-1 leading-relaxed">{storyStatusMsg}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStoryModalOpen(false)}
                  className="w-full py-2.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleStorySubmit} className="space-y-4">
                {storyStatus === 'error' && (
                  <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{storyStatusMsg}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="story-name" className="block text-xs font-bold text-slate-800 mb-1">
                      Name or Preferred Alias <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="story-name"
                      type="text"
                      required
                      value={storyForm.name}
                      onChange={(e) => setStoryForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder="e.g., Alex R."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-purple-600 outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="story-email" className="block text-xs font-bold text-slate-800 mb-1">
                      Email Address <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="story-email"
                      type="email"
                      required
                      value={storyForm.email}
                      onChange={(e) => setStoryForm((p) => ({ ...p, email: e.target.value }))}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-purple-600 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="story-city" className="block text-xs font-bold text-slate-800 mb-1">
                    City in Ventura County (Optional)
                  </label>
                  <input
                    id="story-city"
                    type="text"
                    value={storyForm.city}
                    onChange={(e) => setStoryForm((p) => ({ ...p, city: e.target.value }))}
                    placeholder="e.g., Ventura, Oxnard, Thousand Oaks"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-purple-600 outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="story-body" className="block text-xs font-bold text-slate-800 mb-1">
                    Your Story or Reflection <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    id="story-body"
                    rows={4}
                    required
                    value={storyForm.story}
                    onChange={(e) => setStoryForm((p) => ({ ...p, story: e.target.value }))}
                    placeholder="Share your experience with DCVC or our Ventura County LGBTQ+ community..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:ring-2 focus:ring-purple-600 outline-none resize-y"
                  />
                </div>

                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={storyForm.consent}
                    onChange={(e) => setStoryForm((p) => ({ ...p, consent: e.target.checked }))}
                    className="mt-0.5 w-4 h-4 accent-[#5A1E65]"
                  />
                  <span className="text-[11px] text-slate-700 leading-relaxed">
                    I give Diversity Collective Ventura County permission to review my submission and follow up via email if needed.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={storyStatus === 'loading'}
                  className="w-full py-3 rounded-full bg-[#5A1E65] hover:bg-purple-900 text-white font-extrabold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {storyStatus === 'loading' ? (
                    <span>Sending Story...</span>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Submit Story</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
