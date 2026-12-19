import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Clock, 
  MapPin, 
  Mail, 
  ArrowUpRight, 
  ArrowRight, 
  Sparkles,
  Calendar,
  X,
  Check,
  Bell,
  BookOpen,
  Users,
  Shield,
  Heart,
  PlusCircle,
  ExternalLink,
  ChevronRight,
  Info,
  Star,
  Lock
} from 'lucide-react';
import { useLiveCommunityGroups, useLivePrograms } from '../hooks/useCmsLive';
import { getCommunityGroupData } from '../data/communityData';
import { submitInquiry } from '../services/api';
import CardSpotlight from '../components/CardSpotlight';
import MobileCarousel from '../components/MobileCarousel';
import { useScrollLock } from '../utils/scrollLock';
import { cmsStore } from '../services/cmsStore';
import { sanitizeHtml } from '../utils/sanitizeHtml';

function normalizeProgramKey(value) {
  const s = String(value || '')
    .toLowerCase()
    .replace(/by\s+the\s+transverse|by\s+transverse/g, '')
    .replace(/youth\s+group|support\s+group|group|chapter|educational\s+training/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  if (s.includes('trans peer') || s.includes('transverse')) return 'transverse';
  if (s.includes('rainbow umbrella')) return 'rainbow-umbrella';
  if (s.includes('little unicorns')) return 'little-unicorns';
  if (s.includes('queer adulting')) return 'queer-adulting';
  if (s.includes('silver collective')) return 'silver-collective';
  if (s.includes('diversity toastmasters') || s.includes('toastmasters')) return 'diversity-toastmasters';
  if (s.includes('pflag')) return 'pflag-ventura';
  if (s.includes('narcotics anonymous')) return 'narcotics-anonymous';
  if (s.includes('diversity shines') || s.includes('shines')) return 'diversity-shines';
  if (s.includes('mens collective') || s.includes('men s collective')) return 'mens-collective';
  return s;
}

export default function Community() {
  const communityGroups = useLiveCommunityGroups();
  const programs = useLivePrograms();
  const [selectedFilter, setSelectedFilter] = useState('All');
  
  // Modals state
  const [activeGroupModal, setActiveGroupModal] = useState(null);
  const [modalActiveTab, setModalActiveTab] = useState('details'); // 'details' | 'announcements' | 'blog'
  const [activeJoinModal, setActiveJoinModal] = useState(null);
  const [joinForm, setJoinForm] = useState({ name: '', preferredName: '', email: '', pronouns: '', notes: '', emailConsent: false });
  const [joinSubmitted, setJoinSubmitted] = useState(false);

  // Propose a Group Modal state
  const [showProposeModal, setShowProposeModal] = useState(false);
  const [proposeForm, setProposeForm] = useState({
    groupTitle: '',
    causeOrGoal: '',
    targetAudience: '',
    cadence: 'Bi-Weekly',
    format: 'In-Person at Community Resource Center',
    organizerName: '',
    organizerEmail: '',
    organizerPhone: '',
    supportNeeded: 'Meeting space and community promotion'
  });
  const [proposeSubmitted, setProposeSubmitted] = useState(false);

  // Merge all existing Programs and Community Groups into a unified, deduplicated directory
  // preserving every program's image, description, age group, schedule, /programs/:slug link,
  // and every community group's Explore modal (overview, announcements, stories/blog).
  const unifiedEntries = React.useMemo(() => {
    const groupByKey = new Map();
    const matchedGroupIndices = new Set();

    (communityGroups || []).forEach((g, idx) => {
      const slugKey = g.link && g.link.startsWith('/programs/') ? g.link.replace('/programs/', '').trim().toLowerCase() : '';
      const nameKey = normalizeProgramKey(g.name);
      if (slugKey) groupByKey.set(slugKey, { group: g, idx });
      if (nameKey) groupByKey.set(nameKey, { group: g, idx });
    });

    const merged = [];

    (programs || []).forEach((prog) => {
      const slug = String(prog.slug || '').trim().toLowerCase();
      const nameKey = normalizeProgramKey(prog.title || prog.name);
      const match = (slug && groupByKey.get(slug)) || (nameKey && groupByKey.get(nameKey)) || null;
      const g = match?.group || null;
      if (match) matchedGroupIndices.add(match.idx);

      const resolvedCategory = g?.category || (
        slug === 'diversity-shines' ? 'Health & Wellness'
        : slug === 'pride-training' ? 'Education & Training'
        : slug === 'community-resource-center' ? 'Resource Center'
        : 'DCVC Program'
      );

      merged.push({
        ...(g || {}),
        id: prog.id || prog.slug || g?.id || g?.name,
        slug: prog.slug || g?.slug || '',
        name: prog.title || g?.name || 'DCVC Program',
        tagline: prog.tagline || '',
        category: resolvedCategory,
        entryType: g ? 'Program & Community Group' : 'DCVC Program',
        isDcvcProgram: true,
        isCommunityGroup: Boolean(g),
        ages: g?.ages || prog.audience || '',
        frequency: prog.schedule || g?.frequency || 'Scheduled at DCVC',
        location: prog.location || g?.location || 'DCVC Community Resource Center',
        description: prog.summary || prog.description || g?.description || '',
        overview: g?.overview || prog.description || prog.summary || '',
        amenities: Array.isArray(prog.amenities) ? prog.amenities : [],
        guidelines: g?.guidelines || (Array.isArray(prog.amenities) ? prog.amenities : []),
        image: prog.heroImage || (Array.isArray(prog.images) && prog.images[0]) || g?.image || '/images/community-gathering.jpg',
        contact: prog.contactEmail || g?.contact || '',
        programLink: prog.ctaLink || (prog.slug ? `/programs/${prog.slug}` : (g?.link && g.link.startsWith('/programs/') ? g.link : '')),
        programCtaText: prog.ctaText || 'View Program',
        externalLink: g?.externalLink || '',
        externalLinkLabel: g?.externalLinkLabel || '',
        showExternalLink: g?.showExternalLink,
        announcements: g?.announcements,
        stories: g?.stories || g?.blogPosts,
        facilitator: g?.facilitator
      });
    });

    // Append any Community Groups that are not already represented by a Program entry (e.g., Men's Collective or custom admin groups)
    (communityGroups || []).forEach((g, idx) => {
      if (matchedGroupIndices.has(idx)) return;
      merged.push({
        ...g,
        id: g.id || g.slug || g.name,
        entryType: 'Community Peer Group',
        isDcvcProgram: false,
        isCommunityGroup: true,
        programLink: g.link && g.link.startsWith('/programs/') ? g.link : '',
        programCtaText: 'View Program'
      });
    });

    return merged;
  }, [programs, communityGroups]);

  const categories = React.useMemo(() => {
    const base = ['All', 'DCVC Programs', 'Community Peer Groups'];
    const dynamic = Array.from(new Set(unifiedEntries.map((item) => item.category).filter(Boolean)));
    return [...base, ...dynamic.filter((c) => !base.includes(c))];
  }, [unifiedEntries]);

  const filteredGroups = selectedFilter === 'All'
    ? unifiedEntries
    : selectedFilter === 'DCVC Programs'
      ? unifiedEntries.filter((g) => g.isDcvcProgram)
      : selectedFilter === 'Community Peer Groups'
        ? unifiedEntries.filter((g) => g.isCommunityGroup)
        : unifiedEntries.filter((g) => g.category === selectedFilter);

  // Open Details Modal
  const handleOpenDetails = (group, defaultTab = 'details') => {
    const seed = getCommunityGroupData(group.name) || {};
    const rawGuidelines = group.guidelines || seed.guidelines || [];
    const formattedGuidelines = Array.isArray(rawGuidelines) 
      ? rawGuidelines 
      : (typeof rawGuidelines === 'string' && rawGuidelines.trim() ? rawGuidelines.split('\n').map(s => s.trim()).filter(Boolean) : []);

    const enriched = {
      ...seed,
      ...group,
      overview: group.overview || seed.overview || group.description,
      facilitator: group.facilitator || seed.facilitator || 'DCVC Staff & Mentors',
      guidelines: formattedGuidelines,
      announcements: Array.isArray(group.announcements) && group.announcements.length > 0
        ? group.announcements.filter(a => a.published !== false && a.active !== false)
        : (seed.announcements || []),
      blogPosts: Array.isArray(group.stories || group.blogPosts) && (group.stories || group.blogPosts).length > 0
        ? (group.stories || group.blogPosts).filter(s => s.published !== false && s.active !== false)
        : (seed.blogPosts || [])
    };
    setActiveGroupModal(enriched);
    setModalActiveTab(defaultTab);
  };

  // Open Join Modal
  const handleOpenJoin = (group) => {
    const seed = getCommunityGroupData(group.name) || {};
    const enriched = { ...seed, ...group };
    setActiveJoinModal(enriched);
    setJoinSubmitted(false);
    setJoinForm({ name: '', preferredName: '', email: '', pronouns: '', notes: '', emailConsent: false });
  };

  // Handle Join Submit (Emails facilitator + confirmation to member)
  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    const groupSlug = activeJoinModal?.slug || (activeJoinModal?.name || 'general').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    try {
      const existing = JSON.parse(localStorage.getItem('dcvc_community_joins') || '[]');
      existing.push({
        id: `join-${Date.now()}`,
        groupSlug,
        groupName: activeJoinModal?.name,
        name: joinForm.name,
        preferredName: joinForm.preferredName || joinForm.name,
        email: joinForm.email,
        pronouns: joinForm.pronouns,
        accessibilityNotes: joinForm.notes,
        emailConsent: Boolean(joinForm.emailConsent),
        status: 'submitted',
        submittedAt: new Date().toISOString()
      });
      localStorage.setItem('dcvc_community_joins', JSON.stringify(existing));
    } catch {
      // Fallback
    }

    await submitInquiry({
      type: 'community_join',
      groupSlug,
      groupName: activeJoinModal?.name,
      name: joinForm.name,
      preferredName: joinForm.preferredName,
      email: joinForm.email,
      pronouns: joinForm.pronouns,
      accessibilityNotes: joinForm.notes,
      emailConsent: Boolean(joinForm.emailConsent),
      email_updates_consent: Boolean(joinForm.emailConsent),
      subject: `Join Circle: ${activeJoinModal?.name || 'DCVC Community Circle'}`,
      message: `Circle: ${activeJoinModal?.name}\nPreferred Name: ${joinForm.preferredName || joinForm.name}\nPronouns: ${joinForm.pronouns || 'Not provided'}\nAccommodations / Notes: ${joinForm.notes || 'None'}\nEmail Updates Consent: ${joinForm.emailConsent ? 'Yes (Opt-in confirmed)' : 'No'}`
    });
    setJoinSubmitted(true);
  };

  // Handle Propose Submit (Emails proposal confirmation + DCVC operations team)
  const handleProposeSubmit = async (e) => {
    e.preventDefault();
    try {
      const existing = JSON.parse(localStorage.getItem('dcvc_group_proposals') || '[]');
      existing.push({
        ...proposeForm,
        submittedAt: new Date().toISOString()
      });
      localStorage.setItem('dcvc_group_proposals', JSON.stringify(existing));
    } catch {
      // Fallback
    }

    await submitInquiry({
      type: 'group_proposal',
      name: proposeForm.organizerName,
      email: proposeForm.organizerEmail,
      phone: proposeForm.organizerPhone,
      subject: `New Community Circle Proposal: ${proposeForm.groupTitle}`,
      message: `Circle Name: ${proposeForm.groupTitle}\nCause/Goal: ${proposeForm.causeOrGoal}\nTarget Audience: ${proposeForm.targetAudience}\nCadence: ${proposeForm.cadence}\nFormat: ${proposeForm.format}\nSupport Needed: ${proposeForm.supportNeeded}`
    });
    setProposeSubmitted(true);
  };

  return (
    <div className="w-full max-w-full overflow-x-clip pt-8 md:pt-14 pb-20 bg-transparent text-slate-800 font-sans">
      
      {/* Header */}
      <section className="container-clean pb-14 border-b border-slate-100 relative overflow-hidden">
        {/* Specular Ambient Glow */}
        <div 
          className="absolute -top-24 right-10 w-96 h-96 rounded-full bg-purple-200/25 blur-3xl pointer-events-none" 
          aria-hidden="true" 
        />

        <div className="max-w-3xl relative z-10 flex flex-col gap-4">
          <span className="glass-pill text-xs font-bold text-[#5A1E65] bg-purple-50 border-purple-200/90 shadow-xs w-fit">
            {cmsStore.getSettings()?.pageCopy?.programs?.eyebrow || 'DCVC PROGRAMS & AFFIRMING PEER CIRCLES'}
          </span>
          <h1 className="font-display text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-slate-950 leading-[1.05]">
            {cmsStore.getSettings()?.pageCopy?.programs?.headline || 'Programs'}
          </h1>
          <p className="font-serif italic text-xl md:text-2xl text-slate-700 leading-relaxed pt-2">
            {cmsStore.getSettings()?.pageCopy?.programs?.description || '"We believe in the freedom to be your authentic self, both at home & in the community." Explore all DCVC programs, health services, and affirming peer support groups meeting regularly at our Community Resource Center.'}
          </p>
        </div>

        {/* Filter Pills with Stable Interaction */}
        <div className="flex flex-wrap items-center gap-2 pt-8">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedFilter(cat)}
              className={`px-4 py-2 text-xs font-extrabold rounded-full transition-all cursor-pointer border-2 ${
                selectedFilter === cat
                  ? 'bg-gradient-to-r from-[#5A1E65] via-purple-700 to-indigo-700 text-white border-purple-500 shadow-md shadow-purple-500/20 scale-[1.02]'
                  : 'bg-white/90 text-slate-700 border-purple-100 hover:border-purple-300 hover:bg-purple-50/60 hover:text-[#5A1E65]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Community Groups Grid in Stable Spotlight Cards */}
      <section className="container-clean py-16">
        <MobileCarousel cols={2} autoScrollMs={0} className="items-stretch" cardClassName="h-full flex flex-col">
          {filteredGroups.map((group, idx) => {
            const enriched = getCommunityGroupData(group.name);
            const annCount = enriched?.announcements?.length || 0;
            const blogCount = enriched?.blogPosts?.length || 0;
            const groupImg = group.image || (Array.isArray(group.images) && group.images[0]) || '/images/community-gathering.jpg';
            const cardThemes = [
              {
                topBar: 'from-[#5A1E65] via-purple-600 to-fuchsia-500',
                surface: 'bg-gradient-to-br from-purple-50/85 via-white to-fuchsia-50/75',
                border: 'border-purple-200/90 hover:border-purple-400',
                eyebrow: 'text-[#5A1E65]',
                scheduleBox: 'bg-white/90 border-purple-200/80',
                icon: 'text-[#5A1E65]'
              },
              {
                topBar: 'from-indigo-600 via-blue-600 to-sky-500',
                surface: 'bg-gradient-to-br from-indigo-50/85 via-white to-sky-50/75',
                border: 'border-indigo-200/90 hover:border-indigo-400',
                eyebrow: 'text-indigo-800',
                scheduleBox: 'bg-white/90 border-indigo-200/80',
                icon: 'text-indigo-700'
              },
              {
                topBar: 'from-teal-600 via-emerald-500 to-cyan-500',
                surface: 'bg-gradient-to-br from-teal-50/85 via-white to-emerald-50/75',
                border: 'border-teal-200/90 hover:border-teal-400',
                eyebrow: 'text-teal-800',
                scheduleBox: 'bg-white/90 border-teal-200/80',
                icon: 'text-teal-700'
              },
              {
                topBar: 'from-rose-600 via-pink-500 to-amber-500',
                surface: 'bg-gradient-to-br from-rose-50/85 via-white to-amber-50/75',
                border: 'border-rose-200/90 hover:border-rose-400',
                eyebrow: 'text-rose-800',
                scheduleBox: 'bg-white/90 border-rose-200/80',
                icon: 'text-rose-700'
              }
            ];
            const theme = cardThemes[idx % cardThemes.length];

            const fullDesc = String(group.description || '').trim();
            const isLongDesc = fullDesc.length > 98;
            const previewDesc = isLongDesc
              ? `${fullDesc.slice(0, 92).replace(/\s+\S*$/, '')}…`
              : fullDesc;

            return (
              <div
                key={group.id || group.slug || group.name}
                className={`relative ${theme.surface} rounded-3xl border-2 ${theme.border} shadow-md hover:shadow-2xl hover:shadow-purple-900/10 hover:-translate-y-1 transition-all duration-300 flex flex-col h-[650px] sm:h-[670px] lg:h-[690px] w-full overflow-hidden group`}
              >
                {/* Top Brand Color Accent Strip */}
                <div className={`h-1.5 w-full bg-gradient-to-r ${theme.topBar} shrink-0`} aria-hidden="true" />
                {/* Featured Picture: strict fixed height across all cards on mobile & desktop */}
                <div className="relative w-full h-[190px] sm:h-[215px] lg:h-[235px] overflow-hidden bg-slate-900 shrink-0 flex items-center justify-center">
                  <img
                    src={groupImg}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover blur-xl opacity-35 scale-125 pointer-events-none"
                  />
                  <img
                    src={groupImg}
                    alt={group.name}
                    className="relative z-[1] w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      e.currentTarget.src = '/images/community-gathering.jpg';
                    }}
                  />
                  {/* Subtle gradient vignette for badge legibility */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/30 pointer-events-none" />

                  {/* Badges on Picture */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 z-10">
                    <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-[#5A1E65]/90 backdrop-blur-md text-white shadow-sm flex items-center gap-1.5 border border-white/20 max-w-[65%] truncate">
                      <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
                      <span className="truncate">{group.category}</span>
                    </span>
                    {group.ages && (
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-white shadow-sm border border-white/10 max-w-[35%] truncate">
                        {group.ages}
                      </span>
                    )}
                  </div>
                </div>

                {/* Content Body */}
                <div className="p-5 sm:p-6 flex flex-col flex-1 min-h-0 gap-3">
                  {/* Title & Tagline (Strict uniform height) */}
                  <div className="h-[5rem] sm:h-[5.25rem] shrink-0 overflow-hidden">
                    <span className={`text-[11px] font-black uppercase tracking-wider block mb-1 truncate ${theme.eyebrow}`}>
                      {group.isDcvcProgram && group.isCommunityGroup
                        ? 'DCVC PROGRAM & PEER CIRCLE'
                        : group.isDcvcProgram
                          ? 'DCVC PROGRAM'
                          : 'AFFIRMING COMMUNITY GROUP'}
                    </span>
                    <h2 className="font-display text-xl sm:text-2xl font-black text-slate-900 group-hover:text-[#5A1E65] transition-colors tracking-tight leading-tight line-clamp-2">
                      {group.programLink ? (
                        <Link to={group.programLink} className="hover:text-[#5A1E65] transition-colors">
                          {group.name}
                        </Link>
                      ) : (
                        group.name
                      )}
                    </h2>
                    {group.tagline && (
                      <p className="text-xs font-semibold text-purple-800/80 mt-0.5 line-clamp-1">
                        {group.tagline}
                      </p>
                    )}
                  </div>

                  {/* Description with inline "More" button when long (always visible, keeps every card identical height) */}
                  <div className="h-[4.75rem] sm:h-[5rem] shrink-0 overflow-hidden">
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {previewDesc}
                      {isLongDesc && (
                        <>
                          {' '}
                          <button
                            type="button"
                            onClick={() => handleOpenDetails(group, 'details')}
                            className="inline font-extrabold text-[#5A1E65] hover:text-purple-900 underline underline-offset-2 cursor-pointer"
                          >
                            More
                          </button>
                        </>
                      )}
                    </p>
                  </div>

                  {/* Schedule & Location Box (Strict uniform height) */}
                  <div className={`px-3.5 py-3 rounded-2xl border space-y-1.5 text-xs sm:text-sm shadow-2xs h-[5.25rem] shrink-0 overflow-hidden flex flex-col justify-center ${theme.scheduleBox}`}>
                    <div className="flex items-start gap-2">
                      <Clock className={`w-4 h-4 shrink-0 mt-0.5 ${theme.icon}`} />
                      <span className="text-slate-700 font-medium line-clamp-1">
                        <strong className="text-slate-900">Meets:</strong> {group.frequency}
                      </span>
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin className={`w-4 h-4 shrink-0 mt-0.5 ${theme.icon}`} />
                      <span className="text-slate-700 font-medium line-clamp-1">
                        <strong className="text-slate-900">Location:</strong> {group.location}
                      </span>
                    </div>
                  </div>

                  {/* Sub-page quick indicators (Fixed uniform height slot) */}
                  <div className="h-[2.25rem] shrink-0 flex items-center gap-2 text-xs font-bold overflow-hidden">
                    {annCount > 0 && (
                      <button
                        type="button"
                        onClick={() => handleOpenDetails(group, 'announcements')}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-purple-50 hover:bg-purple-100 text-[#5A1E65] border border-purple-200 shadow-2xs transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <Bell className="w-3.5 h-3.5 shrink-0" />
                        <span>{annCount} {annCount === 1 ? 'Announcement' : 'Announcements'}</span>
                      </button>
                    )}
                    {blogCount > 0 && (
                      <button
                        type="button"
                        onClick={() => handleOpenDetails(group, 'blog')}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-[#5A1E65] shrink-0" />
                        <span>{blogCount} {blogCount === 1 ? 'Story' : 'Stories'}</span>
                      </button>
                    )}
                    {annCount === 0 && blogCount === 0 && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold truncate">
                        Drop-in Welcome · No RSVP Required
                      </span>
                    )}
                  </div>

                  {/* Primary Action Buttons pinned to bottom with mt-auto (Zero overlap on mobile & desktop) */}
                  <div className="pt-3 mt-auto border-t border-slate-200/70 shrink-0 space-y-2">
                    <div className="flex items-center justify-between gap-1.5 min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        {group.programLink && (
                          <Link
                            to={group.programLink}
                            className="py-2 px-2.5 sm:px-3.5 text-[11px] sm:text-xs font-extrabold inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#5A1E65] to-purple-700 hover:from-purple-900 hover:to-fuchsia-800 !text-white shadow-sm transition-all whitespace-nowrap shrink-0"
                          >
                            <span>View Program</span>
                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => handleOpenDetails(group, 'details')}
                          className="py-2 px-2.5 sm:px-3.5 text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 rounded-xl bg-white hover:bg-purple-50 text-slate-800 hover:text-[#5A1E65] border border-slate-200 hover:border-purple-200 shadow-2xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Info className="w-3.5 h-3.5 text-[#5A1E65] shrink-0" />
                          <span className="sm:hidden">Explore</span>
                          <span className="hidden sm:inline">Explore Details</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {group.externalLink && group.externalLink.trim() && group.showExternalLink !== false && (
                          <a
                            href={group.externalLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-8 h-8 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs border border-slate-200 shadow-2xs transition-colors inline-flex items-center justify-center cursor-pointer shrink-0"
                            title="Visit external group page"
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-[#5A1E65]" />
                          </a>
                        )}
                        {group.contact && group.contact.trim() && group.contact.trim().toLowerCase() !== 'info@diversitycollective.org' && (
                          <a
                            href={`mailto:${group.contact}?subject=Inquiry%20Regarding%20${encodeURIComponent(group.name)}`}
                            className="w-8 h-8 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs border border-slate-200 shadow-2xs transition-colors inline-flex items-center justify-center cursor-pointer shrink-0"
                            title={`Email ${group.contact}`}
                          >
                            <Mail className="w-3.5 h-3.5 text-[#5A1E65]" />
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Community footnote */}
                    <div className="text-center text-[11px] text-slate-500 font-medium flex items-center justify-center gap-1.5 truncate">
                      <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate">Free, Affirming LGBTQ+ Program • Drop-in Welcomed</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </MobileCarousel>

      </section>

      {/* Propose / Request a Small Group Section */}
      <section className="container-clean pt-4 pb-12">
        <div className="p-8 md:p-12 rounded-3xl bg-gradient-to-r from-[#5A1E65] via-purple-900 to-[#31103B] text-white shadow-2xl flex flex-col lg:flex-row items-center justify-between gap-8 relative overflow-hidden">
          
          <div className="space-y-3 relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-bold text-amber-300 border border-amber-400/30 backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>GRASSROOTS INITIATIVES & MUTUAL AID</span>
            </span>
            <h3 className="font-display text-2xl sm:text-3xl md:text-4xl font-black text-white leading-tight">
              Want to Build a Group for a Good Cause or Shared Interest?
            </h3>
            <p className="text-xs sm:text-sm text-purple-100 leading-relaxed font-medium">
              Diversity Collective welcomes community-led ideas! Whether you want to start a neurodivergent LGBTQ+ circle, parents of trans youth meetup, arts & craft collective, or book club, we offer free meeting space at Portola Road, guidance, and outreach.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowProposeModal(true);
              setProposeSubmitted(false);
            }}
            className="py-4 px-8 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 !text-slate-950 font-black text-sm shadow-[0_10px_25px_-5px_rgba(245,158,11,0.5)] hover:scale-103 transition-all flex-shrink-0 cursor-pointer flex items-center gap-2 relative z-10 whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4 !text-slate-950 stroke-current" />
            <span className="!text-slate-950 font-black">Request DCVC to Build a Group</span>
            <ArrowRight className="w-4 h-4 !text-slate-950 stroke-current" />
          </button>
        </div>
      </section>

      {/* ====================================================================
          MODAL 1: COMPREHENSIVE GROUP DETAILS, ANNOUNCEMENTS & BLOG
          ==================================================================== */}
      {activeGroupModal && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-[99995] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border-2 border-purple-300/80 overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Top Pride Rainbow Accent Ribbon */}
            <div className="h-1.5 w-full pride-rainbow-bar shrink-0" aria-hidden="true" />

            {/* Vibrant Gradient Modal Header */}
            <div className="p-5 sm:p-6 bg-gradient-to-r from-[#4A1456] via-[#5A1E65] to-indigo-900 text-white flex items-start justify-between gap-4 relative overflow-hidden shrink-0">
              <div className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-fuchsia-500/20 blur-2xl pointer-events-none" aria-hidden="true" />
              <div className="relative z-10 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-950 bg-amber-300 px-2.5 py-0.5 rounded-full shadow-xs inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    <span>{activeGroupModal.category}</span>
                  </span>
                  {activeGroupModal.ages && (
                    <span className="text-[10px] font-bold text-purple-100 bg-white/15 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-white/25">
                      {activeGroupModal.ages}
                    </span>
                  )}
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">
                  {activeGroupModal.name}
                </h3>
                {activeGroupModal.tagline && (
                  <p className="text-xs sm:text-sm text-purple-200 font-medium mt-1">
                    {activeGroupModal.tagline}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setActiveGroupModal(null)}
                className="relative z-10 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 transition-colors cursor-pointer shrink-0"
                title="Close"
                aria-label="Close details modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Vibrant Pill Navigation Tabs (Details / Announcements / Blog) */}
            <div className="flex items-center px-5 py-2.5 bg-gradient-to-r from-purple-50 via-indigo-50/70 to-fuchsia-50/70 border-b border-purple-200/80 gap-2 overflow-x-auto shrink-0">
              <button
                type="button"
                onClick={() => setModalActiveTab('details')}
                className={`py-2 px-3.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                  modalActiveTab === 'details'
                    ? 'bg-gradient-to-r from-[#5A1E65] to-purple-700 text-white shadow-sm'
                    : 'bg-white/80 text-slate-700 hover:bg-purple-100 hover:text-[#5A1E65] border border-purple-200/60'
                }`}
              >
                <Info className="w-3.5 h-3.5" />
                <span>Overview &amp; Guidelines</span>
              </button>

              <button
                type="button"
                onClick={() => setModalActiveTab('announcements')}
                className={`py-2 px-3.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                  modalActiveTab === 'announcements'
                    ? 'bg-gradient-to-r from-amber-500 to-rose-600 text-white shadow-sm'
                    : 'bg-white/80 text-slate-700 hover:bg-amber-100 hover:text-amber-950 border border-purple-200/60'
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Announcements ({activeGroupModal.announcements?.length || 0})</span>
              </button>

              <button
                type="button"
                onClick={() => setModalActiveTab('blog')}
                className={`py-2 px-3.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                  modalActiveTab === 'blog'
                    ? 'bg-gradient-to-r from-teal-600 to-indigo-600 text-white shadow-sm'
                    : 'bg-white/80 text-slate-700 hover:bg-teal-100 hover:text-teal-950 border border-purple-200/60'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Stories &amp; Blog ({activeGroupModal.blogPosts?.length || 0})</span>
              </button>
            </div>

            {/* Modal Content Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-grow leading-relaxed bg-gradient-to-b from-purple-50/40 via-white to-indigo-50/35">
              
              {/* TAB 1: DETAILS */}
              {modalActiveTab === 'details' && (
                <div className="space-y-4 text-xs sm:text-sm text-slate-700">
                  {/* About Card */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-purple-50/90 via-white to-fuchsia-50/70 border-2 border-purple-200/80 shadow-2xs space-y-2">
                    <h4 className="font-display font-black text-[#5A1E65] text-sm sm:text-base flex items-center gap-2">
                      <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#5A1E65] to-fuchsia-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <Heart className="w-3.5 h-3.5" />
                      </span>
                      <span>About This Program &amp; Peer Circle</span>
                    </h4>
                    <p className="leading-relaxed font-medium text-slate-800">
                      {activeGroupModal.overview || activeGroupModal.description}
                    </p>
                  </div>

                  {/* Schedule & Location Dual Vibrant Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/90 via-white to-sky-50/80 border-2 border-indigo-200/80 shadow-2xs flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-black uppercase tracking-wider text-indigo-800 block">
                          Meeting Frequency
                        </span>
                        <span className="font-bold text-slate-900 text-xs sm:text-sm block mt-0.5 leading-snug">
                          {activeGroupModal.frequency}
                        </span>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-gradient-to-br from-teal-50/90 via-white to-emerald-50/80 border-2 border-teal-200/80 shadow-2xs flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-600 to-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-black uppercase tracking-wider text-teal-800 block">
                          Meeting Location
                        </span>
                        <span className="font-bold text-slate-900 text-xs sm:text-sm block mt-0.5 leading-snug">
                          {activeGroupModal.location}
                        </span>
                      </div>
                    </div>
                  </div>

                  {activeGroupModal.guidelines && activeGroupModal.guidelines.length > 0 && (
                    <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-50/85 via-white to-teal-50/75 border-2 border-emerald-200/80 shadow-2xs space-y-3">
                      <h4 className="font-display font-black text-emerald-950 text-sm sm:text-base flex items-center gap-2">
                        <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                          <Shield className="w-3.5 h-3.5" />
                        </span>
                        <span>Community Agreements &amp; Safe Space Guidelines</span>
                      </h4>
                      <ul className="space-y-2">
                        {activeGroupModal.guidelines.map((g, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 font-medium text-slate-800 bg-white/85 px-3 py-2 rounded-xl border border-emerald-100">
                            <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 font-black text-xs flex items-center justify-center shrink-0 mt-0.5">✓</span>
                            <span className="leading-snug">{g}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: ANNOUNCEMENTS */}
              {modalActiveTab === 'announcements' && (
                <div className="space-y-4">
                  {activeGroupModal.announcements && activeGroupModal.announcements.length > 0 ? (
                    [...activeGroupModal.announcements]
                      .sort((a, b) => (b.isPinned || b.pinned ? 1 : 0) - (a.isPinned || a.pinned ? 1 : 0))
                      .map((ann) => (
                        <div 
                          key={ann.id} 
                          className={`p-5 rounded-2xl border-2 space-y-2 shadow-xs ${
                            ann.isPinned || ann.pinned 
                              ? 'bg-gradient-to-br from-purple-50/95 via-white to-fuchsia-50/80 border-purple-200' 
                              : 'bg-gradient-to-br from-amber-50/90 via-white to-rose-50/75 border-amber-200'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px] font-bold">
                            <span className={`px-2.5 py-0.5 rounded-full ${ann.isPinned || ann.pinned ? 'bg-purple-100 text-purple-900' : 'bg-amber-100 text-amber-900'}`}>
                              {ann.isPinned || ann.pinned ? '📌 Pinned Update' : '📢 Community Update'}
                            </span>
                            <span className="text-slate-500">{ann.date || ''}</span>
                          </div>
                          <h4 className="font-display font-black text-slate-950 text-base">
                            {ann.title}
                          </h4>
                          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium whitespace-pre-line">
                            {ann.content}
                          </p>
                        </div>
                      ))
                  ) : (
                    <div className="text-center py-10 px-6 rounded-2xl bg-gradient-to-br from-amber-50/80 via-white to-purple-50/70 border-2 border-dashed border-purple-200 text-slate-600 text-xs sm:text-sm font-medium">
                      No active announcements posted at this time. Check back soon!
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: COMMUNITY BLOG */}
              {modalActiveTab === 'blog' && (
                <div className="space-y-5">
                  {activeGroupModal.blogPosts && activeGroupModal.blogPosts.length > 0 ? (
                    activeGroupModal.blogPosts.map((post) => (
                      <article key={post.id} className="p-5 bg-gradient-to-br from-teal-50/70 via-white to-indigo-50/60 rounded-2xl border-2 border-teal-200/80 shadow-xs space-y-3">
                        {(post.coverImage || post.image) && (
                          <div className="w-full h-44 rounded-xl overflow-hidden mb-3 bg-slate-100 border border-purple-100">
                            <img 
                              src={post.coverImage || post.image} 
                              alt={post.title} 
                              className="w-full h-full object-cover"
                              onError={(e) => { e.currentTarget.style.display = 'none'; }}
                            />
                          </div>
                        )}
                        <div className="flex items-center justify-between text-[11px] text-teal-800 font-bold">
                          <span className="px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-900">By {post.author || 'DCVC Community'}</span>
                          <span className="text-slate-600">{post.date || ''} {post.readTime ? `· ${post.readTime}` : ''}</span>
                        </div>
                        <h4 className="font-display font-black text-slate-950 text-base sm:text-lg">
                          {post.title}
                        </h4>
                        {post.excerpt && (
                          <p className="text-xs font-semibold text-purple-900/85 italic">
                            {post.excerpt}
                          </p>
                        )}
                        {post.content?.includes('<') ? (
                          <div 
                            className="prose prose-sm text-xs sm:text-sm text-slate-700 leading-relaxed font-medium space-y-2"
                            dangerouslySetInnerHTML={{ __html: sanitizeHtml(post.content) }}
                          />
                        ) : (
                          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium whitespace-pre-line">
                            {post.content}
                          </p>
                        )}
                      </article>
                    ))
                  ) : (
                    <div className="text-center py-10 px-6 rounded-2xl bg-gradient-to-br from-teal-50/80 via-white to-indigo-50/70 border-2 border-dashed border-teal-200 text-slate-600 text-xs sm:text-sm font-medium">
                      No community reflections published yet. Members can submit stories to info@diversitycollective.org!
                    </div>
                  )}
                </div>
              )}

            </div>

            {/* Modal Footer CTAs */}
            <div className="p-4 bg-gradient-to-r from-purple-50 via-white to-emerald-50/60 border-t border-purple-200/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-100/90 border border-emerald-300 text-emerald-950 text-xs font-extrabold shadow-2xs">
                Open Drop-in Circle · No registration or RSVP required
              </span>

              <div className="flex items-center gap-2 flex-wrap">
                {activeGroupModal.programLink && (
                  <Link
                    to={activeGroupModal.programLink}
                    onClick={() => setActiveGroupModal(null)}
                    className="py-2 px-4 rounded-xl bg-gradient-to-r from-[#5A1E65] to-purple-700 hover:from-purple-900 hover:to-fuchsia-800 !text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition-all"
                  >
                    <span>View Full Program</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                )}
                {activeGroupModal.contact && activeGroupModal.contact.trim() && activeGroupModal.contact.trim().toLowerCase() !== 'info@diversitycollective.org' && (
                  <a
                    href={`mailto:${activeGroupModal.contact}?subject=Inquiry%20Regarding%20${encodeURIComponent(activeGroupModal.name)}`}
                    className="btn-secondary py-2 px-4 text-xs font-bold inline-flex items-center gap-1.5 bg-white"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#5A1E65]" />
                    <span>Email Facilitator</span>
                  </a>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 3: REQUEST DCVC TO BUILD A NEW COMMUNITY GROUP
          ==================================================================== */}
      {showProposeModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-[99995] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-purple-100 space-y-5 animate-in zoom-in-95 duration-200">
            
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                  Community Proposal
                </span>
                <h3 className="font-display font-black text-2xl text-slate-950 tracking-tight mt-1">
                  Propose a New Community Group
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowProposeModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {proposeSubmitted ? (
              <div className="p-6 bg-purple-50 rounded-2xl border border-purple-200 text-center space-y-3">
                <div className="w-12 h-12 bg-[#5A1E65] text-white rounded-full flex items-center justify-center mx-auto font-bold text-xl shadow-md">
                  ✓
                </div>
                <h4 className="font-display font-black text-slate-950 text-lg">
                  Proposal Received!
                </h4>
                <p className="text-xs text-slate-700 leading-relaxed">
                  Thank you for stepping up to create affirming connection in Ventura County! Our Community Programs Director will review your proposal and contact you within 2 business days to discuss space and scheduling.
                </p>
                <button
                  type="button"
                  onClick={() => setShowProposeModal(false)}
                  className="px-5 py-2.5 rounded-xl bg-[#5A1E65] text-white text-xs font-bold shadow-md hover:bg-[#43144A]"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleProposeSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Proposed Group / Circle Name *</label>
                  <input
                    type="text"
                    required
                    value={proposeForm.groupTitle}
                    onChange={(e) => setProposeForm({ ...proposeForm, groupTitle: e.target.value })}
                    placeholder="e.g. LGBTQ+ Neurodiversity Circle, Queer Arts & Crafts"
                    className="w-full px-3 py-2 text-xs border rounded-xl focus:ring-2 focus:ring-purple-400 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Purpose / Good Cause / Social Goal *</label>
                  <textarea
                    rows={2}
                    required
                    value={proposeForm.causeOrGoal}
                    onChange={(e) => setProposeForm({ ...proposeForm, causeOrGoal: e.target.value })}
                    placeholder="What need does this group meet? How will it affirm local members?"
                    className="w-full px-3 py-2 text-xs border rounded-xl focus:ring-2 focus:ring-purple-400 outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Target Audience</label>
                    <input
                      type="text"
                      value={proposeForm.targetAudience}
                      onChange={(e) => setProposeForm({ ...proposeForm, targetAudience: e.target.value })}
                      placeholder="e.g. All Adults 18+, Youth 13-18, Parents"
                      className="w-full px-3 py-2 text-xs border rounded-xl focus:ring-2 focus:ring-purple-400 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Meeting Frequency</label>
                    <select
                      value={proposeForm.cadence}
                      onChange={(e) => setProposeForm({ ...proposeForm, cadence: e.target.value })}
                      className="w-full px-3 py-2 text-xs border rounded-xl font-bold bg-slate-50 focus:outline-none"
                    >
                      <option value="Weekly">Weekly</option>
                      <option value="Bi-Weekly">Bi-Weekly (Twice a Month)</option>
                      <option value="Monthly">Monthly</option>
                      <option value="One-Time Workshop">One-Time Workshop</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Your Name *</label>
                    <input
                      type="text"
                      required
                      value={proposeForm.organizerName}
                      onChange={(e) => setProposeForm({ ...proposeForm, organizerName: e.target.value })}
                      placeholder="Your Name"
                      className="w-full px-3 py-2 text-xs border rounded-xl focus:ring-2 focus:ring-purple-400 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Email *</label>
                    <input
                      type="email"
                      required
                      value={proposeForm.organizerEmail}
                      onChange={(e) => setProposeForm({ ...proposeForm, organizerEmail: e.target.value })}
                      placeholder="email@domain.com"
                      className="w-full px-3 py-2 text-xs border rounded-xl focus:ring-2 focus:ring-purple-400 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Phone</label>
                    <input
                      type="tel"
                      value={proposeForm.organizerPhone}
                      onChange={(e) => setProposeForm({ ...proposeForm, organizerPhone: e.target.value })}
                      placeholder="(805) 555-0199"
                      className="w-full px-3 py-2 text-xs border rounded-xl focus:ring-2 focus:ring-purple-400 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">What Support Do You Need from DCVC?</label>
                  <input
                    type="text"
                    value={proposeForm.supportNeeded}
                    onChange={(e) => setProposeForm({ ...proposeForm, supportNeeded: e.target.value })}
                    placeholder="e.g. Free room at Portola Road, flyer printing, mentorship"
                    className="w-full px-3 py-2 text-xs border rounded-xl focus:ring-2 focus:ring-purple-400 outline-none"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowProposeModal(false)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="py-2.5 px-6 rounded-xl bg-gradient-to-r from-amber-400 to-amber-300 !text-slate-950 font-black text-xs shadow-md hover:scale-102 transition-all cursor-pointer"
                  >
                    <span className="!text-slate-950 font-black">Submit Group Proposal</span>
                  </button>
                </div>
              </form>
            )}

          </div>
        </div>
      )}

    </div>
  );
}
