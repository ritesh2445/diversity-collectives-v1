import React, { useState, useEffect } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { 
  Clock, 
  MapPin, 
  Phone, 
  Mail, 
  ArrowLeft, 
  ArrowRight, 
  ArrowUpRight, 
  CheckCircle2, 
  ShieldCheck, 
  Heart,
  Share2,
  Check
} from 'lucide-react';
import { programsList, orgInfo } from '../data/dcvcData';
import { getCommunityGroupData } from '../data/communityData';
import { cmsStore } from '../services/cmsStore';
import { useLiveOrgInfo } from '../hooks/useCmsLive';
import { usePageMeta } from '../utils/seo';
import { shareCardWithImage } from '../utils/shareWithImage';
import SendVoicemailButton from '../components/SendVoicemailButton';
import CardSpotlight from '../components/CardSpotlight';
import AutoSlideImage from '../components/AutoSlideImage.jsx';

export default function ProgramDetail() {
  const liveOrg = useLiveOrgInfo();
  const { slug } = useParams();
  const [programs, setPrograms] = useState(() => cmsStore.getPrograms());
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const unsub = cmsStore.subscribe(() => {
      setPrograms(cmsStore.getPrograms());
    });
    return unsub;
  }, []);

  const allPrograms = programs.length > 0 ? programs : programsList;
  let program = allPrograms.find(p => p.slug === slug || p.id === slug) || programsList.find(p => p.slug === slug || p.id === slug);

  if (!program) {
    const comm = getCommunityGroupData(slug);
    if (comm) {
      program = {
        slug: comm.slug,
        title: comm.name,
        tagline: comm.category || "Weekly Peer Support & Community Connection",
        chapter: "Community",
        heroImage: comm.image || "/images/community-gathering.jpg",
        accent: "#5A1E65",
        audience: comm.ages || "All Community Members",
        schedule: comm.frequency,
        location: comm.location,
        summary: comm.overview,
        description: comm.overview,
        amenities: comm.guidelines || [
          "Confidential, safe, and affirming peer support space",
          "Open to all community members and allies",
          "Free drop-in participation hosted at the DCVC Community Resource Center"
        ],
        contactEmail: comm.contact || "info@diversitycollective.org",
        contactPhone: "(805) 644-5428",
        ctaText: "Learn More",
        ctaLink: `/programs/${comm.slug}`
      };
    }
  }

  const programImg = program?.heroImage || program?.image || (Array.isArray(program?.images) && program.images[0]);

  usePageMeta({
    title: program ? program.title : 'Program Details',
    description: program ? (program.description || program.summary) : 'Explore Diversity Collective Ventura County community programs and free support services.',
    canonicalPath: program ? `/programs/${program.slug || slug}` : '/programs',
    ogImage: programImg
  });

  if (!program) {
    return <Navigate to="/programs" replace />;
  }

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (typeof navigator !== 'undefined' && navigator.share && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) {
      const shared = await shareCardWithImage({
        title: program.title,
        text: program.description || program.summary || program.tagline || program.title,
        url: shareUrl,
        imageUrl: programImg
      });
      if (shared) return;
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="w-full max-w-full overflow-x-clip pt-8 md:pt-14 pb-20 bg-transparent text-slate-800">
      
      {/* Top Breadcrumb Navigation */}
      <section className="container-clean pb-6 flex flex-wrap items-center justify-between gap-3">
        <Link 
          to="/programs" 
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-[#5A1E65] transition-colors py-1 px-3 rounded-full bg-slate-100 hover:bg-purple-50 w-fit"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to All Programs</span>
        </Link>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#5A1E65] py-1.5 px-3.5 rounded-full border border-slate-200 hover:bg-slate-50 transition-all cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
          <span>{copied ? 'Link Copied!' : 'Share Program'}</span>
        </button>
      </section>

      {/* Program Hero Section */}
      <section className="container-clean pb-16 border-b border-slate-100">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span 
                className="glass-pill text-xs font-black transition-colors"
                style={program.audienceColor ? {
                  color: program.audienceColor,
                  backgroundColor: `${program.audienceColor}15`,
                  borderColor: `${program.audienceColor}35`
                } : {
                  color: '#5A1E65',
                  backgroundColor: 'rgb(250 245 255)',
                  borderColor: 'rgb(233 213 255)'
                }}
              >
                PROGRAM {program.chapter} · {program.audience}
              </span>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                100% Free Service
              </span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-black text-slate-950 tracking-tight leading-[1.08]">
              {program.title}
            </h1>

            <p className="font-serif italic text-xl sm:text-2xl text-[#5A1E65] font-medium">
              "{program.tagline}"
            </p>

            <p className="text-base md:text-lg text-slate-600 leading-relaxed font-medium">
              {program.description || program.summary}
            </p>

            {/* Practical Logistics Quick Card in 3D */}
            <div className="p-6 bg-slate-50 rounded-2xl border-2 border-slate-200 space-y-3 text-xs sm:text-sm">
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#5A1E65] mt-0.5 flex-shrink-0" />
                <div>
                  <span className="font-bold text-slate-900">Meeting Time: </span>
                  <span className="text-slate-600 font-medium">
                    {program.slug === 'community-resource-center' && liveOrg.hours ? liveOrg.hours : program.schedule}
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#5A1E65] mt-0.5 flex-shrink-0" />
                <div>
                  <span className="font-bold text-slate-900">Location: </span>
                  <span className="text-slate-600 font-medium">{program.location}</span>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                {(program.voicemailOnly || liveOrg.voicemailOnly) ? (
                  <div>
                    <span className="font-bold text-slate-900 block mb-1">Voice Contact: </span>
                    <SendVoicemailButton label="Send Voice Message" subject={`Inquiry about ${program.title}`} />
                  </div>
                ) : (
                  <>
                    <Phone className="w-4 h-4 text-[#5A1E65] mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="font-bold text-slate-900">Phone: </span>
                      <a href={`tel:${liveOrg.phoneRaw || orgInfo.phoneRaw}`} className="text-[#5A1E65] hover:underline font-bold">
                        {program.contactPhone || liveOrg.phone || orgInfo.phone}
                      </a>
                    </div>
                  </>
                )}
              </div>
              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#5A1E65] mt-0.5 flex-shrink-0" />
                <div>
                  <span className="font-bold text-slate-900">Contact Email: </span>
                  <a href={`mailto:${program.contactEmail}`} className="text-[#5A1E65] hover:underline font-bold">
                    {program.contactEmail}
                  </a>
                </div>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <a
                href={`mailto:${program.contactEmail}`}
                className="btn-primary py-3.5 px-7 text-sm font-bold inline-flex items-center gap-2 shadow-md hover:shadow-xl"
              >
                <Mail className="w-4 h-4" />
                <span>Contact Program Lead</span>
              </a>
              <a
                href={orgInfo.address.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary py-3.5 px-6 text-sm font-bold inline-flex items-center gap-2 bg-white"
              >
                <MapPin className="w-4 h-4 text-purple-600" />
                <span>Directions to CRC</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 perspective-1000">
            {(() => {
              const isLogoOrBadge = program.imageFit === 'contain' || 
                program.heroImage?.includes('unicorns') || 
                program.heroImage?.includes('logo');
              return (
                <CardSpotlight
                  className="rounded-3xl shadow-2xl overflow-hidden border-2 border-slate-200 group interactive-card-3d relative aspect-[4/3] sm:aspect-[16/10] bg-slate-900 w-full"
                  tilt={true}
                  maxTilt={3}
                  glare={true}
                >
                  <AutoSlideImage
                    images={Array.isArray(program.images) && program.images.length > 0 ? program.images : [program.heroImage || '/images/crc-building.jpg']}
                    alt={program.title}
                    className="w-full h-full"
                    imageFit={program.imageFit || (isLogoOrBadge ? 'contain' : 'cover')}
                    blurBackdrop={true}
                    fallbackSrc="/images/crc-building.jpg"
                    showDots={true}
                    showArrows={true}
                  />
                </CardSpotlight>
              );
            })()}
          </div>

        </div>
      </section>

      {/* Program Amenities & Key Features */}
      {program.amenities && Array.isArray(program.amenities) && program.amenities.length > 0 && (
        <section className="container-clean py-16 border-b border-slate-100">
          <div className="max-w-2xl mb-10">
            <span className="glass-pill text-xs font-bold text-[#5A1E65] bg-purple-50 border-purple-200 mb-2 block">
              PILLARS & OFFERINGS
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-black text-slate-950 tracking-tight">
              What You Can Expect
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 perspective-1000">
            {program.amenities.map((item, idx) => (
              <CardSpotlight 
                key={idx}
                className="p-6 bg-slate-50/80 rounded-2xl border border-slate-200 shadow-sm flex items-start gap-3 interactive-card-3d"
                tilt={true}
                maxTilt={4}
                glare={true}
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span className="text-sm font-semibold text-slate-800 leading-relaxed">
                  {item}
                </span>
              </CardSpotlight>
            ))}
          </div>
        </section>
      )}

      {/* Diversity SHINES Specific Information */}
      {program.slug === 'diversity-shines' && (
        <section className="container-clean py-16 border-b border-slate-100">
          <div className="p-8 md:p-12 bg-purple-50/70 rounded-3xl border-2 border-purple-200 space-y-6 shadow-sm">
            <span className="text-xs font-black uppercase tracking-wider text-rose-800 bg-rose-100 px-3 py-1 rounded-full border border-rose-200">
              STATUS NEUTRAL CLINICAL APPROACH
            </span>
            <h3 className="font-display text-2xl md:text-3xl lg:text-4xl font-black text-slate-950">
              Free Confidential HIV & STI Screenings
            </h3>
            <p className="text-sm md:text-base text-slate-700 leading-relaxed max-w-3xl font-medium">
              We offer free confidential HIV and STI screenings every 1st Monday of the month from 3:00 PM – 7:00 PM performed by state-certified testing counselors. Our STI screenings include syphilis, chlamydia, and gonorrhea. We also provide PrEP & PEP navigation and free 'SHINE With Me' safer sex kits (mail order or pick up at the CRC).
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link 
                to="/appointments"
                className="btn-primary py-3.5 px-6 text-xs sm:text-sm font-bold shadow-md hover:shadow-xl inline-flex items-center gap-2"
              >
                <span>Book HIV/STI Screening Slot</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a 
                href="https://wkf.ms/3PhSCAl"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary py-3.5 px-6 text-xs sm:text-sm font-bold bg-white inline-flex items-center gap-2"
              >
                <span>Order Free Safer Sex Kit by Mail</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </section>
      )}

      {/* Bottom Other Programs Switcher */}
      <section className="container-clean pt-16">
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-200">
          <h3 className="font-display text-2xl font-black text-slate-950">
            Explore Other Programs
          </h3>
          <Link to="/programs" className="text-xs font-bold uppercase tracking-wider text-[#5A1E65] hover:underline">
            View All Programs →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 perspective-1000">
          {allPrograms.filter(p => p.slug !== program.slug).slice(0, 4).map(other => (
            <Link
              key={other.slug}
              to={`/programs/${other.slug}`}
              className="p-6 bg-white rounded-2xl border-2 border-slate-200 hover:border-[#5A1E65] transition-all group block interactive-card-3d shadow-sm"
            >
              <span className="text-[10px] font-black text-slate-400 uppercase block mb-1">
                PROGRAM {other.chapter}
              </span>
              <h4 className="font-display text-lg font-black text-slate-900 group-hover:text-[#5A1E65] transition-colors">
                {other.title}
              </h4>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2 font-medium">
                {other.tagline}
              </p>
            </Link>
          ))}
        </div>
      </section>

    </div>
  );
}
