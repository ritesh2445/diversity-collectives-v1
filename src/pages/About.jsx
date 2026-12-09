import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  ArrowRight, 
  ArrowUpRight, 
  Award, 
  Sparkles,
  Target,
  Eye,
  Users,
  Mail,
  ShieldCheck,
  Heart
} from 'lucide-react';
import { orgInfo, boardMembers, sponsorsList, staffMembers, getBoardMemberSlug } from '../data/dcvcData';
import { cmsStore, DEFAULT_ABOUT_SECTION } from '../services/cmsStore';
import CardSpotlight from '../components/CardSpotlight';
import MemoryLaneSection from '../components/MemoryLaneSection';
import MobileCarousel from '../components/MobileCarousel';

export default function About() {
  const location = useLocation();
  const [board, setBoard] = useState(() => cmsStore.getBoardMembers?.() || boardMembers);
  const [operationalStaff, setOperationalStaff] = useState(() => cmsStore.getStaffMembers?.() || staffMembers);
  const [showOperationalStaff, setShowOperationalStaff] = useState(() => cmsStore.getSettings?.()?.showOperationalStaff !== false);
  const [sponsors, setSponsors] = useState(() => cmsStore.getSponsors?.() || sponsorsList);
  const [siteSettings, setSiteSettings] = useState(() => cmsStore.getSettings?.() || {});
  const [activeLeadershipTab, setActiveLeadershipTab] = useState('all'); // 'all' | 'board' | 'staff'

  useEffect(() => {
    return cmsStore.subscribe(() => {
      setBoard(cmsStore.getBoardMembers?.() || boardMembers);
      setOperationalStaff(cmsStore.getStaffMembers?.() || staffMembers);
      const nextSettings = cmsStore.getSettings?.() || {};
      setSiteSettings(nextSettings);
      setShowOperationalStaff(nextSettings.showOperationalStaff !== false);
      setSponsors(cmsStore.getSponsors?.() || sponsorsList);
    });
  }, []);

  const savedAbout = siteSettings?.aboutSection || {};
  const missionCard = {
    ...DEFAULT_ABOUT_SECTION.mission,
    ...(savedAbout.mission || {}),
    pills: Array.isArray(savedAbout.mission?.pills) && savedAbout.mission.pills.length > 0
      ? savedAbout.mission.pills
      : DEFAULT_ABOUT_SECTION.mission.pills
  };
  const visionCard = {
    ...DEFAULT_ABOUT_SECTION.vision,
    body: orgInfo.vision || DEFAULT_ABOUT_SECTION.vision.body,
    ...(savedAbout.vision || {}),
    pills: Array.isArray(savedAbout.vision?.pills) && savedAbout.vision.pills.length > 0
      ? savedAbout.vision.pills
      : DEFAULT_ABOUT_SECTION.vision.pills
  };
  const deiCard = {
    ...DEFAULT_ABOUT_SECTION.dei,
    ...(savedAbout.dei || {}),
    pillars: Array.isArray(savedAbout.dei?.pillars) && savedAbout.dei.pillars.length > 0
      ? savedAbout.dei.pillars
      : DEFAULT_ABOUT_SECTION.dei.pillars
  };

  // Handle direct anchor links such as /about#operational-staff
  useEffect(() => {
    if (location.hash === '#operational-staff') {
      setActiveLeadershipTab('staff');
      const el = document.getElementById('operational-staff');
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 100);
      }
    } else if (location.hash === '#board') {
      setActiveLeadershipTab('board');
      const el = document.getElementById('board');
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 100);
      }
    }
  }, [location.hash]);
  return (
    <div className="w-full max-w-full overflow-x-clip pt-8 md:pt-14 pb-20 bg-transparent text-slate-800">
      
      {/* Editorial Flagship Header with 3D Depth */}
      <section className="container-clean pb-12 sm:pb-16 border-b border-slate-100 relative overflow-hidden">
        {/* Specular Ambient Glow */}
        <div 
          className="absolute -top-24 -right-10 w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-purple-200/25 blur-3xl pointer-events-none" 
          aria-hidden="true" 
        />

        <div className="max-w-3xl relative z-10 flex flex-col gap-4">
          <span className="glass-pill text-xs font-bold text-[#5A1E65] bg-purple-50 border-purple-200/90 shadow-xs w-fit">
            {cmsStore.getSettings()?.pageCopy?.about?.eyebrow || 'ESTABLISHED 2014 · 501(C)(3) NONPROFIT'}
          </span>
          <h1 className="font-display text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-slate-950 leading-[1.05]">
            {cmsStore.getSettings()?.pageCopy?.about?.headline || (
              <>
                Advocacy, safety &amp; celebration <br />
                <span className="font-serif italic font-normal text-[#5A1E65]">since 2014.</span>
              </>
            )}
          </h1>
          <p className="font-serif italic text-xl md:text-2xl text-slate-700 leading-relaxed pt-2">
            {cmsStore.getSettings()?.pageCopy?.about?.description || '"We believe that all people deserve a diverse, inclusive, accepting, and welcoming safe space. In lifting each other up even when it\'s hard, we build allies, opportunities, and resources to live our best lives."'}
          </p>
        </div>
      </section>

      {/* Mission, Vision & DEI Section — Overlap-Safe Editable Visual Cards with Authentic DCVC Photography */}
      <section className="py-16 md:py-20 bg-gradient-to-br from-purple-50/80 via-rose-50/40 to-amber-50/50 border-b border-purple-100 relative overflow-hidden">
        <div className="container-clean relative z-10 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
            
            {/* Left Column: Mission & Vision Colorful Photo Cards */}
            <div className="lg:col-span-6 flex flex-col gap-6">
              <CardSpotlight 
                className="rounded-3xl bg-white border-2 border-purple-300/90 shadow-xl interactive-card-3d overflow-hidden flex-1 flex flex-col"
                contentClassName="flex flex-col h-full"
                tilt={true}
                maxTilt={4}
                glare={true}
              >
                <div className="relative min-h-[12.5rem] w-full overflow-hidden shrink-0 flex flex-col justify-between">
                  <img
                    src={missionCard.image || DEFAULT_ABOUT_SECTION.mission.image}
                    alt={missionCard.eyebrow || 'Diversity Collective Ventura County mission'}
                    loading="lazy"
                    onError={(e) => { e.currentTarget.src = DEFAULT_ABOUT_SECTION.mission.image; }}
                    className="absolute inset-0 w-full h-full object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#3b0764]/95 via-[#5A1E65]/65 to-transparent" />
                  <div className="relative z-10 flex flex-col justify-between flex-1 gap-5 p-4 sm:p-5 min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-2 min-w-0">
                      <span className="text-[11px] font-black text-white uppercase tracking-wider bg-[#5A1E65]/90 backdrop-blur-md px-3 py-1 rounded-full border border-white/25 inline-flex items-center gap-1.5 shadow-sm max-w-full break-words">
                        <Target className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span>{missionCard.eyebrow || 'OUR MISSION'}</span>
                      </span>
                      {missionCard.tag && (
                        <span className="text-[10px] font-black uppercase tracking-wider text-amber-200 bg-black/45 backdrop-blur-sm px-2.5 py-1 rounded-full shrink-0 max-w-full break-words">
                          {missionCard.tag}
                        </span>
                      )}
                    </div>
                    <h2 className="font-display text-xl sm:text-2xl font-black text-white leading-snug drop-shadow-sm break-words">
                      {missionCard.headline}
                    </h2>
                  </div>
                </div>
                <div className="p-6 bg-gradient-to-br from-white via-purple-50/40 to-fuchsia-50/40 flex-1 flex flex-col justify-between gap-4">
                  <p className="text-sm text-slate-700 leading-relaxed font-medium break-words">
                    {missionCard.body}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {missionCard.pills.map((pill, pIdx) => {
                      const pillColors = [
                        'bg-purple-100 text-[#5A1E65] border-purple-200',
                        'bg-fuchsia-100 text-fuchsia-900 border-fuchsia-200',
                        'bg-amber-100 text-amber-950 border-amber-200'
                      ];
                      return (
                        <span key={`${pill}-${pIdx}`} className={`px-3 py-1 rounded-full text-[11px] font-extrabold border break-words ${pillColors[pIdx % pillColors.length]}`}>
                          {pill}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </CardSpotlight>

              <CardSpotlight 
                className="rounded-3xl bg-white border-2 border-emerald-300/90 shadow-xl interactive-card-3d overflow-hidden flex-1 flex flex-col"
                contentClassName="flex flex-col h-full"
                tilt={true}
                maxTilt={4}
                glare={true}
              >
                <div className="relative min-h-[12.5rem] w-full overflow-hidden shrink-0 flex flex-col justify-between">
                  <img
                    src={visionCard.image || DEFAULT_ABOUT_SECTION.vision.image}
                    alt={visionCard.eyebrow || 'Ventura County LGBTQ+ vision'}
                    loading="lazy"
                    onError={(e) => { e.currentTarget.src = DEFAULT_ABOUT_SECTION.vision.image; }}
                    className="absolute inset-0 w-full h-full object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/95 via-teal-900/65 to-transparent" />
                  <div className="relative z-10 flex flex-col justify-between flex-1 gap-5 p-4 sm:p-5 min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-2 min-w-0">
                      <span className="text-[11px] font-black text-white uppercase tracking-wider bg-emerald-700/90 backdrop-blur-md px-3 py-1 rounded-full border border-white/25 inline-flex items-center gap-1.5 shadow-sm max-w-full break-words">
                        <Eye className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span>{visionCard.eyebrow || 'OUR VISION'}</span>
                      </span>
                      {visionCard.tag && (
                        <span className="text-[10px] font-black uppercase tracking-wider text-emerald-100 bg-black/45 backdrop-blur-sm px-2.5 py-1 rounded-full shrink-0 max-w-full break-words">
                          {visionCard.tag}
                        </span>
                      )}
                    </div>
                    <h2 className="font-display text-xl sm:text-2xl font-black text-white leading-snug drop-shadow-sm break-words">
                      {visionCard.headline}
                    </h2>
                  </div>
                </div>
                <div className="p-6 bg-gradient-to-br from-white via-emerald-50/40 to-teal-50/40 flex-1 flex flex-col justify-between gap-4">
                  <p className="text-sm text-slate-700 leading-relaxed font-medium break-words">
                    {visionCard.body}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {visionCard.pills.map((pill, pIdx) => {
                      const pillColors = [
                        'bg-emerald-100 text-emerald-900 border-emerald-200',
                        'bg-teal-100 text-teal-900 border-teal-200',
                        'bg-sky-100 text-sky-900 border-sky-200'
                      ];
                      return (
                        <span key={`${pill}-${pIdx}`} className={`px-3 py-1 rounded-full text-[11px] font-extrabold border break-words ${pillColors[pIdx % pillColors.length]}`}>
                          {pill}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </CardSpotlight>
            </div>

            {/* Right Column: Visual DEI Card Breaking Wordy Copy into Concise Editable Sub-Cards */}
            <div className="lg:col-span-6">
              <CardSpotlight 
                className="rounded-3xl bg-white border-2 border-amber-300/90 shadow-xl interactive-card-3d overflow-hidden h-full flex flex-col"
                contentClassName="flex flex-col h-full"
                tilt={true}
                maxTilt={4}
                glare={true}
              >
                <div className="relative min-h-[14rem] sm:min-h-[15rem] w-full overflow-hidden shrink-0 flex flex-col justify-between">
                  <img
                    src={deiCard.image || DEFAULT_ABOUT_SECTION.dei.image}
                    alt={deiCard.eyebrow || 'Diversity Collective leadership and community'}
                    loading="lazy"
                    onError={(e) => { e.currentTarget.src = DEFAULT_ABOUT_SECTION.dei.image; }}
                    className="absolute inset-0 w-full h-full object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-[#5A1E65]/65 to-amber-500/20" />
                  <div className="relative z-10 flex flex-col justify-between flex-1 gap-5 p-4 sm:p-5 min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-2 min-w-0">
                      <span className="text-[11px] font-black text-slate-950 uppercase tracking-wider bg-amber-400 px-3 py-1 rounded-full inline-flex items-center gap-1.5 shadow-sm max-w-full break-words">
                        <Sparkles className="w-3.5 h-3.5 text-slate-950 shrink-0" />
                        <span>{deiCard.eyebrow || 'DIVERSITY, EQUITY & INCLUSION'}</span>
                      </span>
                      {deiCard.tag && (
                        <span className="text-[10px] font-black uppercase tracking-wider text-amber-200 bg-black/50 backdrop-blur-sm px-2.5 py-1 rounded-full shrink-0 max-w-full break-words">
                          {deiCard.tag}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight drop-shadow-sm break-words">
                      {deiCard.headline}
                    </h3>
                  </div>
                </div>

                <div className="p-6 sm:p-7 bg-gradient-to-br from-white via-amber-50/40 to-rose-50/40 flex-1 flex flex-col justify-between gap-5">
                  {/* Concise Visual Pillar Cards (Editable in Admin Panel) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {deiCard.pillars.map((pillar, idx) => {
                      const pillarStyles = [
                        { bg: 'from-purple-50 to-white border-purple-200/90', eyebrow: 'text-[#5A1E65]' },
                        { bg: 'from-rose-50 to-white border-rose-200/90', eyebrow: 'text-rose-700' },
                        { bg: 'from-amber-50 to-white border-amber-200/90', eyebrow: 'text-amber-800' }
                      ][idx % 3];
                      return (
                        <div key={`${pillar.title}-${idx}`} className={`p-4 rounded-2xl bg-gradient-to-br ${pillarStyles.bg} border shadow-2xs space-y-1.5 min-w-0`}>
                          <span className={`text-[10px] font-black uppercase tracking-wider block break-words ${pillarStyles.eyebrow}`}>
                            {pillar.eyebrow}
                          </span>
                          <h4 className="font-display text-sm font-black text-slate-950 break-words">
                            {pillar.title}
                          </h4>
                          <p className="text-xs text-slate-600 leading-relaxed break-words">
                            {pillar.desc}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Preserved Core DEI Quote */}
                  <div className="p-5 rounded-2xl bg-gradient-to-r from-[#5A1E65] via-purple-900 to-indigo-950 text-white border border-purple-400/30 shadow-md">
                    <p className="font-serif italic text-sm sm:text-base text-amber-100 leading-relaxed break-words">
                      &ldquo;{deiCard.quote}&rdquo;
                    </p>
                  </div>
                </div>
              </CardSpotlight>
            </div>

          </div>
        </div>
      </section>

      {/* DCVC Historical Memory Lane (Relocated to About) */}
      <MemoryLaneSection />

      {/* Leadership & Staff Navigation Bar */}
      <section className="pt-16 pb-6 container-clean" id="leadership">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-slate-200">
          <div>
            <span className="glass-pill text-xs font-bold text-[#5A1E65] bg-purple-50 border-purple-200 mb-2 inline-block">
              LEADERSHIP & GOVERNANCE
            </span>
            <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-black text-slate-950 tracking-tight">
              Leadership & Team
            </h2>
            <p className="text-sm md:text-base text-slate-600 mt-1 max-w-2xl">
              Meet our volunteer Board of Directors guiding policy and governance, and our everyday Operational Staff managing direct community services.
            </p>
          </div>

          {/* Interactive Navigation Tabs */}
          {showOperationalStaff && operationalStaff.length > 0 && (
            <div className="inline-flex p-1.5 rounded-2xl bg-slate-100 border border-slate-200/80 shadow-2xs shrink-0 self-start md:self-auto">
              <button
                type="button"
                onClick={() => setActiveLeadershipTab('all')}
                className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  activeLeadershipTab === 'all'
                    ? 'bg-[#5A1E65] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                All Team
              </button>
              <button
                type="button"
                onClick={() => setActiveLeadershipTab('board')}
                className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  activeLeadershipTab === 'board'
                    ? 'bg-[#5A1E65] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                Board of Directors ({board.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveLeadershipTab('staff');
                  const el = document.getElementById('operational-staff');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeLeadershipTab === 'staff'
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Operational Staff ({operationalStaff.length})</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Board of Directors Section */}
      {(activeLeadershipTab === 'all' || activeLeadershipTab === 'board') && (
        <section className="py-12 container-clean" id="board">
          <div className="max-w-2xl mb-10">
            <span className="text-xs font-black uppercase tracking-wider text-purple-800 bg-purple-50 px-3 py-1 rounded-full border border-purple-200 inline-block mb-2">
              GOVERNANCE & FIDUCIARY STEWARDSHIP
            </span>
            <h3 className="font-display text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
              Board of Directors
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Dedicated leaders from banking, public libraries, healthcare consulting, and grassroots advocacy guiding the vision of Diversity Collective.
            </p>
          </div>

          <MobileCarousel cols={3} autoScrollMs={0} className="perspective-1000 items-stretch" cardClassName="h-full flex flex-col">
            {board.map((member) => {
              const slug = getBoardMemberSlug(member);
              return (
                <Link
                  key={slug || member.name}
                  to={`/board/${slug}`}
                  aria-label={`View full profile for ${member.name}, ${member.role}`}
                  className="block flex-1 h-full group focus:outline-none focus:ring-4 focus:ring-purple-300 rounded-2xl"
                >
                  <CardSpotlight 
                    className="glass-card h-full p-6 sm:p-7 rounded-2xl border-2 border-slate-200/80 group-hover:border-[#5A1E65] group-hover:shadow-2xl group-hover:-translate-y-1.5 transition-all duration-300 interactive-card-3d flex flex-col justify-between cursor-pointer"
                    tilt={true}
                    maxTilt={6}
                    glare={true}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        {(member.title || member.role) ? (
                          <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                            {member.title || member.role}
                          </span>
                        ) : <span />}
                        <Award className="w-4 h-4 text-purple-600 group-hover:scale-110 transition-transform" />
                      </div>

                      {/* Circular Board Member Portrait */}
                      <div className="flex justify-center py-2">
                        <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden border-4 border-purple-200/90 group-hover:border-amber-400 shadow-md ring-4 ring-purple-50 bg-purple-50 flex-shrink-0 transition-colors">
                          <img 
                            src={member.photo || member.image || "/images/volunteers.jpg"} 
                            alt={member.name} 
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            onError={(e) => { e.target.src = "/images/volunteers.jpg"; }}
                          />
                        </div>
                      </div>

                      <div className="text-center sm:text-left">
                        <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                          <h4 className="font-display text-xl sm:text-2xl font-black text-slate-950 tracking-tight group-hover:text-[#5A1E65] transition-colors">
                            {member.name}
                          </h4>
                          {member.pronouns && (
                            <span className="text-[11px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                              {member.pronouns}
                            </span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium mt-2 line-clamp-4">
                          {member.bio}
                        </p>
                      </div>
                    </div>
                    <div className="pt-5 mt-5 border-t border-slate-100 text-xs font-bold text-[#5A1E65] flex items-center justify-between">
                      <span>Explore Full Profile</span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-purple-50 group-hover:bg-[#5A1E65] group-hover:text-white transition-colors text-[10px] font-black uppercase tracking-wider">
                        Read Bio <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </div>
                  </CardSpotlight>
                </Link>
              );
            })}
          </MobileCarousel>
        </section>
      )}

      {/* Operational Staff Section (Direct Section on /about) */}
      {showOperationalStaff && operationalStaff.length > 0 && (activeLeadershipTab === 'all' || activeLeadershipTab === 'staff') && (
        <section className="py-12 container-clean border-t border-slate-100" id="operational-staff">
          <div className="max-w-2xl mb-10">
            <span className="text-xs font-black uppercase tracking-wider text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 inline-block mb-2">
              COMMUNITY RESOURCE CENTER STAFF
            </span>
            <h3 className="font-display text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
              Operational Staff Leadership
            </h3>
            <p className="text-sm text-slate-600 mt-1 font-medium">
              The everyday professionals managing drop-in hours, health screenings, and sanctuaries at 2471 Portola Road.
            </p>
          </div>

          <MobileCarousel cols={4} autoScrollMs={0} className="items-stretch" cardClassName="h-full flex flex-col">
            {operationalStaff.map((staff, idx) => (
              <div 
                key={staff.id || staff.slug || idx}
                className="p-6 rounded-3xl bg-white border-2 border-slate-200/80 hover:border-emerald-500 hover:shadow-xl transition-all flex flex-col justify-between gap-4 flex-1 h-full"
              >
                <div className="space-y-3">
                  <div className="h-44 rounded-2xl overflow-hidden bg-purple-50 border border-slate-100">
                    <img 
                      src={staff.photo || staff.image || "/images/volunteers.jpg"} 
                      alt={staff.name} 
                      className="w-full h-full object-cover"
                      onError={(e) => { e.target.src = "/images/volunteers.jpg"; }}
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      {staff.role || staff.title || 'Staff'}
                    </span>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <h4 className="font-display text-lg font-black text-slate-900">{staff.name}</h4>
                      {staff.pronouns && (
                        <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                          {staff.pronouns}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-slate-500 font-medium block mt-0.5">
                      {staff.department || 'Community Resource Center'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed font-medium line-clamp-4">
                    {staff.bio}
                  </p>
                  {staff.isPlaceholder && (
                    <span className="text-[10px] text-amber-700 bg-amber-50 px-2 py-1 rounded-lg border border-amber-200 block italic">
                      {staff.placeholderNote}
                    </span>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#5A1E65]">
                  <a 
                    href={`mailto:${staff.email || 'info@diversitycollective.org'}`} 
                    className="hover:underline flex items-center gap-1.5 text-emerald-800 hover:text-emerald-950 font-bold"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Contact Lead</span>
                  </a>
                  <span className="text-[10px] text-slate-400 font-medium">Ventura CRC</span>
                </div>
              </div>
            ))}
          </MobileCarousel>
        </section>
      )}

      {/* Verified Sponsors & Partners */}
      <section className="py-20 bg-slate-50/60 border-t border-slate-100">
        <div className="container-clean">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="glass-pill text-xs font-bold text-emerald-800 bg-emerald-50 border-emerald-200 mb-3 block">
              COLLABORATIVE PARTNERS
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-black text-slate-950 tracking-tight">
              Thank You to Our Partners & Sponsors
            </h2>
            <p className="text-sm text-slate-600 mt-2 font-medium">
              Our sponsors help fund programs and outreach that promote mental and physical wellness for the LGBTQ+ community across Ventura County.
            </p>
          </div>

          <div className="max-w-5xl mx-auto w-full">
          <MobileCarousel cols={3} autoScrollMs={0} className="items-stretch" cardClassName="h-full flex flex-col">
            {sponsors.map((sponsor) => (
              <a
                key={sponsor.shortName}
                href={sponsor.url}
                target="_blank"
                rel="noopener noreferrer"
                className="sponsor-card flex-1 h-full w-full bg-white p-5 sm:p-6 lg:p-7 rounded-2xl border-2 border-slate-200/80 hover:border-[#5A1E65] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl text-center shadow-md group cursor-pointer flex flex-col justify-between overflow-hidden min-w-0 box-border"
              >
                <div className="h-20 flex items-center justify-center mb-5 shrink-0 w-full overflow-hidden">
                  <img 
                    src={sponsor.logo} 
                    alt={sponsor.name}
                    className="max-h-full max-w-[80%] object-contain group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="w-full min-w-0 flex flex-col items-center">
                  <h3 className="font-display text-sm sm:text-base font-black text-slate-900 group-hover:text-[#5A1E65] transition-colors leading-snug w-full text-center break-words [overflow-wrap:anywhere]">
                    <span>{sponsor.name}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#5A1E65] shrink-0 inline-block ml-1 align-baseline" />
                  </h3>
                  <p className="text-xs text-slate-500 mt-1.5 font-medium break-words [overflow-wrap:anywhere] leading-relaxed text-center w-full">
                    {sponsor.role}
                  </p>
                </div>
              </a>
            ))}
          </MobileCarousel>
          </div>

          <div className="text-center mt-12">
            <Link
              to="/contact"
              className="btn-primary py-3.5 px-8 inline-flex items-center gap-2 shadow-lg hover:shadow-xl"
            >
              <span>Partner With Diversity Collective</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
