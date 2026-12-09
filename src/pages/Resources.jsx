import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { 
  Phone, 
  ArrowUpRight, 
  LifeBuoy, 
  Search, 
  ShieldCheck, 
  Sparkles, 
  PlusCircle,
  Star,
  Check,
  Lock,
  LayoutGrid,
  List as ListIcon,
  ChevronLeft,
  ChevronRight,
  Globe,
  ArrowUpDown
} from 'lucide-react';
import { resourcesDirectory } from '../data/dcvcData';
import { cmsStore, normalizeResourcesDirectory } from '../services/cmsStore';
import { fetchAndApplyLiveSiteState, getApiBase } from '../services/liveSync';
import { useLiveOrgInfo } from '../hooks/useCmsLive';
import { getResourceCardTheme, subscribeToCardThemes } from '../services/cardThemeStore.js';
import CardSpotlight from '../components/CardSpotlight';
import MobileCarousel from '../components/MobileCarousel';

export default function Resources() {
  const liveOrg = useLiveOrgInfo();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'list'
  const [sortBy, setSortBy] = useState('default'); // 'default' | 'name-asc' | 'name-desc' | 'category'
  const [currentPage, setCurrentPage] = useState(1);
  const listPageSize = 15;
  const listTopRef = useRef(null);

  const handleListPageChange = (nextPage) => {
    setCurrentPage(nextPage);
    if (typeof window !== 'undefined') {
      requestAnimationFrame(() => {
        if (listTopRef.current) {
          const rect = listTopRef.current.getBoundingClientRect();
          const targetTop = Math.max(0, rect.top + window.scrollY - 110);
          window.scrollTo({ top: targetTop, behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    }
  };
  const [dirGroups, setDirGroups] = useState(() => {
    const res = cmsStore.getResources?.();
    return Array.isArray(res) && res.length > 0 ? res : normalizeResourcesDirectory(resourcesDirectory);
  });
  const [, setCardThemeVersion] = useState(0);

  useEffect(() => {
    return subscribeToCardThemes(() => {
      setCardThemeVersion((v) => v + 1);
    });
  }, []);

  const [approvedDbResources, setApprovedDbResources] = useState([]);

  useEffect(() => {
    fetchAndApplyLiveSiteState({ force: true }).catch(() => {});
    fetch(`${getApiBase()}/resources/approved`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.success && Array.isArray(data.resources)) {
          const parsed = data.resources
            .map((inq) => {
              const msg = String(inq?.message || '');
              const pick = (label) => {
                const m = msg.match(new RegExp(`^${label}:\\s*(.+)$`, 'im'));
                return m ? m[1].trim() : '';
              };
              const subjMatch = String(inq?.subject || '').match(/Resource Submission:\s*(.+?)\s*\(([^)]+)\)\s*$/i);
              const name = pick('Organization') || (subjMatch ? subjMatch[1].trim() : '') || inq?.name || '';
              const category = pick('Category') || (subjMatch ? subjMatch[2].trim() : '') || '';
              if (!name || !category) return null;
              const city = pick('City') || '';
              const rawAddress = pick('Address');
              const address = rawAddress && rawAddress !== 'N/A'
                ? (city && !rawAddress.toLowerCase().includes(city.toLowerCase()) ? `${rawAddress}, ${city}` : rawAddress)
                : city;
              const rawWebsite = pick('Website');
              const website = rawWebsite && rawWebsite !== 'N/A' ? rawWebsite : '';
              const description = pick('Description') || msg || '';
              return {
                id: `res-inq-${inq.id}`,
                name,
                category,
                phone: inq.phone || '',
                address,
                city,
                website,
                url: website,
                description,
                notes: description,
                spanishAvailable: /^yes$/i.test(pick('Spanish Available')),
                isFreeOrSlidingScale: !/^no$/i.test(pick('Sliding Scale / Free')),
                verified: true
              };
            })
            .filter(Boolean);
          setApprovedDbResources(parsed);
        }
      })
      .catch(() => {});

    return cmsStore.subscribe((data) => {
      const next = cmsStore.getResources?.() || data?.resources;
      if (Array.isArray(next)) {
        setDirGroups(normalizeResourcesDirectory(next, resourcesDirectory, data?.deletedResources || []));
      }
    });
  }, []);

  const mergedDirGroups = useMemo(() => {
    if (!approvedDbResources.length) return dirGroups;
    const deletedSet = new Set(
      (cmsStore.getData?.()?.deletedResources || []).map((x) => String(x).toLowerCase().trim())
    );
    const groups = dirGroups.map((g) => ({
      ...g,
      items: [...(g.items || [])]
    }));
    const existingKeys = new Set();
    for (const g of groups) {
      for (const item of g.items) {
        if (item.id) existingKeys.add(String(item.id).toLowerCase().trim());
        if (item.name) existingKeys.add(String(item.name).toLowerCase().trim());
      }
    }
    for (const item of approvedDbResources) {
      const idKey = String(item.id).toLowerCase().trim();
      const nameKey = String(item.name).toLowerCase().trim();
      if (deletedSet.has(idKey) || deletedSet.has(nameKey)) continue;
      if (existingKeys.has(idKey) || existingKeys.has(nameKey)) continue;
      existingKeys.add(idKey);
      existingKeys.add(nameKey);
      let grp = groups.find((g) => g.category.toLowerCase() === item.category.toLowerCase());
      if (!grp) {
        grp = { category: item.category, items: [] };
        groups.push(grp);
      }
      grp.items.push(item);
    }
    return groups;
  }, [dirGroups, approvedDbResources]);

  const categories = ['All', ...mergedDirGroups.map((g) => g.category)];

  const filteredCategories = useMemo(() => {
    return mergedDirGroups.map(cat => {
      let items = cat.items || [];
      if (selectedCategory !== 'All' && cat.category !== selectedCategory) return null;
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        items = items.filter(item =>
          (item.name || '').toLowerCase().includes(q) ||
          (item.notes || item.description || '').toLowerCase().includes(q) ||
          (cat.category || '').toLowerCase().includes(q)
        );
      }
      if (sortBy === 'name-asc') {
        items = [...items].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      } else if (sortBy === 'name-desc') {
        items = [...items].sort((a, b) => (b.name || '').localeCompare(a.name || ''));
      }
      if (items.length === 0) return null;
      return { ...cat, items };
    }).filter(Boolean);
  }, [mergedDirGroups, selectedCategory, searchQuery, sortBy]);

  const flattenedResources = useMemo(() => {
    const all = filteredCategories.flatMap((cat) =>
      (cat.items || []).map((item) => ({
        ...item,
        category: cat.category,
        descriptionText: item.notes || item.description || '',
        websiteUrl: item.url || item.website || ''
      }))
    );
    if (sortBy === 'name-asc') {
      return [...all].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }
    if (sortBy === 'name-desc') {
      return [...all].sort((a, b) => (b.name || '').localeCompare(a.name || ''));
    }
    if (sortBy === 'category') {
      return [...all].sort((a, b) => (a.category || '').localeCompare(b.category || '') || (a.name || '').localeCompare(b.name || ''));
    }
    return all;
  }, [filteredCategories, sortBy]);

  const totalListPages = Math.max(1, Math.ceil(flattenedResources.length / listPageSize));
  const safeCurrentPage = Math.min(currentPage, totalListPages);
  const paginatedListResources = useMemo(() => {
    const start = (safeCurrentPage - 1) * listPageSize;
    return flattenedResources.slice(start, start + listPageSize);
  }, [flattenedResources, safeCurrentPage, listPageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, searchQuery, sortBy, viewMode]);

  return (
    <div className="pt-8 md:pt-14 pb-20 bg-transparent text-slate-800">

      {/* Editorial Header */}
      <section className="container-clean pb-14 border-b border-slate-100 relative overflow-hidden">
        <div className="absolute -top-24 right-10 w-96 h-96 rounded-full bg-purple-200/25 blur-3xl pointer-events-none" aria-hidden="true" />
        <div className="max-w-3xl relative z-10 flex flex-col gap-4">
          <span className="glass-pill text-xs font-bold text-[#5A1E65] bg-purple-50 border-purple-200/90 shadow-xs w-fit">
            {cmsStore.getSettings()?.pageCopy?.resources?.eyebrow || 'VERIFIED DIRECTORY & COMMUNITY CARE'}
          </span>
          <h1 className="font-display text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-slate-950 leading-[1.05]">
            {cmsStore.getSettings()?.pageCopy?.resources?.headline || (
              <>
                Care &amp; Crisis <br />
                <span className="font-serif italic font-normal text-[#5A1E65]">Resource Directory.</span>
              </>
            )}
          </h1>
          <p className="font-serif italic text-xl md:text-2xl text-slate-700 leading-relaxed pt-2">
            {cmsStore.getSettings()?.pageCopy?.resources?.description || 'A vetted network of affirming mental health clinicians, healthcare navigators, legal clinics, and basic needs programs serving Ventura County.'}
          </p>
        </div>
      </section>

      {/* Immediate Crisis Support Ribbon */}
      <section className="bg-rose-50/80 border-b border-rose-200 py-6">
        <div className="container-clean flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-rose-600 text-white shadow-sm mt-0.5">
              <LifeBuoy className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-rose-800 block">
                In Immediate Crisis or Distress?
              </span>
              <p className="text-xs sm:text-sm text-slate-700 font-medium pt-0.5">
                Call or text <a href="tel:988" className="font-black text-rose-700 underline hover:text-rose-900">988</a> for the 24/7 Suicide &amp; Crisis Lifeline, or call The Trevor Project at <a href="tel:18664887386" className="font-black text-rose-700 underline hover:text-rose-900">1-866-488-7386</a>.
              </p>
            </div>
          </div>
          <a
            href="tel:988"
            className="px-6 py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-black text-xs tracking-wider uppercase transition-colors shadow-sm flex-shrink-0 flex items-center gap-1.5"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Dial 988 Now</span>
          </a>
        </div>
      </section>

      {/* Directory Controls: Search, View Toggle, Sort & Categories */}
      <section className="container-clean py-12">
        <div className="flex flex-col gap-5 mb-10">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <div className="relative flex-grow max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search resources by provider or keyword..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-3 text-sm bg-slate-50 rounded-2xl border border-slate-200 focus:border-[#5A1E65] focus:bg-white focus:ring-2 focus:ring-purple-100 outline-none transition-all font-medium"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Sort Selector */}
              <div className="inline-flex items-center gap-2 bg-white px-3 py-2 rounded-2xl border border-slate-200 shadow-2xs">
                <ArrowUpDown className="w-3.5 h-3.5 text-[#5A1E65]" />
                <select
                  aria-label="Sort resources"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="text-xs font-bold text-slate-800 bg-transparent outline-none cursor-pointer"
                >
                  <option value="default">Sort: Default</option>
                  <option value="name-asc">Name (A–Z)</option>
                  <option value="name-desc">Name (Z–A)</option>
                  <option value="category">Category</option>
                </select>
              </div>

              {/* View Toggle: Card View vs List View */}
              <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-2xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    viewMode === 'cards'
                      ? 'bg-[#5A1E65] text-white shadow-xs font-black'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Card View</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    viewMode === 'list'
                      ? 'bg-[#5A1E65] text-white shadow-xs font-black'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  <ListIcon className="w-3.5 h-3.5" />
                  <span>List View</span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 text-xs font-bold rounded-full transition-all cursor-pointer border-2 ${
                  selectedCategory === cat
                    ? 'bg-slate-950 text-white border-purple-500 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-purple-300 hover:bg-purple-50/40'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filteredCategories.length === 0 ? (
          <div className="text-center py-16 bg-slate-50 rounded-3xl border border-slate-200 space-y-3">
            <p className="font-display text-xl font-bold text-slate-900">No resources found matching your filter.</p>
            <p className="text-xs text-slate-500">Try clearing your search query or selecting "All" categories.</p>
            <button onClick={() => { setSelectedCategory('All'); setSearchQuery(''); }} className="btn-primary py-2 px-5 text-xs font-bold mt-2">
              Reset Filters
            </button>
          </div>
        ) : viewMode === 'list' ? (
          <div ref={listTopRef} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 font-semibold px-1">
              <span>
                Showing {((safeCurrentPage - 1) * listPageSize) + 1}–{Math.min(safeCurrentPage * listPageSize, flattenedResources.length)} of {flattenedResources.length} verified resources
              </span>
              <span>Page {safeCurrentPage} of {totalListPages}</span>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm divide-y divide-slate-100 overflow-hidden">
              {paginatedListResources.map((item) => (
                <div
                  key={item.id || `${item.category}-${item.name}`}
                  className="p-4 sm:p-5 hover:bg-purple-50/30 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base sm:text-lg font-black text-slate-950">
                        {item.name}
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-100 text-[#5A1E65]">
                        {item.category}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        <ShieldCheck className="w-3 h-3" />
                        <span>Verified</span>
                      </span>
                    </div>

                    {item.descriptionText && (
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
                        {item.descriptionText}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-500 pt-0.5">
                      {item.phone && (
                        <a
                          href={`tel:${item.phone.replace(/[^0-9+]/g, '')}`}
                          className="inline-flex items-center gap-1.5 text-[#5A1E65] hover:underline"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{item.phone}</span>
                        </a>
                      )}
                      {item.websiteUrl && (
                        <a
                          href={item.websiteUrl}
                          target={item.websiteUrl.startsWith('http') ? '_blank' : '_self'}
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-slate-600 hover:text-[#5A1E65] truncate max-w-xs sm:max-w-md"
                        >
                          <Globe className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{item.websiteUrl}</span>
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {item.phone && (
                      <a
                        href={`tel:${item.phone.replace(/[^0-9+]/g, '')}`}
                        className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:border-[#5A1E65] text-slate-800 text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#5A1E65]" />
                        <span>Call</span>
                      </a>
                    )}
                    {item.websiteUrl && (
                      <a
                        href={item.websiteUrl}
                        target={item.websiteUrl.startsWith('http') ? '_blank' : '_self'}
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-xl bg-[#5A1E65] hover:bg-[#43144A] !text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
                      >
                        <span>Visit Resource</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {totalListPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => handleListPageChange(Math.max(1, safeCurrentPage - 1))}
                  disabled={safeCurrentPage <= 1}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed inline-flex items-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>
                <span className="px-3 py-1.5 text-xs font-bold text-slate-700">
                  Page {safeCurrentPage} of {totalListPages}
                </span>
                <button
                  type="button"
                  onClick={() => handleListPageChange(Math.min(totalListPages, safeCurrentPage + 1))}
                  disabled={safeCurrentPage >= totalListPages}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed inline-flex items-center gap-1"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-16">
            {filteredCategories.map((catGroup) => (
              <div key={catGroup.category} className="space-y-6">

                <div className="flex items-center gap-3 pb-3 border-b border-slate-200">
                  <h2 className="font-display text-2xl font-black text-slate-950">{catGroup.category}</h2>
                  <span className="text-xs font-black text-[#5A1E65] bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
                    {catGroup.items.length} Providers
                  </span>
                </div>

                <MobileCarousel cols={2} autoScrollMs={0} className="perspective-1000 items-stretch" cardClassName="h-full flex flex-col">
                  {catGroup.items.map((item) => {
                    const theme = getResourceCardTheme(catGroup.category, item);
                    const softGradientBg = `linear-gradient(145deg, ${theme.gradientFrom || '#FAF5FF'} 0%, ${theme.gradientVia || theme.gradientFrom || '#FAF5FF'} 50%, ${theme.gradientTo || '#FFFFFF'} 100%)`;
                    const itemDescription = item.notes || item.description || '';
                    const itemWebsiteUrl = item.url || item.website || '';

                    return (
                      <CardSpotlight
                        key={item.id || `${catGroup.category}-${item.name}`}
                        className="rounded-3xl relative overflow-hidden transition-all duration-300 flex flex-col h-full w-full min-h-[500px] border-2"
                        style={{
                          background: softGradientBg,
                          borderColor: theme.borderColor || `${theme.accentColor || '#5A1E65'}40`,
                          boxShadow: `0 10px 30px -10px ${theme.glowColor || 'rgba(0,0,0,0.06)'}, 0 2px 6px rgba(0,0,0,0.03)`
                        }}
                        tilt={true}
                        maxTilt={2}
                        glare={false}
                      >
                        {/* Top decorative category accent line */}
                        <div
                          className="h-[3px] w-full shrink-0"
                          style={{
                            background: `linear-gradient(90deg, transparent 0%, ${theme.accentColor || '#5A1E65'} 50%, transparent 100%)`
                          }}
                        />

                        <div className="p-6 sm:p-7 flex flex-col flex-1 gap-5">
                          {/* Top Badges */}
                          <div className="flex items-center justify-between gap-2 shrink-0">
                            <span
                              className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-2xs"
                              style={{
                                backgroundColor: theme.badgeBg || '#F3E8FF',
                                color: theme.badgeColor || theme.accentColor || '#5A1E65',
                                border: `1.5px solid ${theme.borderColor || theme.accentColor || '#DDD6FE'}`
                              }}
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>{catGroup.category}</span>
                            </span>
                            <span
                              className="text-xs font-bold flex items-center gap-1 px-2.5 py-0.5 rounded-full"
                              style={{
                                backgroundColor: `${theme.accentColor || '#5A1E65'}12`,
                                color: theme.accentColor || '#5A1E65'
                              }}
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>Verified Lifeline</span>
                            </span>
                          </div>

                          {/* Provider Title with fixed reserved height for 100% uniformity */}
                          <div className="min-h-[4.25rem] sm:min-h-[4.75rem] flex flex-col justify-center shrink-0">
                            <span
                              className="text-[11px] font-black uppercase tracking-wider block mb-1"
                              style={{ color: theme.accentColor || '#5A1E65' }}
                            >
                              AFFIRMING COMMUNITY RESOURCE
                            </span>
                            <h3 className="font-display text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-snug line-clamp-2">
                              {item.name}
                            </h3>
                          </div>

                          {/* Description Container with uniform height across all cards */}
                          <div
                            className="rounded-2xl p-4 sm:p-5 bg-white/90 border shadow-xs space-y-2 min-h-[6.5rem] sm:min-h-[7rem] flex flex-col justify-center shrink-0"
                            style={{ borderColor: `${theme.borderColor || '#E2E8F0'}` }}
                          >
                            <div
                              className="text-xs sm:text-sm font-bold flex items-center gap-1.5 shrink-0"
                              style={{ color: theme.accentColor || '#5A1E65' }}
                            >
                              <Star className="w-3.5 h-3.5 fill-current" />
                              <span>Confidential Health &amp; Peer Navigation</span>
                            </div>
                            <p className="text-sm sm:text-base text-slate-800 font-serif italic leading-relaxed line-clamp-3">
                              &ldquo;{itemDescription}&rdquo;
                            </p>
                          </div>

                          {/* Feature Checklist Bullets with uniform spacing and alignment */}
                          <div className="space-y-2 text-xs sm:text-sm text-slate-800 font-semibold min-h-[5.5rem] flex flex-col justify-center shrink-0">
                            <div className="flex items-center gap-2">
                              <Check className="w-4 h-4 shrink-0" style={{ color: theme.accentColor || '#5A1E65' }} />
                              <span>100% Free, confidential &amp; affirming community care</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Check className="w-4 h-4 shrink-0" style={{ color: theme.accentColor || '#5A1E65' }} />
                              <span>No insurance, ID, or referral required</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Check className="w-4 h-4 shrink-0" style={{ color: theme.accentColor || '#5A1E65' }} />
                              <span>Culturally competent trauma-informed support</span>
                            </div>
                          </div>

                          {/* Card Action Row: Prominent Phone & High-Contrast Button, pinned to bottom */}
                          <div
                            className="pt-5 mt-auto border-t flex flex-wrap items-center justify-between gap-3 min-h-[4rem] shrink-0"
                            style={{ borderColor: `${theme.borderColor || '#E2E8F0'}` }}
                          >
                            {/* Prominent High-Contrast Phone Number */}
                            {item.phone ? (
                              <a
                                href={`tel:${item.phone.replace(/[^0-9+]/g, '')}`}
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border-2 shadow-xs transition-all hover:scale-[1.02] cursor-pointer"
                                style={{
                                  borderColor: theme.accentColor || '#5A1E65',
                                  color: '#0F172A'
                                }}
                                title={`Call ${item.phone}`}
                              >
                                <Phone className="w-4 h-4 shrink-0" style={{ color: theme.accentColor || '#5A1E65' }} />
                                <span className="font-bold text-slate-900 text-xs sm:text-sm tracking-wide">
                                  {item.phone}
                                </span>
                              </a>
                            ) : (
                              <div
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/90 border-2 text-slate-700 font-bold text-xs sm:text-sm shadow-2xs"
                                style={{ borderColor: theme.borderColor || '#CBD5E1' }}
                              >
                                <ShieldCheck className="w-4 h-4" style={{ color: theme.accentColor || '#5A1E65' }} />
                                <span>Verified Online Portal</span>
                              </div>
                            )}

                            {/* Solid Primary Action Button with White Text */}
                            {itemWebsiteUrl && (
                              <a
                                href={itemWebsiteUrl}
                                target={itemWebsiteUrl.startsWith('http') ? '_blank' : '_self'}
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-xs sm:text-sm shadow-md hover:shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                                style={{
                                  backgroundColor: theme.btnBg || theme.accentColor || '#5A1E65',
                                  color: '#FFFFFF'
                                }}
                              >
                                <span className="font-bold text-white text-xs sm:text-sm tracking-wide">Access Service Online</span>
                                <ArrowUpRight className="w-4 h-4 stroke-[2.5] text-white" />
                              </a>
                            )}
                          </div>

                          {/* Privacy footnote */}
                          <div className="text-center text-xs text-slate-600 font-medium flex items-center justify-center gap-1.5 pt-1 shrink-0">
                            <Lock className="w-3 h-3 text-slate-500" />
                            <span>Confidential Community Care • Diversity Collective Partner</span>
                          </div>
                        </div>
                      </CardSpotlight>
                    );
                  })}
                </MobileCarousel>

              </div>
            ))}
          </div>
        )}
      </section>

      {/* Suggest a Resource Section */}
      <section className="container-clean pt-10">
        <div className="p-8 md:p-12 aurora-bg text-white rounded-3xl shadow-2xl flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden">
          <div className="space-y-2.5 relative z-10">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-bold text-amber-300 border border-amber-400/30 backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>DIRECTORY COLLABORATION</span>
            </span>
            <h3 className="font-display text-2xl md:text-3xl lg:text-4xl font-black text-white">
              Are you an LGBTQ+ affirming provider in Ventura County?
            </h3>
            <p className="text-xs md:text-sm text-purple-100 max-w-xl leading-relaxed">
              Let us know about your clinical or community services so we can connect our local community members to trusted, safe care.
            </p>
          </div>
          <Link
            to="/resources/submit"
            className="py-3.5 px-7 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 !text-slate-950 font-black text-sm shadow-[0_10px_25px_-5px_rgba(245,158,11,0.5)] hover:scale-103 transition-all flex-shrink-0 cursor-pointer flex items-center gap-2 relative z-10"
          >
            <PlusCircle className="w-4 h-4 !text-slate-950 stroke-current" />
            <span className="!text-slate-950 font-black">Submit a Resource</span>
            <ArrowUpRight className="w-4 h-4 !text-slate-950 stroke-current" />
          </Link>
        </div>
      </section>

    </div>
  );
}
