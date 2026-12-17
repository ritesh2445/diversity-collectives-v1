import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Heart, MapPin, Phone, Mail, ShieldCheck } from 'lucide-react';
import LanguageSelector from './LanguageSelector';
import SendVoicemailButton from './SendVoicemailButton';
import { orgInfo, sponsorsList } from '../data/dcvcData';
import { cmsStore } from '../services/cmsStore';
import { useLiveOrgInfo } from '../hooks/useCmsLive';
import { useVolunteerPathwayState } from '../hooks/useVolunteerPathwayEnabled';

export default function Footer() {
  const { enabled: volunteerEnabled } = useVolunteerPathwayState();
  const liveOrg = useLiveOrgInfo();
  const orgInfoData = liveOrg || orgInfo;
  const [sponsors, setSponsors] = useState(() => cmsStore.getSponsors?.() || sponsorsList);

  useEffect(() => {
    return cmsStore.subscribe(() => {
      const next = cmsStore.getSponsors?.();
      if (Array.isArray(next) && next.length > 0) setSponsors(next);
    });
  }, []);
  return (
    <>
      <div className="h-1 pride-rainbow-bar w-full" aria-hidden="true" />
      <footer id="main-footer" className="bg-slate-950 text-slate-300 pt-12 sm:pt-16 md:pt-20 pb-16 border-t border-slate-800 relative overflow-hidden w-full max-w-full">
        {/* Ambient Specular Auras */}
        <div 
          className="absolute -top-24 left-1/4 w-96 h-96 rounded-full aura-orb-violet blur-3xl pointer-events-none" 
          aria-hidden="true" 
        />
        <div 
          className="absolute -bottom-24 right-1/4 w-96 h-96 rounded-full aura-orb-rose blur-3xl pointer-events-none" 
          aria-hidden="true" 
        />

        <div className="container-clean relative z-10">
        
        {/* Regional Cities Serving Ribbon in Footer */}
        <div className="pb-8 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-slate-400 uppercase tracking-widest text-[11px] font-bold">
            Serving Ventura County Communities:
          </span>
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-slate-300 font-medium">
            <Link to="/directory?city=Ventura" className="hover:text-amber-300 transition-colors">Ventura</Link>
            <span className="text-slate-700">·</span>
            <Link to="/directory?city=Oxnard" className="hover:text-amber-300 transition-colors">Oxnard</Link>
            <span className="text-slate-700">·</span>
            <Link to="/directory?city=Camarillo" className="hover:text-amber-300 transition-colors">Camarillo</Link>
            <span className="text-slate-700">·</span>
            <Link to="/directory?city=Thousand%20Oaks" className="hover:text-amber-300 transition-colors">Thousand Oaks</Link>
            <span className="text-slate-700">·</span>
            <Link to="/directory?city=Simi%20Valley" className="hover:text-amber-300 transition-colors">Simi Valley</Link>
            <span className="text-slate-700">·</span>
            <Link to="/directory?city=Ojai" className="hover:text-amber-300 transition-colors">Ojai Valley</Link>
            <span className="text-slate-700">·</span>
            <Link to="/directory?city=Moorpark" className="hover:text-amber-300 transition-colors">Moorpark</Link>
            <span className="text-slate-700">·</span>
            <Link to="/directory?city=Santa%20Paula" className="hover:text-amber-300 transition-colors">Santa Paula</Link>
            <span className="text-slate-700">·</span>
            <Link to="/directory?city=Port%20Hueneme" className="hover:text-amber-300 transition-colors">Port Hueneme</Link>
          </div>
        </div>

        {/* Main Footer Architectural Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 py-16 border-b border-slate-800">
          
          {/* Col 1: Typographic Branding */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-8">
            <div className="flex flex-col gap-4">
              <span className="text-xs font-bold text-purple-400 tracking-wider uppercase">
                ESTABLISHED 2014 · VENTURA COUNTY
              </span>
              <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white leading-tight">
                Diversity Collective <br className="hidden sm:block" />
                <span className="font-serif italic font-normal bg-gradient-to-r from-purple-400 via-rose-400 to-amber-300 bg-clip-text text-transparent">Ventura County</span>
              </h2>
              <p className="text-sm md:text-base text-slate-200 max-w-lg leading-relaxed pt-1">
                {orgInfoData.mission || orgInfo.mission} A safe, vibrant, and affirming cultural center for every intersecting LGBTQ+ identity across our coastal and inland communities.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/donate"
                className="btn-primary py-2.5 px-6 text-xs font-bold tracking-wider inline-flex items-center gap-2 shadow-lg shadow-purple-900/40"
              >
                <Heart className="w-3.5 h-3.5 fill-current text-rose-300" />
                <span>Support Our Mission</span>
              </Link>
              {volunteerEnabled && (
                <Link
                  to="/volunteer"
                  className="px-6 py-2.5 rounded-full border border-slate-700 hover:bg-slate-900 text-white text-xs font-bold tracking-wider transition-colors"
                >
                  Volunteer Pathways
                </Link>
              )}
            </div>
          </div>

          {/* Col 2: Physical CRC Anchor & Contact */}
          <div className="lg:col-span-3 flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <span className="text-xs font-bold tracking-wider uppercase text-white">
                Community Resource Center
              </span>
              <address className="not-italic text-sm text-white flex flex-col gap-2 leading-relaxed">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-amber-400 flex-shrink-0 mt-1" />
                  <div>
                    <p className="text-white">
                      {orgInfoData.address?.full || (typeof orgInfoData.address === 'string' ? orgInfoData.address : orgInfo.address?.full || '2471 Portola Road, Suite 100, Ventura, CA 93003')}
                    </p>
                  </div>
                </div>
                <div className="pt-2">
                  <a 
                    href={orgInfoData.address?.googleMapsUrl || orgInfo.address?.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-amber-300 transition-colors"
                  >
                    <span>Open in Google Maps</span>
                    <ArrowUpRight className="w-3 h-3 text-amber-400" />
                  </a>
                </div>
              </address>
            </div>

            <div className="pt-4 border-t border-slate-800 flex flex-col gap-2.5 text-sm">
              {orgInfoData.voicemailOnly ? (
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <SendVoicemailButton className="text-xs py-1 px-3" />
                </div>
              ) : (
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <a href={`tel:${orgInfoData.phoneRaw || (orgInfoData.phone ? `+1${orgInfoData.phone.replace(/[^0-9]/g, '')}` : orgInfo.phoneRaw)}`} className="text-white hover:text-amber-300 transition-colors">
                    {orgInfoData.phone || orgInfo.phone}
                  </a>
                </div>
              )}
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <a href={`mailto:${orgInfoData.email || orgInfo.email}`} className="text-white hover:text-amber-300 transition-colors">
                  {orgInfoData.email || orgInfo.email}
                </a>
              </div>
            </div>

            <div className="pt-2">
              <span className="text-xs text-slate-300 block mb-1">Center Drop-in Hours:</span>
              <p className="text-xs text-white font-semibold">{orgInfoData.hours || orgInfo.hours}</p>
            </div>
          </div>

          {/* Col 3: Navigation Architecture & Socials */}
          <div className="lg:col-span-3 flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <span className="text-xs font-bold tracking-wider uppercase text-white">
                Index & Programs
              </span>
              <ul className="flex flex-col gap-2 text-sm">
                <li><Link to="/about" className="text-white/90 hover:text-amber-300 transition-colors">About Diversity Collective</Link></li>
                <li><Link to="/board-and-staff" className="text-white/90 hover:text-amber-300 transition-colors">Board & Staff</Link></li>
                <li><Link to="/sponsors" className="text-white/90 hover:text-amber-300 transition-colors">Sponsors & Partners</Link></li>
                <li><Link to="/sponsorships" className="text-white/90 hover:text-amber-300 transition-colors">Sponsorship Opportunities</Link></li>
                <li><Link to="/programs" className="text-white/90 hover:text-amber-300 transition-colors">Programs & Health Care</Link></li>
                <li><Link to="/directory" className="text-white/90 hover:text-amber-300 transition-colors">LGBTQ+ Business Directory</Link></li>
                <li><Link to="/training" className="text-white/90 hover:text-amber-300 transition-colors">P.R.I.D.E. Training</Link></li>
                <li><Link to="/community" className="text-white/90 hover:text-amber-300 transition-colors">Community Peer Groups</Link></li>
                <li><Link to="/community-exchange" className="text-white/90 hover:text-amber-300 transition-colors">Community Exchange Board</Link></li>
                <li><Link to="/events" className="text-white/90 hover:text-amber-300 transition-colors">Cultural Calendar & Events</Link></li>
                <li><Link to="/resources" className="text-white/90 hover:text-amber-300 transition-colors">Support & Crisis Resources</Link></li>
                <li><Link to="/news" className="text-white/90 hover:text-amber-300 transition-colors">News & Articles</Link></li>
                <li><Link to="/gallery" className="text-white/90 hover:text-amber-300 transition-colors">Community Gallery</Link></li>
                <li><Link to="/media" className="text-white/90 hover:text-amber-300 transition-colors">Podcasts & Media</Link></li>
                {volunteerEnabled && (
                  <li><Link to="/volunteer" className="text-white/90 hover:text-amber-300 transition-colors">Volunteer Pathways</Link></li>
                )}
                <li><Link to="/donate" className="text-white/90 hover:text-amber-300 transition-colors">Donate & GEM Membership</Link></li>
                <li><Link to="/contact" className="text-white/90 hover:text-amber-300 transition-colors">Contact & Center</Link></li>
              </ul>
            </div>

            <div className="pt-4 border-t border-slate-800">
              <span className="text-xs text-slate-300 block mb-2">Connect with DCVC:</span>
              <div className="flex items-center gap-3">
                <a 
                  href={orgInfoData.socials?.instagram || orgInfo.socials.instagram} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-xs text-white/90 hover:text-amber-300 transition-colors flex items-center gap-1"
                >
                  Instagram <ArrowUpRight className="w-2.5 h-2.5 text-amber-400" />
                </a>
                <span className="text-slate-500">·</span>
                <a 
                  href={orgInfoData.socials?.facebook || orgInfo.socials.facebook} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-xs text-white/90 hover:text-amber-300 transition-colors flex items-center gap-1"
                >
                  Facebook <ArrowUpRight className="w-2.5 h-2.5 text-amber-400" />
                </a>
                <span className="text-slate-500">·</span>
                <a 
                  href={orgInfoData.socials?.youtube || orgInfo.socials.youtube} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-xs text-white/90 hover:text-amber-300 transition-colors flex items-center gap-1"
                >
                  YouTube <ArrowUpRight className="w-2.5 h-2.5 text-amber-400" />
                </a>
                {(orgInfoData.socials?.linkedin || orgInfo.socials?.linkedin) && (
                  <>
                    <span className="text-slate-500">·</span>
                    <a 
                      href={orgInfoData.socials?.linkedin || orgInfo.socials.linkedin} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="text-xs text-white/90 hover:text-amber-300 transition-colors flex items-center gap-1"
                    >
                      LinkedIn <ArrowUpRight className="w-2.5 h-2.5 text-amber-400" />
                    </a>
                  </>
                )}
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Legal & Nonprofit Disclosures */}
        <div className="pt-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-xs text-slate-300">
          <div className="flex flex-col gap-1">
            <p className="text-slate-200">
              Diversity Collective Ventura County is a California 501(c)(3) nonprofit public benefit corporation.
            </p>
            <p className="text-slate-300">
              Federal EIN: <span className="font-mono text-white font-semibold">{orgInfoData.ein || orgInfo.ein}</span> · CA Corp Number: <span className="font-mono text-white font-semibold">{orgInfoData.caCorpNumber || orgInfo.caCorpNumber}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <button
              type="button"
              onClick={() => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
                window.dispatchEvent(new CustomEvent('replayWelcomeAnimation'));
              }}
              className="hover:text-amber-300 transition-colors cursor-pointer inline-flex items-center gap-1 font-bold text-white"
              title="Replay vibrant color entrance animation"
            >
              <span>🌈 Replay Welcome</span>
            </button>
            <span>·</span>
            <Link 
              to="/accessibility" 
              className="hover:text-amber-300 transition-colors flex items-center gap-1 font-semibold text-white"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              Accessibility (WCAG 2.2 AA)
            </Link>
            <span>·</span>
            <div className="inline-flex items-center">
              <LanguageSelector variant="footer" />
            </div>
            <span>·</span>
            <Link 
              to="/privacy" 
              className="text-slate-300 hover:text-white transition-colors"
            >
              Privacy Policy
            </Link>
            <span>·</span>
            <Link 
              to="/terms" 
              className="text-slate-300 hover:text-white transition-colors"
            >
              Terms & Conditions
            </Link>
            <span>·</span>
            <Link 
              to="/admin" 
              className="text-slate-300 hover:text-white transition-colors"
            >
              Staff Portal
            </Link>
            <span>·</span>
            <span className="text-slate-300">© {new Date().getFullYear()} DCVC. All Rights Reserved.</span>
          </div>
        </div>

      </div>
    </footer>
    </>
  );
}
