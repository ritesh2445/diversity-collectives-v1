import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  Search,
  Sliders,
  Globe,
  ArrowRight,
  X,
  Replace,
  CheckCircle2,
  Clock,
  Sparkles,
  FileText,
  CornerDownLeft
} from 'lucide-react';
import { searchSiteWithSuggestions } from '../../utils/smartSiteSearch';
import { cmsStore } from '../../services/cmsStore';
import { getSiteFeatures, saveSiteFeatures } from '../../services/siteFeaturesStore';
import { canAccessQuickSearchItem } from '../permissions.js';

const RECENT_SEARCHES_KEY = 'dcvc_admin_recent_searches_v1';

/**
 * Curated Admin Control Directory + Cross-Section Global Word Search & Replace
 */
const ADMIN_CONTROLS = [
  { id: 'ctrl-volunteer-pathway', title: 'Volunteer Pathway Page & Buttons (Enable / Disable)', subtitle: 'Site Features -> Page & Pathway Controls', tab: 'features', subTab: 'pathways', keywords: 'volunteer pathway disable enable hide show page button pause toggle' },
  { id: 'ctrl-sponsorships', title: 'Corporate Sponsorships, 2027 Tiers & Documents', subtitle: 'Sponsorships Manager', tab: 'sponsorships', keywords: 'sponsorships corporate sponsor tier price benefit pdf packet document hero collage' },
  { id: 'ctrl-hero-theme', title: 'Hero Design & Style Switcher (Aurora, Portal, etc.)', subtitle: 'Homepage & Hero -> Hero Design', tab: 'hero', keywords: 'hero design theme aurora portal spotlight mosaic festival preview' },
  { id: 'ctrl-hero-copy', title: 'Hero Headline, Subtext & Buttons', subtitle: 'Homepage & Hero -> Content Editor', tab: 'hero', keywords: 'hero headline title subtitle description cta button copy' },
  { id: 'ctrl-hero-email', title: 'Hero Email Icon Target (mailto:)', subtitle: 'Homepage & Hero -> Email Icon Button Target', tab: 'hero', keywords: 'hero email icon mailto contact address edit' },
  { id: 'ctrl-hero-photo', title: 'Hero Feature Photograph & Local Upload', subtitle: 'Homepage & Hero -> Hero Photo', tab: 'hero', keywords: 'hero photo image volunteers picture upload file local crop' },
  { id: 'ctrl-impact', title: 'Impact Stats, Popups & Milestone Numbers', subtitle: 'Homepage & Hero -> Impact Milestones', tab: 'hero', keywords: 'impact stats popups 10+ 5000+ 1200+ milestones numbers' },
  { id: 'ctrl-sections', title: 'Homepage Section Order & Visibility', subtitle: 'Homepage & Hero -> Section Order', tab: 'hero', keywords: 'section order reorder hide show homepage partnerships directory flex space calendar special engagements' },
  { id: 'ctrl-forms', title: 'Universal Form Builder (Edit All Site Forms)', subtitle: 'Site Features -> Form Builder', tab: 'features', subTab: 'forms', keywords: 'forms builder fields contact volunteer training directory hiv screening flex space edit' },
  { id: 'ctrl-flex', title: 'Flex Space Availability, Timings & Slot Bookings', subtitle: 'Site Features -> Flex Space & Timings', tab: 'features', subTab: 'flex', keywords: 'flex space workspace availability timings hours slot booking' },
  { id: 'ctrl-hiv', title: 'HIV Screening Limited-Slot Quotas', subtitle: 'Site Features -> HIV Screening Slots', tab: 'features', subTab: 'hiv', keywords: 'hiv screening testing limited slots capacity quota booking' },
  { id: 'ctrl-broadcast', title: 'Auto Broadcast Popups (Today Events & Custom)', subtitle: 'Site Features -> Auto Broadcast Popups', tab: 'features', subTab: 'broadcast', keywords: 'broadcast popup alert modal today event announcement' },
  { id: 'ctrl-theme-colors', title: 'Global Button Colors & Fonts', subtitle: 'Colors, Fonts & Cards -> Theme Studio', tab: 'appearance', subTab: 'theme', keywords: 'colors palette button purple font heading body radius theme' },
  { id: 'ctrl-card-order', title: 'Program, Event & Board Card Ordering', subtitle: 'Colors, Fonts & Cards -> Arrange Card Order', tab: 'appearance', subTab: 'cards', keywords: 'card order sort drag drop sequence' },
  { id: 'ctrl-cms-programs', title: 'Manage Programs & Homepage Visibility Toggles', subtitle: 'Website Content (CMS) -> Programs', tab: 'cms', subTab: 'programs', keywords: 'programs queer adulting little unicorns rainbow umbrella pflag narcotics anonymous transverse toastmasters mens collective silver collective homepage toggle' },
  { id: 'ctrl-cms-events', title: 'Events, Weekly Schedule & Calendar Manager', subtitle: 'Website Content (CMS) -> Events & Calendar', tab: 'cms', subTab: 'events', keywords: 'event calendar date weekly schedule recurring aids walk pride prom ventura county pride homepage toggle' },
  { id: 'ctrl-cms-signature-events', title: 'Signature Annual Events (Homepage Spotlight)', subtitle: 'Website Content (CMS) -> Signature Annual Events', tab: 'cms', subTab: 'signatureEvents', keywords: 'signature annual events homepage unite ventura county pride prom aids walk' },
  { id: 'ctrl-cms-special-engagements', title: 'Special Engagements & Amplify Arts', subtitle: 'Website Content (CMS) -> Special Engagements', tab: 'cms', subTab: 'specialEngagements', keywords: 'special engagements amplify arts after hours hosted collectives transverse homepage toggle' },
  { id: 'ctrl-cms-trainings', title: 'P.R.I.D.E. Educational Trainings & Workshops', subtitle: 'Website Content (CMS) -> P.R.I.D.E. Trainings', tab: 'cms', subTab: 'trainings', keywords: 'pride training workshop cultural competency educator booking' },
  { id: 'ctrl-cms-sponsors', title: 'Official Sponsors & Community Partnerships', subtitle: 'Website Content (CMS) -> Sponsors & Partners', tab: 'cms', subTab: 'sponsors', keywords: 'sponsors partners civic allies marquee logo strip' },
  { id: 'ctrl-cms-news', title: 'News & Blog Articles', subtitle: 'Website Content (CMS) -> News & Articles', tab: 'cms', subTab: 'news', keywords: 'news blog articles stories' },
  { id: 'ctrl-cms-resources', title: 'Community Resources Directory', subtitle: 'Website Content (CMS) -> Community Resources', tab: 'cms', subTab: 'resources', keywords: 'resources housing crisis health therapy' },
  { id: 'ctrl-cms-staff', title: 'Board of Directors & Staff Roster', subtitle: 'Website Content (CMS) -> Board & Staff', tab: 'cms', subTab: 'staff', keywords: 'board staff executive team bio photo' },
  { id: 'ctrl-cms-settings', title: 'Global Settings, About Mission/DEI & Directory Title', subtitle: 'Website Content (CMS) -> Global Site Settings', tab: 'cms', subTab: 'settings', keywords: 'settings phone hours address banner alert crisis social about mission vision dei directory title lgbtq ally' },
  { id: 'ctrl-cms-nav-labels', title: 'Navigation Bar Button Names (Rename Navbar, More & Donate)', subtitle: 'Website Content (CMS) -> Global Site Settings', tab: 'cms', subTab: 'settings', keywords: 'navigation nav bar navbar header menu button name label rename more donate about programs events resources directory volunteer' },
  { id: 'ctrl-cms-google-voice', title: 'Google Voice Phone Number & Voicemail Audio Email Forwarding', subtitle: 'Website Content (CMS) -> Global Site Settings', tab: 'cms', subTab: 'settings', keywords: 'google voice phone number voicemail audio email attachment forward resend call button' },
  { id: 'ctrl-inbox', title: 'Business Directory, LGBTQ+ Owned Badge & Inquiries', subtitle: 'Directory, Inquiries & Email', tab: 'inbox', keywords: 'directory approve pending business lgbtq owned badge inquiry newsletter broadcast title' },
  { id: 'ctrl-community-exchange', title: 'Community Exchange Moderation (Approve, Edit & Archive Posts)', subtitle: 'Community Exchange Tab', tab: 'exchange', keywords: 'community exchange mutual aid roommate job fair notice approve reject archive moderate post' },
  { id: 'ctrl-gallery', title: 'Photo Gallery Manager', subtitle: 'Photo Gallery Tab', tab: 'gallery', keywords: 'gallery upload image photo album crop' },
  { id: 'ctrl-donations', title: 'Donations Gateway & Automated Email Studio', subtitle: 'Donations & Email Template Tab', tab: 'donations', keywords: 'donation donor thank you email template zeffy receipt placeholder tokens contribution gifts' },
  { id: 'ctrl-status', title: 'Site Status, Launch Timer & Maintenance Mode', subtitle: 'Site Status Manager', tab: 'status', keywords: 'status maintenance outage launch timer offline' },
  { id: 'ctrl-security', title: 'Team Access, RBAC Roles & 2FA Security', subtitle: 'Team Access & Security Tab', tab: 'security', keywords: 'team users access role admin editor celia steve 2fa totp password auth0' }
];

const QUICK_JUMP_IDS = [
  'ctrl-cms-programs',
  'ctrl-cms-events',
  'ctrl-sponsorships',
  'ctrl-volunteer-pathway',
  'ctrl-inbox',
  'ctrl-cms-settings'
];

const SITE_TYPE_TO_ADMIN_TARGET = {
  Program: { tab: 'cms', subTab: 'programs' },
  Event: { tab: 'cms', subTab: 'events' },
  'Board Member': { tab: 'cms', subTab: 'staff' },
  Staff: { tab: 'cms', subTab: 'staff' },
  Resource: { tab: 'cms', subTab: 'resources' },
  News: { tab: 'cms', subTab: 'news' },
  Partner: { tab: 'hero' }
};

function scanObjectForWord(obj, queryLower, pathLabel, tab, subTab, results) {
  if (!obj || results.length >= 14) return;
  if (typeof obj === 'string') {
    if (obj.toLowerCase().includes(queryLower)) {
      results.push({ pathLabel, snippet: obj.slice(0, 120), tab, subTab });
    }
    return;
  }
  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => scanObjectForWord(item, queryLower, `${pathLabel}[${idx}]`, tab, subTab, results));
    return;
  }
  if (typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      if (['image', 'heroImage', 'photoUrl', 'spotlightImage', 'avatar'].includes(k)) continue;
      scanObjectForWord(v, queryLower, `${pathLabel} -> ${k}`, tab, subTab, results);
    }
  }
}

function deepReplaceString(obj, findText, replaceText) {
  if (typeof obj === 'string') {
    if (!obj.includes(findText)) return { value: obj, count: 0 };
    const parts = obj.split(findText);
    return { value: parts.join(replaceText), count: parts.length - 1 };
  }
  if (Array.isArray(obj)) {
    let total = 0;
    const next = obj.map((item) => {
      const r = deepReplaceString(item, findText, replaceText);
      total += r.count;
      return r.value;
    });
    return { value: next, count: total };
  }
  if (obj && typeof obj === 'object') {
    let total = 0;
    const next = {};
    for (const [k, v] of Object.entries(obj)) {
      if (['image', 'heroImage', 'photoUrl', 'spotlightImage', 'avatar', 'id', 'slug'].includes(k)) {
        next[k] = v;
      } else {
        const r = deepReplaceString(v, findText, replaceText);
        total += r.count;
        next[k] = r.value;
      }
    }
    return { value: next, count: total };
  }
  return { value: obj, count: 0 };
}

function HighlightedText({ text, query }) {
  const safeText = String(text || '');
  const q = String(query || '').trim();
  if (!q) return safeText;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = safeText.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, idx) =>
    part.toLowerCase() === q.toLowerCase() ? (
      <mark key={idx} className="bg-amber-200/90 text-slate-950 rounded px-0.5 font-extrabold">
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

function readRecentSearches() {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((s) => typeof s === 'string' && s.trim()).slice(0, 5) : [];
  } catch {
    return [];
  }
}

export default function AdminQuickSearch({ onNavigate, currentUser = null }) {
  const [query, setQuery] = useState('');
  const [replaceWith, setReplaceWith] = useState('');
  const [showReplace, setShowReplace] = useState(false);
  const [replaceNotice, setReplaceNotice] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'controls' | 'text' | 'site'
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const [recentSearches, setRecentSearches] = useState(readRecentSearches);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const trimmed = query.trim();
  const hasTyped = trimmed.length > 0;

  const persistRecentSearch = useCallback((term) => {
    const clean = String(term || '').trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 5);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const clearRecentSearches = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const onOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const onGlobalKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen(true);
        inputRef.current?.focus();
        inputRef.current?.select();
      } else if (e.key === 'Escape') {
        setIsOpen(false);
        inputRef.current?.blur();
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    document.addEventListener('keydown', onGlobalKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      document.removeEventListener('keydown', onGlobalKeyDown);
    };
  }, []);

  const quickJumpControls = useMemo(() => {
    return QUICK_JUMP_IDS
      .map((id) => ADMIN_CONTROLS.find((c) => c.id === id))
      .filter((ctrl) => ctrl && canAccessQuickSearchItem(currentUser, ctrl.tab, ctrl.subTab));
  }, [currentUser]);

  const { adminMatches, siteMatches, crossSectionMatches } = useMemo(() => {
    if (!hasTyped) {
      return { adminMatches: [], siteMatches: [], crossSectionMatches: [] };
    }
    const q = trimmed.toLowerCase();
    const tokens = q.split(/\s+/).filter(Boolean);
    const controls = ADMIN_CONTROLS.filter((ctrl) => {
      if (!canAccessQuickSearchItem(currentUser, ctrl.tab, ctrl.subTab)) return false;
      const hay = `${ctrl.title} ${ctrl.subtitle} ${ctrl.keywords}`.toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    }).slice(0, 8);

    const siteOut = searchSiteWithSuggestions(trimmed, { limit: 6 });

    // Cross-section deep word search across Homepage Layout, CMS, Settings, and Forms (scoped to user access)
    const deepHits = [];
    try {
      const cmsData = cmsStore.getData?.() || {};
      if (canAccessQuickSearchItem(currentUser, 'cms', 'settings')) scanObjectForWord(cmsData.settings, q, 'Global Settings', 'cms', 'settings', deepHits);
      if (canAccessQuickSearchItem(currentUser, 'cms', 'programs')) scanObjectForWord(cmsData.programs, q, 'Programs', 'cms', 'programs', deepHits);
      if (canAccessQuickSearchItem(currentUser, 'cms', 'community')) scanObjectForWord(cmsData.communityGroups, q, 'Community Groups', 'cms', 'community', deepHits);
      if (canAccessQuickSearchItem(currentUser, 'cms', 'events')) scanObjectForWord(cmsData.events, q, 'Events', 'cms', 'events', deepHits);
      if (canAccessQuickSearchItem(currentUser, 'cms', 'news')) scanObjectForWord(cmsData.news, q, 'News', 'cms', 'news', deepHits);
      if (canAccessQuickSearchItem(currentUser, 'cms', 'resources')) scanObjectForWord(cmsData.resources, q, 'Resources', 'cms', 'resources', deepHits);
      if (canAccessQuickSearchItem(currentUser, 'cms', 'sponsors')) scanObjectForWord(cmsData.sponsors, q, 'Sponsors', 'cms', 'sponsors', deepHits);
      if (canAccessQuickSearchItem(currentUser, 'sponsorships', undefined)) scanObjectForWord(cmsData.sponsorshipPageContent, q, 'Sponsorships Page', 'sponsorships', undefined, deepHits);
      if (canAccessQuickSearchItem(currentUser, 'hero', undefined)) {
        const rawLayout = localStorage.getItem('dcvc_admin_custom_layout');
        if (rawLayout) {
          scanObjectForWord(JSON.parse(rawLayout), q, 'Homepage Sections', 'hero', undefined, deepHits);
        }
      }
      if (canAccessQuickSearchItem(currentUser, 'features', undefined)) {
        const feats = getSiteFeatures();
        scanObjectForWord(feats.formSchemas, q, 'Site Forms', 'features', 'forms', deepHits);
        scanObjectForWord(feats.broadcastPopup, q, 'Broadcast Popup', 'features', 'broadcast', deepHits);
        scanObjectForWord(feats.volunteerPathway, q, 'Volunteer Pathway Controls', 'features', 'pathways', deepHits);
      }
    } catch {
      // ignore read errors
    }

    return {
      adminMatches: controls,
      siteMatches: siteOut.results || [],
      crossSectionMatches: deepHits.slice(0, 10)
    };
  }, [hasTyped, trimmed, currentUser]);

  const visibleAdmin = activeFilter === 'all' || activeFilter === 'controls' ? adminMatches : [];
  const visibleText = activeFilter === 'all' || activeFilter === 'text' ? crossSectionMatches : [];
  const visibleSite = activeFilter === 'all' || activeFilter === 'site' ? siteMatches : [];

  const flatSelectableItems = useMemo(() => {
    if (!hasTyped) {
      return quickJumpControls.map((ctrl) => ({ kind: 'admin', payload: ctrl }));
    }
    return [
      ...visibleAdmin.map((ctrl) => ({ kind: 'admin', payload: ctrl })),
      ...visibleText.map((hit) => ({ kind: 'text', payload: hit })),
      ...visibleSite.map((item) => ({ kind: 'site', payload: item }))
    ];
  }, [hasTyped, quickJumpControls, visibleAdmin, visibleText, visibleSite]);

  useEffect(() => {
    setHighlightedIdx(0);
  }, [trimmed, activeFilter, isOpen]);

  const handleGlobalReplace = () => {
    if (!trimmed) return;
    let totalReplacements = 0;

    try {
      const cmsData = cmsStore.getData?.();
      if (cmsData) {
        const res = deepReplaceString(cmsData, trimmed, replaceWith);
        if (res.count > 0 && cmsStore.saveData) {
          cmsStore.saveData(res.value);
          totalReplacements += res.count;
        }
      }
      const rawLayout = localStorage.getItem('dcvc_admin_custom_layout');
      if (rawLayout) {
        const parsed = JSON.parse(rawLayout);
        const res = deepReplaceString(parsed, trimmed, replaceWith);
        if (res.count > 0) {
          localStorage.setItem('dcvc_admin_custom_layout', JSON.stringify(res.value));
          window.dispatchEvent(new CustomEvent('dcvc_layout_updated', { detail: { blocks: res.value } }));
          totalReplacements += res.count;
        }
      }
      const feats = getSiteFeatures();
      const featRes = deepReplaceString(feats, trimmed, replaceWith);
      if (featRes.count > 0) {
        saveSiteFeatures(featRes.value);
        totalReplacements += featRes.count;
      }
    } catch {
      // ignore
    }

    setReplaceNotice(`Replaced ${totalReplacements} occurrence(s) across sections.`);
    setTimeout(() => setReplaceNotice(''), 3500);
  };

  const handleSelectAdmin = (ctrl) => {
    if (hasTyped) persistRecentSearch(trimmed);
    onNavigate?.(ctrl.tab, ctrl.subTab);
    setQuery('');
    setIsOpen(false);
  };

  const handleSelectTextHit = (hit) => {
    if (hasTyped) persistRecentSearch(trimmed);
    onNavigate?.(hit.tab, hit.subTab);
    setIsOpen(false);
  };

  const handleSelectSiteItem = (item) => {
    if (hasTyped) persistRecentSearch(trimmed);
    const mapped = SITE_TYPE_TO_ADMIN_TARGET[item.type];
    if (mapped) {
      onNavigate?.(mapped.tab, mapped.subTab);
    } else if (item.url) {
      window.open(item.url, '_blank', 'noopener,noreferrer');
    }
    setQuery('');
    setIsOpen(false);
  };

  const handleInputKeyDown = (e) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown') {
        setIsOpen(true);
        e.preventDefault();
      }
      return;
    }
    if (flatSelectableItems.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % flatSelectableItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev - 1 + flatSelectableItems.length) % flatSelectableItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = flatSelectableItems[highlightedIdx] || flatSelectableItems[0];
      if (!chosen) return;
      if (chosen.kind === 'admin') handleSelectAdmin(chosen.payload);
      else if (chosen.kind === 'text') handleSelectTextHit(chosen.payload);
      else if (chosen.kind === 'site') handleSelectSiteItem(chosen.payload);
    }
  };

  const totalCount = adminMatches.length + crossSectionMatches.length + siteMatches.length;

  return (
    <div ref={containerRef} className="relative w-full sm:w-80 md:w-96 lg:w-[420px]">
      <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-white border-2 border-purple-200/90 hover:border-purple-300 focus-within:border-[#5A1E65] focus-within:ring-4 focus-within:ring-purple-200/60 shadow-xs transition-all">
        <Search className="w-4 h-4 text-[#5A1E65] shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleInputKeyDown}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          placeholder="Search settings, pages, or any word across site..."
          aria-label="Search Admin fields and all website sections"
          className="w-full bg-transparent text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 outline-none"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setActiveFilter('all');
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer transition-colors shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : (
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg bg-purple-50 border border-purple-200 text-[10px] font-black text-[#5A1E65] shrink-0">
            Ctrl K
          </kbd>
        )}
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 sm:right-auto sm:w-[460px] lg:w-[500px] mt-2 bg-white rounded-2xl border-2 border-purple-200 shadow-2xl shadow-purple-900/15 z-50 max-h-[78vh] overflow-y-auto divide-y divide-slate-100">
          {!hasTyped ? (
            <div className="p-3.5 space-y-4">
              {recentSearches.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <Clock className="w-3 h-3 text-[#5A1E65]" />
                      <span>Recent Searches</span>
                    </span>
                    <button
                      type="button"
                      onClick={clearRecentSearches}
                      className="text-[10px] font-bold text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 px-1">
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => {
                          setQuery(term);
                          setIsOpen(true);
                          inputRef.current?.focus();
                        }}
                        className="px-2.5 py-1 rounded-full bg-purple-50 hover:bg-purple-100 border border-purple-200 text-xs font-bold text-[#5A1E65] cursor-pointer transition-colors"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <div className="px-1 text-[10px] font-black uppercase tracking-wider text-[#5A1E65] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Quick Jump to Admin Controls</span>
                </div>
                {quickJumpControls.map((ctrl, idx) => {
                  const isActive = idx === highlightedIdx;
                  return (
                    <button
                      key={ctrl.id}
                      type="button"
                      onMouseEnter={() => setHighlightedIdx(idx)}
                      onClick={() => handleSelectAdmin(ctrl)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                        isActive ? 'bg-purple-50 ring-1 ring-purple-200' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 truncate">{ctrl.title}</p>
                        <p className="text-[11px] text-slate-500 truncate">{ctrl.subtitle}</p>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-[#5A1E65] shrink-0" />
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500 font-semibold px-1">
                <span>Tip: Search any word on the site to jump straight to its editor</span>
                <span className="inline-flex items-center gap-1">
                  <CornerDownLeft className="w-3 h-3" /> Enter to open
                </span>
              </div>
            </div>
          ) : (
            <>
              {/* Filter Chips + Global Find & Replace Bar */}
              <div className="p-3 bg-gradient-to-r from-purple-50/90 via-white to-amber-50/50 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1">
                    {[
                      { id: 'all', label: `All (${totalCount})` },
                      { id: 'controls', label: `Controls (${adminMatches.length})` },
                      { id: 'text', label: `Exact Text (${crossSectionMatches.length})` },
                      { id: 'site', label: `Site Pages (${siteMatches.length})` }
                    ].map((chip) => (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setActiveFilter(chip.id)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold transition-colors cursor-pointer ${
                          activeFilter === chip.id
                            ? 'bg-[#5A1E65] text-white shadow-2xs'
                            : 'bg-white text-slate-600 border border-slate-200 hover:border-purple-300'
                        }`}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>

                  {(!currentUser || currentUser.role === 'admin') && (
                    <button
                      type="button"
                      onClick={() => setShowReplace((v) => !v)}
                      className="text-[11px] font-extrabold text-[#5A1E65] hover:underline flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Replace className="w-3 h-3" /> {showReplace ? 'Hide Replace' : 'Find & Replace'}
                    </button>
                  )}
                </div>

                {showReplace && (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={replaceWith}
                      onChange={(e) => setReplaceWith(e.target.value)}
                      placeholder={`Replace "${trimmed}" with...`}
                      className="flex-1 px-3 py-1.5 rounded-xl border border-purple-200 bg-white text-xs text-slate-900 outline-none focus:border-[#5A1E65]"
                    />
                    <button
                      type="button"
                      onClick={handleGlobalReplace}
                      className="px-3 py-1.5 rounded-xl bg-[#5A1E65] hover:bg-[#461550] text-white text-[11px] font-extrabold cursor-pointer shrink-0"
                    >
                      Replace All
                    </button>
                  </div>
                )}

                {replaceNotice && (
                  <p className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {replaceNotice}
                  </p>
                )}
              </div>

              {flatSelectableItems.length === 0 ? (
                <div className="p-6 text-center space-y-2">
                  <p className="text-xs font-bold text-slate-700">
                    No matching control, page, or word found for &ldquo;{trimmed}&rdquo;.
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Try searching for &ldquo;volunteer&rdquo;, &ldquo;sponsorship&rdquo;, &ldquo;directory&rdquo;, &ldquo;programs&rdquo;, or &ldquo;events&rdquo;.
                  </p>
                </div>
              ) : (
                <>
                  {visibleAdmin.length > 0 && (
                    <div className="p-2.5 space-y-1">
                      <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-[#5A1E65] flex items-center gap-1.5">
                        <Sliders className="w-3 h-3" />
                        <span>Admin Controls &amp; Editors</span>
                      </div>
                      {visibleAdmin.map((ctrl, idx) => {
                        const flatIdx = idx;
                        const isActive = flatIdx === highlightedIdx;
                        return (
                          <button
                            key={ctrl.id}
                            type="button"
                            onMouseEnter={() => setHighlightedIdx(flatIdx)}
                            onClick={() => handleSelectAdmin(ctrl)}
                            className={`w-full text-left px-3 py-2 rounded-xl transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                              isActive ? 'bg-purple-50 ring-1 ring-purple-200' : 'hover:bg-purple-50/70'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-slate-900 truncate">
                                <HighlightedText text={ctrl.title} query={trimmed} />
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">{ctrl.subtitle}</p>
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-[#5A1E65] shrink-0" />
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {visibleText.length > 0 && (
                    <div className="p-2.5 space-y-1 bg-amber-50/25">
                      <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                        <FileText className="w-3 h-3" />
                        <span>Exact Text Matches Across Sections</span>
                      </div>
                      {visibleText.map((hit, idx) => {
                        const flatIdx = visibleAdmin.length + idx;
                        const isActive = flatIdx === highlightedIdx;
                        return (
                          <button
                            key={`${hit.pathLabel}-${idx}`}
                            type="button"
                            onMouseEnter={() => setHighlightedIdx(flatIdx)}
                            onClick={() => handleSelectTextHit(hit)}
                            className={`w-full text-left px-3 py-2 rounded-xl transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                              isActive ? 'bg-amber-100/70 ring-1 ring-amber-300' : 'hover:bg-amber-50'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-[11px] font-extrabold text-slate-900 truncate">{hit.pathLabel}</p>
                              <p className="text-[11px] text-slate-600 truncate">
                                <HighlightedText text={hit.snippet} query={trimmed} />
                              </p>
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {visibleSite.length > 0 && (
                    <div className="p-2.5 space-y-1 bg-slate-50/60">
                      <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                        <Globe className="w-3 h-3" />
                        <span>Website Content &amp; Pages</span>
                      </div>
                      {visibleSite.map((item, idx) => {
                        const flatIdx = visibleAdmin.length + visibleText.length + idx;
                        const isActive = flatIdx === highlightedIdx;
                        const hasEditor = Boolean(SITE_TYPE_TO_ADMIN_TARGET[item.type]);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onMouseEnter={() => setHighlightedIdx(flatIdx)}
                            onClick={() => handleSelectSiteItem(item)}
                            className={`w-full text-left px-3 py-2 rounded-xl transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                              isActive ? 'bg-white ring-1 ring-purple-200 shadow-2xs' : 'hover:bg-white'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="px-1.5 py-0.5 rounded bg-purple-100 text-[#5A1E65] text-[9px] font-extrabold uppercase shrink-0">
                                  {item.type}
                                </span>
                                <p className="text-xs font-extrabold text-slate-900 truncate">
                                  <HighlightedText text={item.title} query={trimmed} />
                                </p>
                              </div>
                              <p className="text-[10px] text-slate-500 truncate mt-0.5">
                                {hasEditor ? 'Jump to Admin CMS Editor' : `Open ${item.url}`}
                              </p>
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
