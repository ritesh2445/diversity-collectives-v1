import React, { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  MapPin, 
  ArrowRight, 
  Sparkles, 
  ChevronRight,
  HeartHandshake
} from 'lucide-react';
import { 
  getUpcomingWeeklySchedule, 
  DEFAULT_WEEKLY_SCHEDULE 
} from '../utils/recurringSchedule';
import { resolveProgramLink } from './WeeklyProgramsCalendar';
import { cmsStore } from '../services/cmsStore';
import MobileCarousel from './MobileCarousel';

const DAY_CARD_THEMES = [
  {
    outerGlow: 'from-fuchsia-500 via-purple-500 to-indigo-500',
    topBar: 'from-fuchsia-500 via-purple-500 to-indigo-500',
    bannerOverlay: 'from-purple-950/90 via-[#5A1E65]/65 to-fuchsia-900/35',
    surface: 'bg-gradient-to-br from-white via-fuchsia-50/75 to-purple-100/70',
    hoverShadow: 'hover:shadow-[0_20px_44px_-12px_rgba(168,85,247,0.38)]',
    dayLabel: 'text-fuchsia-200',
    divider: 'border-purple-200/80',
    itemBorder: 'border-purple-200/80 hover:border-fuchsia-400 border-l-4 border-l-fuchsia-500',
    badge: 'bg-gradient-to-r from-fuchsia-100 to-purple-100 text-fuchsia-950 border border-fuchsia-300/80',
    timePill: 'bg-purple-600 text-white shadow-2xs',
    link: 'text-fuchsia-700 hover:text-purple-950',
    fallbackPhoto: '/images/hero/elp-diversitycollective-main-copy-mwwj7zuw.webp'
  },
  {
    outerGlow: 'from-amber-400 via-orange-500 to-rose-500',
    topBar: 'from-amber-400 via-orange-500 to-rose-500',
    bannerOverlay: 'from-rose-950/90 via-orange-900/65 to-amber-700/35',
    surface: 'bg-gradient-to-br from-white via-amber-50/80 to-rose-100/70',
    hoverShadow: 'hover:shadow-[0_20px_44px_-12px_rgba(244,63,94,0.34)]',
    dayLabel: 'text-amber-200',
    divider: 'border-rose-200/80',
    itemBorder: 'border-rose-200/80 hover:border-amber-400 border-l-4 border-l-amber-500',
    badge: 'bg-gradient-to-r from-amber-100 to-rose-100 text-amber-950 border border-amber-300/80',
    timePill: 'bg-rose-600 text-white shadow-2xs',
    link: 'text-rose-700 hover:text-rose-950',
    fallbackPhoto: '/images/media/pride-month-2024-3-mx5ot3w7.webp'
  },
  {
    outerGlow: 'from-teal-400 via-sky-500 to-indigo-500',
    topBar: 'from-teal-400 via-sky-500 to-indigo-500',
    bannerOverlay: 'from-indigo-950/90 via-sky-900/65 to-teal-700/35',
    surface: 'bg-gradient-to-br from-white via-sky-50/80 to-teal-100/70',
    hoverShadow: 'hover:shadow-[0_20px_44px_-12px_rgba(14,165,233,0.34)]',
    dayLabel: 'text-sky-200',
    divider: 'border-sky-200/80',
    itemBorder: 'border-sky-200/80 hover:border-teal-400 border-l-4 border-l-teal-500',
    badge: 'bg-gradient-to-r from-teal-100 to-sky-100 text-teal-950 border border-teal-300/80',
    timePill: 'bg-sky-600 text-white shadow-2xs',
    link: 'text-sky-700 hover:text-indigo-950',
    fallbackPhoto: '/images/media/estebanleyvaphoto-diversitycollective-33-mx5pmka8.webp'
  },
];

function resolveWeeklyItemImage(
  item,
  programs = [],
  communityGroups = [],
  fallbackPhoto = '/images/hero/elp-diversitycollective-main-copy-mwwj7zuw.webp'
) {
  if (!item) return fallbackPhoto;
  if (item.hideImage === true) return '';
  // 1. Explicit Admin-uploaded image on the weekly item or event itself
  if (Array.isArray(item.images) && item.images[0]) return item.images[0];
  if (item.image && typeof item.image === 'string' && item.image.trim()) return item.image.trim();

  // 2. Matching Admin-managed Program photo (strictly respects hideImage)
  const text = `${item.id || ''} ${item.sourceId || ''} ${item.slug || ''} ${item.title || ''} ${item.name || ''} ${item.category || ''}`.toLowerCase();
  const matchedProg = (programs || []).find((p) => {
    const pSlug = String(p?.slug || '').toLowerCase().trim();
    const pTitle = String(p?.title || '').toLowerCase().trim();
    return (pSlug && text.includes(pSlug)) || (pTitle && text.includes(pTitle));
  });
  if (matchedProg) {
    if (matchedProg.hideImage === true) return '';
    if (Array.isArray(matchedProg.images) && matchedProg.images[0]) return matchedProg.images[0];
    if (matchedProg.heroImage) return matchedProg.heroImage;
    if (matchedProg.image) return matchedProg.image;
  }

  // 3. Matching Admin-managed Community Group photo
  const matchedGroup = (communityGroups || []).find((g) => {
    const gSlug = String(g?.slug || '').toLowerCase().trim();
    const gName = String(g?.name || g?.title || '').toLowerCase().trim();
    return (gSlug && text.includes(gSlug)) || (gName && text.includes(gName));
  });
  if (matchedGroup) {
    if (matchedGroup.hideImage === true) return '';
    if (Array.isArray(matchedGroup.images) && matchedGroup.images[0]) return matchedGroup.images[0];
    if (matchedGroup.image) return matchedGroup.image;
  }

  // 4. Verified real DCVC fallbacks only when no Admin image exists
  if (text.includes('rainbow') || text.includes('umbrella') || text.includes('youth')) return '/images/media/estebanleyvaphoto-diversitycollective-33-mx5pmka8.webp';
  if (text.includes('unicorn')) return '/images/little-unicorns.png';
  if (text.includes('pflag')) return '/images/media/pflag-mx10doml.webp';
  if (text.includes('shines') || text.includes('hiv') || text.includes('sti') || text.includes('screening')) return '/images/shines-screening.jpg';
  if (text.includes('transverse') || text.includes('trans')) return '/images/media/transverse-mx101nq2.webp';
  if (text.includes('men')) return '/images/media/mens-mx10kkcy.webp';
  if (text.includes('pride') || text.includes('human rights') || text.includes('pansexual')) return '/images/media/estebanleyvaphoto-diversitycollective-34-mx5nssif.webp';
  if (text.includes('silver') || text.includes('toastmaster') || text.includes('adulting')) return '/images/media/elp-diversitycollective-74of80-1-mx45qupa.webp';
  if (text.includes('narcotics') || text.includes('recovery')) return '/images/media/cc1-mx4594rp.webp';
  return fallbackPhoto;
}

function handleResilientImgError(e, fallbackSrc = '/images/hero/elp-diversitycollective-main-copy-mwwj7zuw.webp') {
  const img = e.currentTarget;
  const attempt = Number(img.dataset.fallbackAttempt || 0);
  const currentSrc = img.getAttribute('src') || '';

  // Attempt 1: If jsDelivr CDN failed, try same-origin local /images/... path
  if (attempt === 0 && currentSrc.includes('cdn.jsdelivr.net/gh/') && currentSrc.includes('/public/images/')) {
    img.dataset.fallbackAttempt = '1';
    img.src = currentSrc.slice(currentSrc.indexOf('/public/images/') + '/public'.length);
    return;
  }

  // Attempt 2: Try GitHub raw if jsDelivr failed and local file wasn't in checkout
  if (attempt <= 1 && currentSrc.includes('cdn.jsdelivr.net/gh/')) {
    const match = currentSrc.match(/cdn\.jsdelivr\.net\/gh\/([^/]+)\/([^/@]+)@([^/]+)\/(.+)$/);
    if (match) {
      img.dataset.fallbackAttempt = '2';
      img.src = `https://raw.githubusercontent.com/${match[1]}/${match[2]}/${match[3]}/${match[4]}`;
      return;
    }
  }

  // Attempt 3: Guaranteed real local DCVC fallback photo (never leave a blank grey box)
  if (attempt < 3 && fallbackSrc && currentSrc !== fallbackSrc) {
    img.dataset.fallbackAttempt = '3';
    img.src = fallbackSrc;
    return;
  }

  img.style.display = 'none';
}

export default function UpcomingWeekSection({ 
  props = {},
  schedule = null, 
  events = null,
  homepageOnly = true,
  style = {} 
}) {
  const [cmsTick, setCmsTick] = useState(0);

  useEffect(() => {
    return cmsStore.subscribe(() => setCmsTick((t) => t + 1));
  }, []);

  const activeSchedule = useMemo(() => {
    return schedule || cmsStore.getWeeklySchedule?.() || DEFAULT_WEEKLY_SCHEDULE;
  }, [schedule, cmsTick]);

  const allEvents = useMemo(() => {
    return events || cmsStore.getEvents?.() || [];
  }, [events, cmsTick]);

  const cmsPrograms = useMemo(() => {
    return cmsStore.getPrograms?.() || [];
  }, [cmsTick]);

  const cmsCommunityGroups = useMemo(() => {
    return cmsStore.getCommunityGroups?.() || [];
  }, [cmsTick]);

  const upcomingDays = useMemo(() => {
    return getUpcomingWeeklySchedule(new Date(), activeSchedule, allEvents, { homepageOnly });
  }, [activeSchedule, allEvents, homepageOnly]);

  if (upcomingDays.length === 0) {
    return null;
  }

  const ctaLabel =
    props?.ctaText && props.ctaText !== 'View All Gatherings' && props.ctaText !== 'View Weekly Schedule'
      ? props.ctaText
      : 'View Events';
  const ctaLink = props?.ctaLink || '/events';
  const cardFooterText = props?.cardFooterText || 'Free · No RSVP required';
  const cardFooterCtaText = props?.cardFooterCtaText || 'All Peer Groups →';
  const cardFooterCtaLink = props?.cardFooterCtaLink || '/community';

  return (
    <section 
      id="upcoming-week-section"
      data-block-id="block-upcoming-week"
      style={style}
      className="py-14 md:py-20 bg-gradient-to-br from-[#F9F2FF] via-[#FFF4F8] to-[#EEF8FF] border-b border-purple-200/70 relative overflow-hidden scroll-reveal"
    >
      {/* Rich multi-tone ambient lighting orbs */}
      <div 
        className="absolute -top-24 right-1/4 w-[28rem] h-[28rem] rounded-full bg-fuchsia-300/25 blur-3xl pointer-events-none" 
        aria-hidden="true" 
      />
      <div 
        className="absolute -bottom-24 left-6 w-[24rem] h-[24rem] rounded-full bg-amber-200/35 blur-3xl pointer-events-none" 
        aria-hidden="true" 
      />
      <div 
        className="absolute top-1/3 -right-16 w-80 h-80 rounded-full bg-sky-300/25 blur-3xl pointer-events-none" 
        aria-hidden="true" 
      />

      <div className="container-clean relative z-10">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="flex flex-col gap-3 max-w-2xl">
            <span className="glass-pill text-xs font-bold text-[#5A1E65] bg-gradient-to-r from-purple-100/90 via-fuchsia-50/90 to-amber-50/90 border border-purple-200/90 shadow-xs inline-flex items-center gap-1.5 w-fit">
              <CalendarIcon className="w-3.5 h-3.5 text-fuchsia-700" />
              {props?.eyebrow || 'THIS WEEK ACROSS VENTURA COUNTY'}
            </span>

            <h2 className="font-display text-2xl sm:text-4xl md:text-5xl font-extrabold text-slate-950 tracking-tight leading-tight">
              {props?.headline || 'Upcoming Programs & Events This Week'}
            </h2>

            <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-medium">
              {props?.description || 'Join affirming peer groups, youth circles, and wellness gatherings happening this week at our Community Resource Center. All programs are free and welcoming.'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to={ctaLink}
              className="py-3 px-6 rounded-full text-xs sm:text-sm font-extrabold !text-white bg-gradient-to-r from-[#5A1E65] via-purple-700 to-fuchsia-600 hover:brightness-110 hover:-translate-y-0.5 transition-all duration-300 inline-flex items-center justify-center gap-2 shadow-lg shadow-purple-500/25"
            >
              <span>{ctaLabel}</span>
              <ArrowRight className="w-4 h-4 !text-white" />
            </Link>
          </div>
        </div>

        {/* Days Swipable Carousel on Mobile / Grid on Desktop */}
        <MobileCarousel cols={3} autoScrollMs={0} className="items-stretch" cardClassName="h-full flex flex-col">
          {upcomingDays.map((dayGroup, idx) => {
            const theme = DAY_CARD_THEMES[idx % DAY_CARD_THEMES.length];
            const leadItem = dayGroup.items?.[0] || null;
            const dayHeroPhoto = resolveWeeklyItemImage(leadItem, cmsPrograms, cmsCommunityGroups, theme.fallbackPhoto);
            return (
              <div
                key={dayGroup.dayIso}
                className={`group p-[2px] rounded-3xl bg-gradient-to-br ${theme.outerGlow} transition-all duration-300 hover:-translate-y-1.5 ${theme.hoverShadow} h-full flex flex-col ${
                  dayGroup.isToday ? 'ring-2 ring-[#5A1E65]/35 shadow-xl' : 'shadow-md'
                }`}
              >
                <div
                  className={`relative overflow-hidden rounded-[calc(1.5rem-2px)] ${theme.surface} backdrop-blur-md flex flex-col justify-between h-full`}
                >
                  {/* Overlap-Safe Vibrant Photo Header Banner */}
                  <div className="relative min-h-[9.5rem] sm:min-h-[10.5rem] w-full overflow-hidden shrink-0 flex flex-col justify-end bg-gradient-to-br from-[#3b0764] via-[#5A1E65] to-indigo-950">
                    {dayHeroPhoto && (
                      <img
                        src={dayHeroPhoto}
                        alt={`${dayGroup.dayName} community gatherings`}
                        loading="eager"
                        decoding="async"
                        onError={(e) => handleResilientImgError(e, theme.fallbackPhoto)}
                        className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                      />
                    )}
                    <div className={`absolute inset-0 bg-gradient-to-t ${theme.bannerOverlay}`} />
                    <div className={`absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r ${theme.topBar} z-20`} aria-hidden="true" />

                    <div className="relative z-10 p-4 pt-6 flex flex-wrap items-end justify-between gap-2 min-w-0">
                      <div className="min-w-0">
                        <span className={`text-[11px] font-black uppercase tracking-widest ${theme.dayLabel} block drop-shadow-xs break-words`}>
                          {dayGroup.dayName}
                        </span>
                        <span className="font-display text-xl font-black text-white drop-shadow-sm block break-words">
                          {dayGroup.formattedDate}
                        </span>
                      </div>

                      {dayGroup.isToday ? (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400 text-slate-950 shadow-md animate-pulse shrink-0">
                          Happening Today
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-white/20 backdrop-blur-md text-white border border-white/30 shrink-0">
                          {dayGroup.items.length} {dayGroup.items.length === 1 ? 'Event' : 'Events'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Body: Scheduled Gatherings */}
                  <div className="p-5 flex flex-col justify-between gap-4 flex-1">
                    <div className="space-y-3">
                      {dayGroup.items.map((item) => {
                        const itemPhoto = resolveWeeklyItemImage(item, cmsPrograms, cmsCommunityGroups, theme.fallbackPhoto);
                        const itemLink = resolveProgramLink(item);
                        const isExternal = /^https?:\/\//i.test(itemLink);
                        return (
                          <div 
                            key={item.id}
                            className={`p-3 rounded-2xl bg-white/95 border ${theme.itemBorder} space-y-2 shadow-xs hover:shadow-md transition-all duration-200`}
                          >
                            <div className="flex items-start gap-3">
                              {itemPhoto && (
                                <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-slate-200 bg-white shadow-2xs">
                                  <img
                                    src={itemPhoto}
                                    alt={item.title}
                                    loading="eager"
                                    decoding="async"
                                    onError={(e) => handleResilientImgError(e, theme.fallbackPhoto)}
                                    className={`w-full h-full ${itemPhoto.includes('little-unicorns') ? 'object-contain p-0.5' : 'object-cover'}`}
                                  />
                                </div>
                              )}

                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center justify-between gap-1.5 flex-wrap">
                                  <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${theme.badge} break-words max-w-full`}>
                                    {item.recurrenceLabel || item.category}
                                  </span>

                                  {item.time && (
                                    <div className={`flex items-center gap-1 text-[10px] font-extrabold font-mono px-2 py-0.5 rounded-full ${theme.timePill}`}>
                                      <Clock className="w-2.5 h-2.5 shrink-0" />
                                      <span>{item.time}</span>
                                    </div>
                                  )}
                                </div>

                                <h3 className="font-display text-sm font-black text-slate-950 leading-snug break-words">
                                  {item.title}
                                </h3>
                              </div>
                            </div>

                            {item.description && (
                              <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed break-words">
                                {item.description}
                              </p>
                            )}

                            <div className="flex items-center justify-between gap-2 pt-1 text-[11px] flex-wrap">
                              <span className="text-slate-600 font-semibold flex items-center gap-1 min-w-0">
                                <MapPin className="w-3 h-3 text-amber-500 shrink-0" />
                                <span className="truncate">{item.location || 'DCVC Center'}</span>
                              </span>

                              {isExternal ? (
                                <a
                                  href={itemLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`font-extrabold ${theme.link} hover:underline flex items-center gap-0.5 shrink-0`}
                                >
                                  <span>{item.ctaText || 'Details'}</span>
                                  <ChevronRight className="w-3 h-3" />
                                </a>
                              ) : (
                                <Link
                                  to={itemLink}
                                  className={`font-extrabold ${theme.link} hover:underline flex items-center gap-0.5 shrink-0`}
                                >
                                  <span>{item.ctaText || 'Details'}</span>
                                  <ChevronRight className="w-3 h-3" />
                                </Link>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Day Card Footer */}
                    <div className={`pt-2.5 border-t ${theme.divider} text-[11px] text-slate-700 font-semibold flex items-center justify-between gap-2 flex-wrap`}>
                      <span>{cardFooterText}</span>
                      <Link to={cardFooterCtaLink} className={`${theme.link} font-extrabold hover:underline`}>
                        {cardFooterCtaText}
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </MobileCarousel>

      </div>
    </section>
  );
}
