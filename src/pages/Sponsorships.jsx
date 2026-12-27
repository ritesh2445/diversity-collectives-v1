import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { 
  FileText, 
  Download, 
  Eye, 
  ShieldCheck, 
  HeartHandshake, 
  Mail, 
  Phone, 
  MapPin, 
  ArrowRight,
  Search,
  CheckCircle2,
  Info,
  Award,
  Users,
  Globe,
  Building2,
  Gift,
  Check,
  Minus,
  Layers
} from 'lucide-react';
import { cmsStore, DEFAULT_SPONSORSHIP_PAGE_CONTENT } from '../services/cmsStore';
import { fetchAndApplyLiveSiteState, getFallbackApiBase } from '../services/liveSync';
import { usePageMeta } from '../utils/seo';

const CATEGORY_COLORS = {
  'Cover Letter': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Sponsorship Package': 'bg-purple-50 text-[#5A1E65] border-purple-200',
  'Strategic Proposal': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'Other': 'bg-slate-100 text-slate-700 border-slate-200'
};

const PILLAR_STYLES = [
  {
    cardBg: 'bg-gradient-to-br from-purple-50 via-white to-fuchsia-50/80 border-purple-200/80 hover:border-purple-400 hover:shadow-purple-500/15',
    badge: 'bg-purple-100/90 text-purple-800 border-purple-200',
    bar: 'from-purple-500 to-fuchsia-500'
  },
  {
    cardBg: 'bg-gradient-to-br from-amber-50 via-white to-orange-50/80 border-amber-200/80 hover:border-amber-400 hover:shadow-amber-500/15',
    badge: 'bg-amber-100/90 text-amber-800 border-amber-200',
    bar: 'from-amber-500 to-orange-500'
  },
  {
    cardBg: 'bg-gradient-to-br from-rose-50 via-white to-pink-50/80 border-rose-200/80 hover:border-rose-400 hover:shadow-rose-500/15',
    badge: 'bg-rose-100/90 text-rose-800 border-rose-200',
    bar: 'from-rose-500 to-pink-500'
  },
  {
    cardBg: 'bg-gradient-to-br from-emerald-50 via-white to-teal-50/80 border-emerald-200/80 hover:border-emerald-400 hover:shadow-emerald-500/15',
    badge: 'bg-emerald-100/90 text-emerald-800 border-emerald-200',
    bar: 'from-emerald-500 to-teal-500'
  }
];

const TIER_STYLES = [
  {
    accentBar: 'from-[#5A1E65] via-fuchsia-600 to-amber-400',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
    borderClass: 'border-[#5A1E65] ring-2 ring-[#5A1E65]/15 shadow-xl'
  },
  {
    accentBar: 'from-indigo-600 to-purple-600',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    borderClass: 'border-indigo-200 hover:border-indigo-400 shadow-md'
  },
  {
    accentBar: 'from-rose-500 to-amber-500',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    borderClass: 'border-rose-200 hover:border-rose-400 shadow-md'
  },
  {
    accentBar: 'from-emerald-500 to-teal-500',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    borderClass: 'border-emerald-200 hover:border-emerald-400 shadow-sm'
  },
  {
    accentBar: 'from-amber-500 to-orange-500',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-200',
    borderClass: 'border-amber-200 hover:border-amber-400 shadow-sm'
  }
];

const METRIC_STYLES = [
  { icon: Users, accent: 'text-[#5A1E65] bg-purple-50 border-purple-200' },
  { icon: Globe, accent: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
  { icon: Building2, accent: 'text-rose-700 bg-rose-50 border-rose-200' },
  { icon: ShieldCheck, accent: 'text-emerald-700 bg-emerald-50 border-emerald-200' }
];

const PATHWAY_ICONS = [HeartHandshake, Award, Gift];

export default function Sponsorships() {
  usePageMeta({
    title: 'Sponsorship & Corporate Partnerships | Diversity Collective Ventura County',
    description: 'Explore DCVC corporate sponsorship opportunities, investment packets, and strategic partnership proposals advancing LGBTQ+ advocacy, health, and youth safety across Ventura County.',
    canonicalPath: '/sponsorships'
  });

  const [pageContent, setPageContent] = useState(() => cmsStore.getSponsorshipPageContent());
  const [documents, setDocuments] = useState(() => cmsStore.getPublishedSponsorshipDocuments());
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchAndApplyLiveSiteState({ force: true }).catch(() => {});
    return cmsStore.subscribe(() => {
      setPageContent(cmsStore.getSponsorshipPageContent());
      setDocuments(cmsStore.getPublishedSponsorshipDocuments());
    });
  }, []);

  const resolveDocUrl = (url, { download = false } = {}) => {
    if (!url) return '#';
    let resolved = url;
    if (url.startsWith('/api/')) {
      const workerBase = getFallbackApiBase().replace(/\/api\/?$/, '');
      resolved = `${workerBase}${url}`;
    }
    if (download && resolved.includes('/api/documents/download/')) {
      resolved += resolved.includes('?') ? '&download=1' : '?download=1';
    }
    return resolved;
  };

  // Category counts based on published documents
  const categories = useMemo(() => {
    const counts = {
      'Cover Letter': 0,
      'Sponsorship Package': 0,
      'Strategic Proposal': 0,
      'Other': 0
    };
    documents.forEach(doc => {
      const cat = doc.category || 'Other';
      if (counts[cat] !== undefined) counts[cat]++;
      else counts['Other']++;
    });
    return counts;
  }, [documents]);

  const filteredDocuments = useMemo(() => {
    return documents.filter(doc => {
      const matchesCategory = activeCategory === 'all' || doc.category === activeCategory;
      const matchesSearch = !searchQuery.trim() || 
        doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (doc.description && doc.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (doc.year && String(doc.year).includes(searchQuery));
      return matchesCategory && matchesSearch;
    });
  }, [documents, activeCategory, searchQuery]);

  const contactEmail = pageContent.contactEmail || 'info@diversitycollective.org';

  return (
    <div className="w-full max-w-full overflow-x-clip pt-8 md:pt-14 pb-24 bg-transparent text-slate-800">

      {/* Hero & Introduction — Split Visual Showcase */}
      <section className="container-clean pb-14 border-b border-purple-100/80 relative overflow-hidden">
        <div 
          className="absolute -top-24 right-10 w-96 h-96 rounded-full bg-purple-200/35 blur-3xl pointer-events-none" 
          aria-hidden="true" 
        />
        <div 
          className="absolute top-1/2 -left-20 w-80 h-80 rounded-full bg-amber-100/45 blur-3xl pointer-events-none" 
          aria-hidden="true" 
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="glass-pill text-xs font-bold text-[#5A1E65] bg-purple-50 border-purple-200 shadow-xs flex items-center gap-1.5">
                <HeartHandshake className="w-3.5 h-3.5 text-[#5A1E65]" />
                {pageContent.heroEyebrow || DEFAULT_SPONSORSHIP_PAGE_CONTENT.heroEyebrow}
              </span>
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-gradient-to-r from-[#5A1E65] to-fuchsia-700 text-white shadow-xs">
                {pageContent.campaignBadge || DEFAULT_SPONSORSHIP_PAGE_CONTENT.campaignBadge}
              </span>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-100 text-amber-950 border border-amber-300">
                {pageContent.docLibraryBadge || DEFAULT_SPONSORSHIP_PAGE_CONTENT.docLibraryBadge}
              </span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-slate-950 leading-[1.06]">
              {pageContent.headline || DEFAULT_SPONSORSHIP_PAGE_CONTENT.headline}
            </h1>

            <p className="text-lg sm:text-xl font-serif italic text-[#5A1E65] leading-relaxed">
              {pageContent.subtitle || DEFAULT_SPONSORSHIP_PAGE_CONTENT.subtitle}
            </p>

            <p className="text-sm sm:text-base text-slate-700 leading-relaxed max-w-2xl">
              {pageContent.introduction || DEFAULT_SPONSORSHIP_PAGE_CONTENT.introduction}
            </p>

            {/* Quick Jump CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#tiers-2027"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#5A1E65] via-purple-700 to-fuchsia-600 hover:brightness-110 !text-white text-xs sm:text-sm font-black shadow-lg shadow-purple-500/25 transition-all hover:-translate-y-0.5"
              >
                <span>{pageContent.primaryCtaText || DEFAULT_SPONSORSHIP_PAGE_CONTENT.primaryCtaText}</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="#document-library"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white hover:bg-purple-50 !text-[#5A1E65] border-2 border-purple-200 text-xs sm:text-sm font-bold shadow-xs transition-colors"
              >
                <FileText className="w-4 h-4" />
                <span>{pageContent.secondaryCtaText || DEFAULT_SPONSORSHIP_PAGE_CONTENT.secondaryCtaText}</span>
              </a>
            </div>
          </div>

          {/* Right Column: Editable Authentic DCVC Community Photo Collage (Clear, Untinted Photos) */}
          {(() => {
            const collage = Array.isArray(pageContent.heroCollage) && pageContent.heroCollage.length > 0
              ? pageContent.heroCollage
              : DEFAULT_SPONSORSHIP_PAGE_CONTENT.heroCollage;
            const mainCard = collage[0] || DEFAULT_SPONSORSHIP_PAGE_CONTENT.heroCollage[0];
            const leftCard = collage[1] || DEFAULT_SPONSORSHIP_PAGE_CONTENT.heroCollage[1];
            const rightCard = collage[2] || DEFAULT_SPONSORSHIP_PAGE_CONTENT.heroCollage[2];
            const youthPromPhoto =
              leftCard.image && leftCard.image !== '/images/pride-prom.jpeg'
                ? leftCard.image
                : '/images/media/20240504-195308-mx5mubky.webp';
            return (
          <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
            <div className="col-span-2 rounded-3xl overflow-hidden shadow-xl border-2 border-purple-200/90 bg-white group flex flex-col">
              <div className="aspect-[16/9] w-full overflow-hidden bg-slate-100">
                <img
                  src={mainCard.image || '/images/hero/elp-diversitycollective-main-copy-mwwj7zuw.webp'}
                  alt={mainCard.title || 'Ventura County Pride and Diversity Collective community celebration'}
                  onError={(e) => { e.currentTarget.src = '/images/hero/elp-diversitycollective-main-copy-mwwj7zuw.webp'; }}
                  className="w-full h-full object-cover object-center group-hover:scale-103 transition-transform duration-500"
                />
              </div>
              <div className="px-4 py-3 sm:px-5 sm:py-3.5 bg-white border-t border-purple-100 flex flex-wrap items-center justify-between gap-2 min-w-0">
                <div className="min-w-0 flex-1">
                  {mainCard.eyebrow && (
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#5A1E65] block break-words">
                      {mainCard.eyebrow}
                    </span>
                  )}
                  <span className="font-display text-sm sm:text-base font-black text-slate-950 leading-snug block break-words">
                    {mainCard.title}
                  </span>
                </div>
                {mainCard.badge && (
                  <span className="px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase shrink-0 shadow-xs max-w-full break-words">
                    {mainCard.badge}
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden shadow-md border-2 border-rose-200/90 bg-white group flex flex-col">
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                <img
                  src={youthPromPhoto}
                  alt={leftCard.title || 'Annual Youth Pride Prom celebration'}
                  loading="eager"
                  onError={(e) => { e.currentTarget.src = '/images/media/20240504-195308-mx5mubky.webp'; }}
                  className="w-full h-full object-cover object-center group-hover:scale-103 transition-transform duration-500"
                />
              </div>
              <div className="px-3 py-2.5 bg-white border-t border-rose-100 min-w-0">
                {leftCard.eyebrow && (
                  <span className="block text-[9px] font-black uppercase tracking-wider text-rose-700 break-words">
                    {leftCard.eyebrow}
                  </span>
                )}
                <span className="text-xs font-black text-slate-950 leading-snug block break-words">
                  {leftCard.title}
                </span>
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden shadow-md border-2 border-teal-200/90 bg-white group flex flex-col">
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                <img
                  src={rightCard.image || '/images/media/estebanleyvaphoto-diversitycollective-34-mx5nssif.webp'}
                  alt={rightCard.title || 'Ventura County Pride partner activations'}
                  loading="eager"
                  onError={(e) => { e.currentTarget.src = '/images/media/estebanleyvaphoto-diversitycollective-34-mx5nssif.webp'; }}
                  className="w-full h-full object-cover object-center group-hover:scale-103 transition-transform duration-500"
                />
              </div>
              <div className="px-3 py-2.5 bg-white border-t border-teal-100 min-w-0">
                {rightCard.eyebrow && (
                  <span className="block text-[9px] font-black uppercase tracking-wider text-teal-700 break-words">
                    {rightCard.eyebrow}
                  </span>
                )}
                <span className="text-xs font-black text-slate-950 leading-snug block break-words">
                  {rightCard.title}
                </span>
              </div>
            </div>
          </div>
            );
          })()}
        </div>

        {/* 4 Core Pillars of DCVC Sponsorship */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-10">
          {(pageContent.pillars || DEFAULT_SPONSORSHIP_PAGE_CONTENT.pillars).map((item, idx) => {
            const pStyle = PILLAR_STYLES[idx % PILLAR_STYLES.length];
            return (
            <div
              key={`${item.pillar}-${idx}`}
              className={`group relative overflow-hidden p-5 rounded-2xl border-2 shadow-sm transition-all duration-300 ease-out hover:-translate-y-1.5 hover:shadow-xl flex flex-col gap-2 cursor-default ${pStyle.cardBg}`}
            >
              <div className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${pStyle.bar}`} aria-hidden="true" />
              <span className={`inline-block w-fit text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${pStyle.badge}`}>
                {item.pillar}
              </span>
              <span className="font-display font-black text-lg text-slate-950">
                {item.title}
              </span>
              <span className="text-xs font-medium text-slate-700 leading-relaxed">
                {item.desc}
              </span>
            </div>
            );
          })}
        </div>
      </section>

      {/* 2027 Sponsorship Investment Tiers */}
      <section id="tiers-2027" className="container-clean py-14 space-y-10 border-b border-purple-100/80">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <span className="text-xs font-bold text-[#5A1E65] uppercase tracking-wider flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-amber-500" />
              {pageContent.tiersEyebrow || DEFAULT_SPONSORSHIP_PAGE_CONTENT.tiersEyebrow}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-950 mt-1">
              {pageContent.tiersHeading || DEFAULT_SPONSORSHIP_PAGE_CONTENT.tiersHeading}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
              {pageContent.tiersSubtitle || DEFAULT_SPONSORSHIP_PAGE_CONTENT.tiersSubtitle}
            </p>
          </div>
          <a
            href="#tier-comparison"
            className="text-xs font-bold text-[#5A1E65] hover:underline flex items-center gap-1 shrink-0"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{pageContent.compareTiersLinkText || DEFAULT_SPONSORSHIP_PAGE_CONTENT.compareTiersLinkText}</span>
          </a>
        </div>

        {/* Tier Cards Grid — Clean Executive Jewel-Toned Headers (No Background Photos) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          {(pageContent.tiers || DEFAULT_SPONSORSHIP_PAGE_CONTENT.tiers).map((tier, idx) => {
            const tStyle = TIER_STYLES[idx % TIER_STYLES.length];
            const tierNumber = tier.number || String(idx + 1).padStart(2, '0');
            const tierVisuals = [
              { headerBg: 'bg-gradient-to-br from-[#3B0F54] via-[#5A1E65] to-[#7B2888]', surface: 'bg-gradient-to-b from-white via-purple-50/45 to-white' },
              { headerBg: 'bg-gradient-to-br from-[#1E1B4B] via-[#3730A3] to-[#5B21B6]', surface: 'bg-gradient-to-b from-white via-indigo-50/45 to-white' },
              { headerBg: 'bg-gradient-to-br from-[#701A3E] via-[#9D174D] to-[#BE185D]', surface: 'bg-gradient-to-b from-white via-rose-50/45 to-white' },
              { headerBg: 'bg-gradient-to-br from-[#0F3D3E] via-[#115E59] to-[#0F766E]', surface: 'bg-gradient-to-b from-white via-emerald-50/45 to-white' },
              { headerBg: 'bg-gradient-to-br from-[#78350F] via-[#B45309] to-[#D97706]', surface: 'bg-gradient-to-b from-white via-amber-50/45 to-white' }
            ];
            const visual = tierVisuals[idx % tierVisuals.length];
            return (
            <article
              key={tier.id || `${tier.name}-${idx}`}
              className={`group relative overflow-hidden rounded-3xl ${visual.surface} backdrop-blur-sm border-2 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl ${tStyle.borderClass} ${
                tier.featured ? 'md:col-span-2 lg:col-span-1 shadow-xl' : 'shadow-md'
              }`}
            >
              <div>
                {/* Overlap-Safe Normal-Flow Jewel-Toned Tier Header */}
                <div className={`relative min-h-[12.5rem] w-full overflow-hidden flex flex-col justify-between ${visual.headerBg}`}>
                  <div className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${tStyle.accentBar} z-20`} aria-hidden="true" />

                  <div className="relative z-10 flex flex-col justify-between flex-1 gap-5 p-5 pt-6 min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-2 min-w-0">
                      <span className="text-[10px] font-black font-mono uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/15 text-amber-200 border border-white/25 max-w-full break-words leading-tight">
                        TIER {tierNumber} · {tier.cadence}
                      </span>
                      {tier.badge && (
                        <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 shadow-sm shrink-0 max-w-full break-words leading-tight">
                          {tier.badge}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <h3 className="font-display text-xl sm:text-2xl font-black text-white leading-tight break-words">
                        {tier.name}
                      </h3>
                      <div className="mt-1 font-display text-2xl sm:text-3xl font-black text-amber-300 leading-tight break-words">
                        {tier.price}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Concise Summary & Benefits */}
                <div className="p-6 space-y-4">
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
                    {tier.summary}
                  </p>

                  <ul className="space-y-2.5 pt-3 border-t border-slate-200/80">
                    {(Array.isArray(tier.benefits) ? tier.benefits : []).map((benefit, bIdx) => (
                      <li key={`${bIdx}-${benefit}`} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-800 font-medium">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="px-6 pb-6 pt-4 mt-auto border-t border-slate-200/70">
                <a
                  href={`mailto:${contactEmail}?subject=${encodeURIComponent(`DCVC 2027 ${tier.name} (${tier.price}) Sponsorship Inquiry`)}`}
                  className={`w-full py-3 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all ${
                    tier.featured
                      ? 'bg-gradient-to-r from-[#5A1E65] via-purple-700 to-fuchsia-600 hover:brightness-110 !text-white shadow-md'
                      : 'bg-purple-100/80 hover:bg-[#5A1E65] !text-[#5A1E65] hover:!text-white border border-purple-200'
                  }`}
                >
                  <span>Inquire for {tier.name}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </article>
            );
          })}
        </div>

        {/* Structured Tier Comparison Table */}
        <div id="tier-comparison" className="pt-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-950">
                {pageContent.comparisonHeading || DEFAULT_SPONSORSHIP_PAGE_CONTENT.comparisonHeading}
              </h3>
              <p className="text-xs text-slate-600">
                {pageContent.comparisonSubtitle || DEFAULT_SPONSORSHIP_PAGE_CONTENT.comparisonSubtitle}
              </p>
            </div>
          </div>

          <div className="rounded-3xl border-2 border-purple-300/90 bg-white/95 shadow-md overflow-hidden">
            {/* PDF-style header bar */}
            <div className="bg-gradient-to-r from-[#5A1E65] via-purple-800 to-indigo-900 text-white px-5 py-3.5 border-b-4 border-amber-400 flex items-center justify-between gap-4">
              <span className="text-xs font-extrabold uppercase tracking-wider">
                {pageContent.comparisonMatrixTitle || DEFAULT_SPONSORSHIP_PAGE_CONTENT.comparisonMatrixTitle}
              </span>
              <span className="text-[11px] text-amber-200 font-semibold hidden sm:inline">
                Scroll horizontally on mobile if needed
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left border-collapse">
                <thead>
                  <tr className="text-xs font-extrabold border-b-2 border-slate-400">
                    <th scope="col" className="py-4 px-4 sm:px-5 w-52 bg-slate-900 text-white border-r-2 border-slate-600">
                      Benefit &amp; Alignment
                    </th>
                    {(pageContent.tiers || DEFAULT_SPONSORSHIP_PAGE_CONTENT.tiers).slice(0, 4).map((tier, cIdx) => {
                      const colHeads = [
                        { th: 'bg-[#5A1E65] text-white border-r-2 border-purple-400/50', price: 'text-amber-300' },
                        { th: 'bg-[#3730A3] text-white border-r-2 border-indigo-400/50', price: 'text-amber-200' },
                        { th: 'bg-[#9D174D] text-white border-r-2 border-rose-400/50', price: 'text-amber-200' },
                        { th: 'bg-[#0F766E] text-white', price: 'text-amber-200' }
                      ][cIdx];
                      return (
                        <th key={tier.id || cIdx} scope="col" className={`py-4 px-4 ${colHeads.th}`}>
                          <span className="font-display text-sm font-black tracking-tight block leading-snug">
                            {tier.name}
                          </span>
                          <span className={`block text-xs font-black mt-1 ${colHeads.price}`}>{tier.price}</span>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-slate-300 text-xs">
                  {(pageContent.comparisonRows || DEFAULT_SPONSORSHIP_PAGE_CONTENT.comparisonRows).map((row, idx) => {
                    const colBg = [
                      idx % 2 === 0
                        ? 'bg-purple-50/70 border-l-2 border-purple-300'
                        : 'bg-purple-50/95 border-l-2 border-purple-300',
                      idx % 2 === 0
                        ? 'bg-sky-50/70 border-l-2 border-sky-300'
                        : 'bg-sky-50/95 border-l-2 border-sky-300',
                      idx % 2 === 0
                        ? 'bg-rose-50/65 border-l-2 border-rose-300'
                        : 'bg-rose-50/95 border-l-2 border-rose-300',
                      idx % 2 === 0
                        ? 'bg-emerald-50/65 border-l-2 border-emerald-300'
                        : 'bg-emerald-50/95 border-l-2 border-emerald-300'
                    ];
                    const checkBadges = [
                      'bg-[#5A1E65] text-white',
                      'bg-[#3730A3] text-white',
                      'bg-[#9D174D] text-white',
                      'bg-[#0F766E] text-white'
                    ];

                    return (
                      <tr
                        key={`${row.feature}-${idx}`}
                        className={`border-b-2 border-slate-300 last:border-b-0 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/80'}`}
                      >
                        <th scope="row" className={`py-4 px-4 sm:px-5 font-extrabold text-slate-950 align-top ${idx % 2 === 0 ? 'bg-amber-50/45' : 'bg-amber-50/75'}`}>
                          {row.feature}
                        </th>
                        {(row.values || []).slice(0, 4).map((val, colIdx) => {
                          const isEmpty = val === false || val === null || val === undefined || String(val).trim() === '' || String(val).trim() === '-';
                          return (
                            <td
                              key={`${row.feature}-${colIdx}`}
                              className={`py-4 px-4 text-slate-900 align-top ${colBg[colIdx] || ''}`}
                            >
                              {isEmpty ? (
                                <span className="inline-flex items-center text-slate-400 font-bold" aria-label="Not included">
                                  <Minus className="w-4 h-4" />
                                </span>
                              ) : (
                                <span className="inline-flex items-start gap-2">
                                  <span className={`w-4 h-4 rounded-full inline-flex items-center justify-center shrink-0 mt-0.5 shadow-2xs ${checkBadges[colIdx] || 'bg-emerald-700 text-white'}`}>
                                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                                  </span>
                                  <span className="font-bold text-slate-950 leading-snug">{val}</span>
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* 2027 Community Impact & Partnership Pathways */}
      <section id="impact-2027" className="container-clean py-14 space-y-8 border-b border-purple-100/80">
        <div className="max-w-3xl">
          <span className="text-xs font-bold text-[#5A1E65] uppercase tracking-wider flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            {pageContent.impactEyebrow || DEFAULT_SPONSORSHIP_PAGE_CONTENT.impactEyebrow}
          </span>
          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-950 mt-1">
            {pageContent.impactHeading || DEFAULT_SPONSORSHIP_PAGE_CONTENT.impactHeading}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
            {pageContent.impactSubtitle || DEFAULT_SPONSORSHIP_PAGE_CONTENT.impactSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {(pageContent.impactMetrics || DEFAULT_SPONSORSHIP_PAGE_CONTENT.impactMetrics).map((metric, idx) => {
            const mStyle = METRIC_STYLES[idx % METRIC_STYLES.length];
            const Icon = mStyle.icon;
            const metricSurfaces = [
              'bg-gradient-to-br from-purple-50 via-white to-fuchsia-50 border-purple-200/90',
              'bg-gradient-to-br from-amber-50 via-white to-orange-50 border-amber-200/90',
              'bg-gradient-to-br from-rose-50 via-white to-pink-50 border-rose-200/90',
              'bg-gradient-to-br from-emerald-50 via-white to-teal-50 border-emerald-200/90'
            ];
            return (
              <div
                key={`${metric.label}-${idx}`}
                className={`p-6 rounded-3xl border-2 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all flex flex-col gap-2.5 ${metricSurfaces[idx % metricSurfaces.length]}`}
              >
                <span className={`w-10 h-10 rounded-xl border flex items-center justify-center shadow-2xs ${mStyle.accent}`}>
                  <Icon className="w-5 h-5" />
                </span>
                <div className="font-display text-3xl sm:text-4xl font-black text-slate-950">
                  {metric.value}
                </div>
                <div className="text-xs font-black uppercase tracking-wider text-[#5A1E65]">
                  {metric.label}
                </div>
                <p className="text-xs text-slate-700 leading-relaxed font-medium">
                  {metric.detail}
                </p>
              </div>
            );
          })}
        </div>

        {/* Custom Partnership Activations — Clean Editorial Cards (No Pictures Needed) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {(pageContent.activationPathways || DEFAULT_SPONSORSHIP_PAGE_CONTENT.activationPathways).map((pathway, idx) => {
            const Icon = PATHWAY_ICONS[idx % PATHWAY_ICONS.length];
            const pathwayThemes = [
              {
                bar: 'from-[#5A1E65] via-purple-600 to-fuchsia-500',
                card: 'bg-gradient-to-br from-purple-50/90 via-white to-fuchsia-50/60 border-purple-200/90 hover:border-purple-400',
                iconWrap: 'bg-[#5A1E65] text-amber-300'
              },
              {
                bar: 'from-rose-600 via-pink-500 to-amber-500',
                card: 'bg-gradient-to-br from-rose-50/90 via-white to-amber-50/60 border-rose-200/90 hover:border-rose-400',
                iconWrap: 'bg-rose-700 text-amber-300'
              },
              {
                bar: 'from-teal-600 via-emerald-500 to-sky-500',
                card: 'bg-gradient-to-br from-teal-50/90 via-white to-sky-50/60 border-teal-200/90 hover:border-teal-400',
                iconWrap: 'bg-teal-700 text-amber-300'
              }
            ];
            const pTheme = pathwayThemes[idx % pathwayThemes.length];
            return (
              <div
                key={`${pathway.title}-${idx}`}
                className={`rounded-3xl border-2 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all overflow-hidden flex flex-col ${pTheme.card}`}
              >
                <div className={`h-1.5 w-full bg-gradient-to-r ${pTheme.bar}`} aria-hidden="true" />
                <div className="p-6 flex flex-col gap-3.5 flex-1 min-w-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`p-2.5 rounded-2xl shrink-0 shadow-sm ${pTheme.iconWrap}`}>
                      <Icon className="w-5 h-5" />
                    </span>
                    <h3 className="font-display text-base sm:text-lg font-black text-slate-950 leading-snug break-words min-w-0">
                      {pathway.title}
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium break-words">
                    {pathway.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Document Library Section */}
      <section id="document-library" className="container-clean py-14 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <span className="text-xs font-bold text-[#5A1E65] uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              {pageContent.documentsEyebrow || DEFAULT_SPONSORSHIP_PAGE_CONTENT.documentsEyebrow}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-950 mt-1">
              {pageContent.sectionTitle || "Official Sponsorship Documents & Packets"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
              {pageContent.sectionSubtitle || "Explore our official 2027 corporate partnership opportunities, investment tier breakdowns, and strategic community impact blueprints. View online or download official PDFs."}
            </p>
          </div>

          {/* Quick Search */}
          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search documents or year..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#5A1E65]/20 focus:border-[#5A1E65]"
            />
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter documents by category">
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === 'all'}
            onClick={() => setActiveCategory('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
              activeCategory === 'all'
                ? 'bg-[#5A1E65] text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-purple-50 hover:text-[#5A1E65] border border-slate-200'
            }`}
          >
            All Documents ({documents.length})
          </button>

          {Object.entries(categories).map(([cat, count]) => {
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-[#5A1E65] text-white shadow-sm'
                    : 'bg-white text-slate-600 hover:bg-purple-50 hover:text-[#5A1E65] border border-slate-200'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        {/* Document Cards Grid */}
        {filteredDocuments.length === 0 ? (
          <div className="p-12 text-center rounded-3xl bg-white border border-dashed border-slate-200 space-y-3">
            <FileText className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="font-display text-lg font-bold text-slate-900">No sponsorship documents found</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {searchQuery ? `No documents matched "${searchQuery}". Try a different keyword.` : "There are currently no documents published in this category."}
            </p>
            {(activeCategory !== 'all' || searchQuery) && (
              <button
                type="button"
                onClick={() => { setActiveCategory('all'); setSearchQuery(''); }}
                className="text-xs font-bold text-[#5A1E65] hover:underline pt-2"
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {filteredDocuments.map((doc, idx) => {
              const categoryBadgeClass = CATEGORY_COLORS[doc.category] || CATEGORY_COLORS['Other'];
              const hasFile = Boolean(doc.fileUrl);
              const DOC_CARD_THEMES = [
                {
                  surface: 'bg-gradient-to-br from-purple-50/95 via-fuchsia-50/75 to-indigo-50/90',
                  border: 'border-purple-200/90 hover:border-purple-400',
                  topBar: 'from-[#5A1E65] via-purple-600 to-fuchsia-500',
                  divider: 'border-purple-200/70',
                  iconBg: 'bg-purple-100 text-[#5A1E65] border-purple-200',
                  viewBtn: 'bg-white/90 text-[#5A1E65] border-purple-300 hover:bg-purple-100/80',
                  downloadBtn: 'bg-gradient-to-r from-[#5A1E65] to-purple-700 !text-white hover:from-purple-900 hover:to-fuchsia-800'
                },
                {
                  surface: 'bg-gradient-to-br from-indigo-50/95 via-sky-50/75 to-purple-50/85',
                  border: 'border-indigo-200/90 hover:border-indigo-400',
                  topBar: 'from-indigo-600 via-blue-600 to-sky-500',
                  divider: 'border-indigo-200/70',
                  iconBg: 'bg-indigo-100 text-indigo-800 border-indigo-200',
                  viewBtn: 'bg-white/90 text-indigo-900 border-indigo-300 hover:bg-indigo-100/80',
                  downloadBtn: 'bg-gradient-to-r from-indigo-700 to-blue-700 !text-white hover:from-indigo-800 hover:to-blue-800'
                },
                {
                  surface: 'bg-gradient-to-br from-emerald-50/95 via-teal-50/75 to-cyan-50/85',
                  border: 'border-teal-200/90 hover:border-teal-400',
                  topBar: 'from-emerald-600 via-teal-600 to-cyan-500',
                  divider: 'border-teal-200/70',
                  iconBg: 'bg-teal-100 text-teal-800 border-teal-200',
                  viewBtn: 'bg-white/90 text-teal-900 border-teal-300 hover:bg-teal-100/80',
                  downloadBtn: 'bg-gradient-to-r from-teal-700 to-emerald-700 !text-white hover:from-teal-800 hover:to-emerald-800'
                },
                {
                  surface: 'bg-gradient-to-br from-rose-50/95 via-amber-50/75 to-purple-50/85',
                  border: 'border-rose-200/90 hover:border-rose-400',
                  topBar: 'from-rose-600 via-pink-600 to-amber-500',
                  divider: 'border-rose-200/70',
                  iconBg: 'bg-rose-100 text-rose-800 border-rose-200',
                  viewBtn: 'bg-white/90 text-rose-900 border-rose-300 hover:bg-rose-100/80',
                  downloadBtn: 'bg-gradient-to-r from-rose-700 to-[#5A1E65] !text-white hover:from-rose-800 hover:to-purple-900'
                }
              ];
              const cardTheme = DOC_CARD_THEMES[idx % DOC_CARD_THEMES.length];

              return (
                <article
                  key={doc.id}
                  className={`group relative overflow-hidden flex flex-col justify-between p-6 pt-7 rounded-3xl ${cardTheme.surface} border-2 ${cardTheme.border} shadow-md hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300`}
                >
                  {/* Top Vibrant Brand Accent Strip */}
                  <div className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${cardTheme.topBar}`} aria-hidden="true" />

                  <div className="space-y-4">
                    {/* Badges: Category & Year */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border shadow-2xs ${categoryBadgeClass}`}>
                        {doc.category || 'Sponsorship'}
                      </span>
                      {doc.year && (
                        <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-100/90 text-amber-950 border border-amber-300 font-mono">
                          {doc.year} Campaign
                        </span>
                      )}
                    </div>

                    {/* Title */}
                    <h3 className="font-display text-xl font-extrabold text-slate-950 group-hover:text-[#5A1E65] transition-colors leading-snug">
                      {doc.title}
                    </h3>

                    {/* Description */}
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed line-clamp-4">
                      {doc.description || "Official sponsorship publication from Diversity Collective Ventura County."}
                    </p>
                  </div>

                  {/* Actions & File Metadata */}
                  <div className={`pt-5 mt-6 border-t ${cardTheme.divider} space-y-3`}>
                    <div className="flex items-center justify-between text-[11px] text-slate-700 font-semibold">
                      <span className="flex items-center gap-1.5 text-slate-800 font-bold">
                        <span className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${cardTheme.iconBg}`}>
                          <FileText className="w-3.5 h-3.5" />
                        </span>
                        PDF Document
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-white/80 border border-slate-200/80 text-slate-700 font-semibold">
                        {doc.fileSize || 'Standard PDF'}
                      </span>
                    </div>

                    {hasFile ? (
                      <div className="grid grid-cols-2 gap-2.5 pt-1">
                        {/* View Action */}
                        <a
                          href={resolveDocUrl(doc.fileUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`py-2.5 px-3 text-xs font-extrabold rounded-xl border flex items-center justify-center gap-1.5 shadow-2xs transition-colors ${cardTheme.viewBtn}`}
                          title={`View ${doc.title} in new browser tab`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View PDF</span>
                        </a>

                        {/* Download Action */}
                        <a
                          href={resolveDocUrl(doc.fileUrl, { download: true })}
                          download={doc.fileName || `${doc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`}
                          className={`py-2.5 px-3 text-xs font-extrabold rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all ${cardTheme.downloadBtn}`}
                          title={`Download ${doc.title}`}
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download</span>
                        </a>
                      </div>
                    ) : (
                      <a
                        href={`mailto:${contactEmail}?subject=${encodeURIComponent(`Request Sponsorship Document: ${doc.title}`)}`}
                        className={`w-full py-2.5 px-3 text-xs font-extrabold rounded-xl flex items-center justify-center gap-1.5 border shadow-2xs transition-colors ${cardTheme.viewBtn}`}
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Request Document via Email</span>
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Contact / Partnership Enquiry Section */}
      <section className="container-clean pt-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-purple-950 via-[#5A1E65] to-indigo-950 text-white p-8 sm:p-12 shadow-2xl border border-purple-800/80">
          {/* Ambient glow */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-rose-500/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-amber-400/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="text-xs font-bold text-amber-300 uppercase tracking-widest flex items-center gap-2">
                <HeartHandshake className="w-4 h-4 text-amber-400 shrink-0" />
                {pageContent.contactEyebrow || DEFAULT_SPONSORSHIP_PAGE_CONTENT.contactEyebrow}
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white leading-tight break-words">
                {pageContent.contactHeading || "Ready to Discuss a Corporate Partnership?"}
              </h2>
              <p className="text-sm sm:text-base text-purple-100 leading-relaxed max-w-xl break-words">
                {pageContent.contactSubtitle || "Our leadership and community development team works directly with corporate sponsors to create tailored engagement packages, employee volunteer days, and premier brand recognition."}
              </p>

              {/* Note about GEM distinction */}
              <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/10 text-xs text-purple-200 flex items-start gap-2.5 max-w-xl">
                <Info className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <span>
                  <strong>Note:</strong> {pageContent.gemNote || DEFAULT_SPONSORSHIP_PAGE_CONTENT.gemNote}{' '}
                  <Link to="/donate" className="text-amber-300 underline font-bold hover:text-white">GEM Membership</Link>
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 space-y-4 min-w-0">
              <h3 className="font-display text-base font-bold text-white break-words">
                {pageContent.contactCardTitle || DEFAULT_SPONSORSHIP_PAGE_CONTENT.contactCardTitle}
              </h3>
              
              <div className="space-y-3 text-xs">
                <a
                  href={`mailto:${pageContent.contactEmail || 'info@diversitycollective.org'}?subject=DCVC%202027%20Corporate%20Partnership%20Inquiry`}
                  className="flex items-center gap-3 p-3 rounded-xl bg-white/10 hover:bg-white/20 transition-colors text-white font-medium"
                >
                  <Mail className="w-4 h-4 text-amber-300 shrink-0" />
                  <span className="truncate">{pageContent.contactEmail || 'info@diversitycollective.org'}</span>
                </a>

                <a
                  href="tel:+18056445428"
                  className="flex items-center gap-3 p-3 rounded-xl bg-white/10 hover:bg-white/20 transition-colors text-white font-medium"
                >
                  <Phone className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>{pageContent.contactPhone || '(805) 644-LGBT (5428)'}</span>
                </a>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-white/10 text-white/90">
                  <MapPin className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-white">Community Resource Center</p>
                    <p className="text-purple-100">{pageContent.contactAddress || '2471 Portola Road, Suite 100, Ventura, CA 93003'}</p>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <a
                  href={`mailto:${pageContent.contactEmail || 'info@diversitycollective.org'}?subject=DCVC%202027%20Corporate%20Partnership%20Inquiry`}
                  className="w-full py-3 px-4 rounded-xl text-center font-bold text-xs bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-md transition-colors flex items-center justify-center gap-2"
                >
                  <span>{pageContent.contactCtaText || "Email Partnership Inquiry"}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>

                <Link
                  to="/contact"
                  className="w-full py-2.5 px-4 rounded-xl text-center font-bold text-xs bg-transparent hover:bg-white/10 text-white border border-white/20 transition-colors"
                >
                  View Center Hours & Location
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
