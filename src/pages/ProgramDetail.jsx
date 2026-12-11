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
  Check,
  X,
  Package,
  Send,
  Loader2,
  AlertCircle,
  Sparkles
} from 'lucide-react';
import { programsList, orgInfo } from '../data/dcvcData';
import { getCommunityGroupData } from '../data/communityData';
import { cmsStore } from '../services/cmsStore';
import { useLiveOrgInfo } from '../hooks/useCmsLive';
import { usePageMeta } from '../utils/seo';
import { shareCardWithImage } from '../utils/shareWithImage';
import { submitInquiry, submitEventRsvp } from '../services/api';
import DynamicSchemaFields, {
  buildInitialValues,
  toggleCheckboxGroupValue,
  validateSchemaFields,
  formatCustomFieldsSummary
} from '../components/DynamicSchemaFields';
import { getSiteFeatures, DEFAULT_FORM_SCHEMAS } from '../services/siteFeaturesStore';
import SendVoicemailButton from '../components/SendVoicemailButton';
import CardSpotlight from '../components/CardSpotlight';
import AutoSlideImage from '../components/AutoSlideImage.jsx';
import TurnstileWidget from '../components/TurnstileWidget';

const SAFER_SEX_SUPPLY_OPTIONS = [
  'External Condoms',
  'Internal Condoms',
  'Dental Dams',
  'Water-Based Lubricant',
  'Silicone-Based Lubricant',
  'Sexual Health & PrEP/PEP Info Guides'
];

export default function ProgramDetail() {
  const liveOrg = useLiveOrgInfo();
  const { slug } = useParams();
  const [programs, setPrograms] = useState(() => cmsStore.getPrograms());
  const [copied, setCopied] = useState(false);

  // Safer Sex Kit Mail-Order Form State
  const [showKitModal, setShowKitModal] = useState(false);
  const [kitForm, setKitForm] = useState({
    name: '',
    email: '',
    phone: '',
    streetAddress: '',
    city: '',
    state: 'CA',
    zip: '',
    supplies: ['External Condoms', 'Water-Based Lubricant'],
    discreetPackaging: 'Yes — Plain, unmarked envelope/package',
    notes: ''
  });
  const [kitTurnstileToken, setKitTurnstileToken] = useState('');
  const [kitStatus, setKitStatus] = useState('idle'); // 'idle' | 'loading' | 'success' | 'error'
  const [kitMessage, setKitMessage] = useState('');

  // Connected Weekly Schedule Form (if Admin enabled a form on this weekly program)
  const weeklyMatch = (() => {
    const weekly = cmsStore.getWeeklySchedule?.() || [];
    const targetSlug = String(slug || '').toLowerCase();
    return weekly.find((w) => {
      if (!w || !w.formEnabled) return false;
      const wLink = String(w.link || '').toLowerCase();
      const wName = String(w.name || '').toLowerCase();
      return (
        wLink === `/programs/${targetSlug}` ||
        wLink.endsWith(`/${targetSlug}`) ||
        (wName && targetSlug && wName.replace(/[^a-z0-9]+/g, '-').includes(targetSlug))
      );
    }) || null;
  })();
  const weeklyFormSchema = weeklyMatch?.formId
    ? ((getSiteFeatures()?.formSchemas || DEFAULT_FORM_SCHEMAS)[weeklyMatch.formId] || null)
    : null;
  const [weeklyFormValues, setWeeklyFormValues] = useState(() =>
    weeklyFormSchema
      ? buildInitialValues(weeklyFormSchema.fields || [], {})
      : { attendeeName: '', attendeeEmail: '', attendeePhone: '', accommodations: '' }
  );
  const [weeklyFormStatus, setWeeklyFormStatus] = useState('idle');
  const [weeklyFormMsg, setWeeklyFormMsg] = useState('');

  const handleWeeklyFormSubmit = async (e) => {
    e.preventDefault();
    if (!weeklyMatch) return;
    if (weeklyFormSchema) {
      const err = validateSchemaFields(weeklyFormSchema.fields || [], weeklyFormValues);
      if (err) {
        setWeeklyFormStatus('error');
        setWeeklyFormMsg(err);
        return;
      }
    }
    setWeeklyFormStatus('loading');
    setWeeklyFormMsg('');
    const summary = weeklyFormSchema
      ? formatCustomFieldsSummary(weeklyFormSchema.fields || [], weeklyFormValues)
      : (weeklyFormValues.accommodations || '');
    const res = await submitEventRsvp({
      eventId: weeklyMatch.id || slug,
      eventTitle: weeklyMatch.name || program?.title || 'Weekly Program',
      eventDate: weeklyMatch.recurrenceLabel || program?.schedule || 'Weekly Schedule',
      eventTime: weeklyMatch.time || '',
      location: weeklyMatch.location || program?.location || 'DCVC Community Resource Center',
      organizerEmail: program?.contactEmail || orgInfo.email,
      attendeeName: weeklyFormValues.attendeeName || weeklyFormValues.name || weeklyFormValues.fullName || weeklyFormValues.preferredName || 'Program Participant',
      attendeeEmail: weeklyFormValues.attendeeEmail || weeklyFormValues.email || '',
      attendeePhone: weeklyFormValues.attendeePhone || weeklyFormValues.phone || '',
      attendeeCount: 1,
      accommodations: summary
    });
    if (res.success) {
      setWeeklyFormStatus('success');
      setWeeklyFormMsg(res.message || 'Your registration has been received! We look forward to welcoming you.');
    } else {
      setWeeklyFormStatus('error');
      setWeeklyFormMsg(res.message || 'Unable to submit registration.');
    }
  };

  const toggleKitSupply = (item) => {
    setKitForm((prev) => {
      const exists = prev.supplies.includes(item);
      return {
        ...prev,
        supplies: exists ? prev.supplies.filter((s) => s !== item) : [...prev.supplies, item]
      };
    });
  };

  const handleKitSubmit = async (e) => {
    e.preventDefault();
    if (!kitForm.name.trim() || !kitForm.email.trim() || !kitForm.streetAddress.trim() || !kitForm.city.trim() || !kitForm.zip.trim()) {
      setKitStatus('error');
      setKitMessage('Please complete your name, email address, and full mailing address.');
      return;
    }

    setKitStatus('loading');
    setKitMessage('');

    const formattedMessage = [
      `Safer Sex Kit Mail Order Request ('SHINE With Me')`,
      `Recipient Name: ${kitForm.name.trim()}`,
      `Email: ${kitForm.email.trim()}`,
      `Phone: ${kitForm.phone.trim() || 'Not provided'}`,
      `Mailing Address: ${kitForm.streetAddress.trim()}, ${kitForm.city.trim()}, ${kitForm.state.trim() || 'CA'} ${kitForm.zip.trim()}`,
      `Requested Supplies: ${kitForm.supplies.length > 0 ? kitForm.supplies.join(', ') : 'Standard Kit'}`,
      `Packaging Preference: ${kitForm.discreetPackaging}`,
      kitForm.notes.trim() ? `Additional Notes: ${kitForm.notes.trim()}` : ''
    ].filter(Boolean).join('\n');

    const res = await submitInquiry({
      type: 'safer_sex_kit',
      name: kitForm.name.trim(),
      email: kitForm.email.trim(),
      phone: kitForm.phone.trim(),
      subject: `Safer Sex Kit Mail Order — ${kitForm.name.trim()}`,
      message: formattedMessage,
      turnstileToken: kitTurnstileToken
    });

    if (res.success) {
      setKitStatus('success');
      setKitMessage(res.message || 'Your safer sex kit order has been submitted to Diversity SHINES!');
      setKitForm({
        name: '',
        email: '',
        phone: '',
        streetAddress: '',
        city: '',
        state: 'CA',
        zip: '',
        supplies: ['External Condoms', 'Water-Based Lubricant'],
        discreetPackaging: 'Yes — Plain, unmarked envelope/package',
        notes: ''
      });
    } else {
      setKitStatus('error');
      setKitMessage(res.message || 'Unable to submit your kit request. Please try again or email shines@diversitycollective.org.');
    }
  };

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
        contactEmail: (comm.contact && comm.contact.toLowerCase() !== 'info@diversitycollective.org') ? comm.contact : "",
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
              {program.contactEmail && (
                <div className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 text-[#5A1E65] mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="font-bold text-slate-900">Contact Email: </span>
                    <a href={`mailto:${program.contactEmail}`} className="text-[#5A1E65] hover:underline font-bold">
                      {program.contactEmail}
                    </a>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              {(() => {
                const rawLeadLink = (program.contactButtonUrl || '').trim();
                const leadHref = rawLeadLink || (program.contactEmail ? `mailto:${program.contactEmail}` : '');
                const leadLabel = (program.contactButtonLabel || '').trim() || 'Contact Program Lead';
                if (!leadHref) return null;
                const isInternal = leadHref.startsWith('/');
                const isExternal = /^https?:\/\//i.test(leadHref);
                if (isInternal) {
                  return (
                    <Link
                      to={leadHref}
                      className="btn-primary py-3.5 px-7 text-sm font-bold inline-flex items-center gap-2 shadow-md hover:shadow-xl"
                    >
                      <Mail className="w-4 h-4 shrink-0" />
                      <span>{leadLabel}</span>
                    </Link>
                  );
                }
                return (
                  <a
                    href={leadHref}
                    {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    className="btn-primary py-3.5 px-7 text-sm font-bold inline-flex items-center gap-2 shadow-md hover:shadow-xl"
                  >
                    <Mail className="w-4 h-4 shrink-0" />
                    <span>{leadLabel}</span>
                    {isExternal && <ArrowUpRight className="w-4 h-4 shrink-0" />}
                  </a>
                );
              })()}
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
        <section className="container-clean py-14 md:py-18 border-b border-purple-200/60">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
            <div className="max-w-2xl min-w-0">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-black uppercase tracking-[0.15em] bg-gradient-to-r from-[#5A1E65] to-fuchsia-600 text-white shadow-sm mb-3">
                <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>PILLARS &amp; OFFERINGS</span>
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-black text-slate-950 tracking-tight leading-tight">
                What You Can Expect
              </h2>
              <p className="text-sm sm:text-base text-slate-600 font-medium mt-2 leading-relaxed">
                Free, welcoming, and community-centered support designed to help you feel safe, heard, and connected.
              </p>
            </div>
            <span className="inline-flex items-center gap-2 self-start sm:self-end px-4 py-2 rounded-full bg-white/90 border-2 border-purple-200 text-xs font-extrabold text-[#5A1E65] shadow-xs shrink-0">
              <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 shrink-0" />
              <span>{program.amenities.length} Core Highlights</span>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 perspective-1000">
            {program.amenities.map((item, idx) => {
              const cardThemes = [
                {
                  bar: 'from-[#5A1E65] via-purple-600 to-fuchsia-500',
                  surface: 'bg-gradient-to-br from-purple-50/95 via-white to-fuchsia-50/70 border-purple-200/90 hover:border-purple-400',
                  iconBg: 'bg-gradient-to-br from-[#5A1E65] to-fuchsia-600 text-white shadow-purple-500/25',
                  numPill: 'bg-purple-100 text-[#5A1E65] border-purple-200'
                },
                {
                  bar: 'from-amber-500 via-orange-500 to-rose-500',
                  surface: 'bg-gradient-to-br from-amber-50/95 via-white to-orange-50/70 border-amber-200/90 hover:border-amber-400',
                  iconBg: 'bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-amber-500/25',
                  numPill: 'bg-amber-100 text-amber-900 border-amber-200'
                },
                {
                  bar: 'from-teal-500 via-emerald-500 to-cyan-500',
                  surface: 'bg-gradient-to-br from-teal-50/95 via-white to-emerald-50/70 border-teal-200/90 hover:border-teal-400',
                  iconBg: 'bg-gradient-to-br from-teal-600 to-emerald-600 text-white shadow-teal-500/25',
                  numPill: 'bg-teal-100 text-teal-900 border-teal-200'
                },
                {
                  bar: 'from-rose-500 via-pink-500 to-fuchsia-500',
                  surface: 'bg-gradient-to-br from-rose-50/95 via-white to-pink-50/70 border-rose-200/90 hover:border-rose-400',
                  iconBg: 'bg-gradient-to-br from-rose-600 to-pink-600 text-white shadow-rose-500/25',
                  numPill: 'bg-rose-100 text-rose-900 border-rose-200'
                },
                {
                  bar: 'from-indigo-600 via-violet-600 to-sky-500',
                  surface: 'bg-gradient-to-br from-indigo-50/95 via-white to-sky-50/70 border-indigo-200/90 hover:border-indigo-400',
                  iconBg: 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-indigo-500/25',
                  numPill: 'bg-indigo-100 text-indigo-900 border-indigo-200'
                }
              ];
              const theme = cardThemes[idx % cardThemes.length];
              const badgeNum = String(idx + 1).padStart(2, '0');

              return (
                <CardSpotlight
                  key={idx}
                  className={`rounded-3xl border-2 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden interactive-card-3d h-full ${theme.surface}`}
                  contentClassName="flex flex-col h-full"
                  tilt={true}
                  maxTilt={3}
                  glare={true}
                >
                  <div className={`h-1.5 w-full bg-gradient-to-r ${theme.bar}`} aria-hidden="true" />
                  <div className="p-6 flex flex-col gap-4 flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-md shrink-0 ${theme.iconBg}`}>
                        <CheckCircle2 className="w-5 h-5" />
                      </span>
                      <span className={`text-[11px] font-black font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${theme.numPill}`}>
                        Highlight {badgeNum}
                      </span>
                    </div>
                    <p className="text-sm sm:text-base font-bold text-slate-900 leading-relaxed break-words">
                      {item}
                    </p>
                  </div>
                </CardSpotlight>
              );
            })}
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
              We offer free confidential HIV and STI screenings every 1st Monday of the month from 3:00 PM – 7:00 PM performed by state-certified testing counselors. Our STI screenings include syphilis, chlamydia, and gonorrhea. We also provide PrEP & PEP navigation and free 'SHINE With Me' safer sex kits (mail order or pick up at the CRC). Services are offered in English only.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link 
                to="/appointments"
                className="btn-primary py-3.5 px-6 text-xs sm:text-sm font-bold shadow-md hover:shadow-xl inline-flex items-center gap-2"
              >
                <span>Book HIV/STI Screening Slot</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setKitStatus('idle');
                  setKitMessage('');
                  setShowKitModal(true);
                }}
                className="btn-secondary py-3.5 px-6 text-xs sm:text-sm font-bold bg-white inline-flex items-center gap-2 cursor-pointer"
              >
                <Package className="w-4 h-4 text-[#5A1E65]" />
                <span>Order Free Safer Sex Kit by Mail</span>
              </button>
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

      {/* Safer Sex Kit Mail-Order Modal */}
      {showKitModal && (
        <div
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-[99995] flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="safer-sex-kit-modal-title"
        >
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-purple-100 space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-rose-800 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                  Diversity SHINES · Free &amp; Confidential
                </span>
                <h3 id="safer-sex-kit-modal-title" className="font-display font-black text-2xl text-slate-950 tracking-tight mt-1.5">
                  Order Free Safer Sex Kit by Mail
                </h3>
                <p className="text-xs text-slate-600 mt-1 font-medium">
                  Delivered discreetly at no cost. Orders are sent directly to our Diversity SHINES team at shines@diversitycollective.org.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowKitModal(false)}
                aria-label="Close safer sex kit order form"
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {kitStatus === 'success' ? (
              <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3 text-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h4 className="font-display font-black text-lg text-emerald-950">Order Request Received</h4>
                <p className="text-xs sm:text-sm text-emerald-800 font-medium">{kitMessage}</p>
                <button
                  type="button"
                  onClick={() => setShowKitModal(false)}
                  className="btn-primary py-2.5 px-6 text-xs font-bold mt-2 cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleKitSubmit} className="space-y-4">
                {kitStatus === 'error' && kitMessage && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{kitMessage}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="kit-name" className="block text-xs font-bold text-slate-800 mb-1">
                      Full Name / Preferred Name *
                    </label>
                    <input
                      id="kit-name"
                      type="text"
                      required
                      value={kitForm.name}
                      onChange={(e) => setKitForm({ ...kitForm, name: e.target.value })}
                      placeholder="Your name"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#5A1E65]"
                    />
                  </div>
                  <div>
                    <label htmlFor="kit-email" className="block text-xs font-bold text-slate-800 mb-1">
                      Email Address *
                    </label>
                    <input
                      id="kit-email"
                      type="email"
                      required
                      value={kitForm.email}
                      onChange={(e) => setKitForm({ ...kitForm, email: e.target.value })}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#5A1E65]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="kit-phone" className="block text-xs font-bold text-slate-800 mb-1">
                    Phone Number (Optional)
                  </label>
                  <input
                    id="kit-phone"
                    type="tel"
                    value={kitForm.phone}
                    onChange={(e) => setKitForm({ ...kitForm, phone: e.target.value })}
                    placeholder="(805) 555-0199"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#5A1E65]"
                  />
                </div>

                <div>
                  <label htmlFor="kit-street" className="block text-xs font-bold text-slate-800 mb-1">
                    Mailing Street Address *
                  </label>
                  <input
                    id="kit-street"
                    type="text"
                    required
                    value={kitForm.streetAddress}
                    onChange={(e) => setKitForm({ ...kitForm, streetAddress: e.target.value })}
                    placeholder="Street address & apt/unit"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#5A1E65]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="kit-city" className="block text-xs font-bold text-slate-800 mb-1">
                      City *
                    </label>
                    <input
                      id="kit-city"
                      type="text"
                      required
                      value={kitForm.city}
                      onChange={(e) => setKitForm({ ...kitForm, city: e.target.value })}
                      placeholder="Ventura"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#5A1E65]"
                    />
                  </div>
                  <div>
                    <label htmlFor="kit-state" className="block text-xs font-bold text-slate-800 mb-1">
                      State *
                    </label>
                    <input
                      id="kit-state"
                      type="text"
                      required
                      value={kitForm.state}
                      onChange={(e) => setKitForm({ ...kitForm, state: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#5A1E65]"
                    />
                  </div>
                  <div>
                    <label htmlFor="kit-zip" className="block text-xs font-bold text-slate-800 mb-1">
                      ZIP Code *
                    </label>
                    <input
                      id="kit-zip"
                      type="text"
                      required
                      value={kitForm.zip}
                      onChange={(e) => setKitForm({ ...kitForm, zip: e.target.value })}
                      placeholder="93003"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#5A1E65]"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-bold text-slate-800 mb-2">
                    Select Supplies to Include
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {SAFER_SEX_SUPPLY_OPTIONS.map((item) => {
                      const checked = kitForm.supplies.includes(item);
                      return (
                        <label
                          key={item}
                          className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                            checked ? 'bg-purple-50 border-purple-300 text-[#5A1E65]' : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleKitSupply(item)}
                            className="rounded text-[#5A1E65] focus:ring-[#5A1E65]"
                          />
                          <span>{item}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="kit-packaging" className="block text-xs font-bold text-slate-800 mb-1">
                    Packaging Preference
                  </label>
                  <select
                    id="kit-packaging"
                    value={kitForm.discreetPackaging}
                    onChange={(e) => setKitForm({ ...kitForm, discreetPackaging: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#5A1E65]"
                  >
                    <option value="Yes — Plain, unmarked envelope/package">Yes — Plain, unmarked envelope/package</option>
                    <option value="Standard Diversity SHINES package">Standard Diversity SHINES package</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="kit-notes" className="block text-xs font-bold text-slate-800 mb-1">
                    Special Instructions or Delivery Notes (Optional)
                  </label>
                  <textarea
                    id="kit-notes"
                    rows={2}
                    value={kitForm.notes}
                    onChange={(e) => setKitForm({ ...kitForm, notes: e.target.value })}
                    placeholder="Any specific preferences or delivery instructions..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#5A1E65]"
                  />
                </div>

                <TurnstileWidget onVerify={setKitTurnstileToken} />

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowKitModal(false)}
                    className="btn-secondary py-2.5 px-5 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={kitStatus === 'loading'}
                    className="btn-primary py-2.5 px-6 text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {kitStatus === 'loading' ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Submit Kit Request</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Connected Weekly Schedule Program Form */}
      {weeklyMatch?.formEnabled && (
        <section id="program-registration-form" className="container-clean py-12">
          <div className="max-w-2xl mx-auto p-6 sm:p-8 rounded-3xl bg-white border-2 border-purple-200 shadow-lg space-y-5">
            <div className="space-y-1.5 border-b border-purple-100 pb-4">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#5A1E65] bg-purple-50 px-3 py-1 rounded-full border border-purple-200">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Program Registration &amp; RSVP</span>
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-black text-slate-950">
                {weeklyMatch.formTitle || weeklyFormSchema?.title || `${program.title} Registration`}
              </h2>
              {(weeklyMatch.formDescription || weeklyFormSchema?.description) && (
                <p className="text-xs sm:text-sm text-slate-600 font-medium">
                  {weeklyMatch.formDescription || weeklyFormSchema?.description}
                </p>
              )}
            </div>

            {weeklyFormStatus === 'success' ? (
              <div className="p-5 rounded-2xl bg-emerald-50 border-2 border-emerald-200 text-emerald-900 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold text-sm">Registration Received!</p>
                  <p className="text-xs mt-1">{weeklyFormMsg}</p>
                </div>
              </div>
            ) : weeklyFormSchema ? (
              <form onSubmit={handleWeeklyFormSubmit} className="space-y-4">
                <DynamicSchemaFields
                  fields={weeklyFormSchema.fields || []}
                  values={weeklyFormValues}
                  onChange={(id, val) => setWeeklyFormValues((prev) => ({ ...prev, [id]: val }))}
                  onCheckboxGroupToggle={(id, opt) =>
                    setWeeklyFormValues((prev) => ({
                      ...prev,
                      [id]: toggleCheckboxGroupValue(prev[id], opt)
                    }))
                  }
                />
                {weeklyFormStatus === 'error' && weeklyFormMsg && (
                  <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
                    {weeklyFormMsg}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={weeklyFormStatus === 'loading'}
                  className="btn-primary py-3 px-6 text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  <span>{weeklyFormStatus === 'loading' ? 'Submitting...' : (weeklyFormSchema.submitLabel || 'Submit Registration')}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleWeeklyFormSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={weeklyFormValues.attendeeName || ''}
                      onChange={(e) => setWeeklyFormValues((prev) => ({ ...prev, attendeeName: e.target.value }))}
                      placeholder="Your name"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#5A1E65] text-sm outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={weeklyFormValues.attendeeEmail || ''}
                      onChange={(e) => setWeeklyFormValues((prev) => ({ ...prev, attendeeEmail: e.target.value }))}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#5A1E65] text-sm outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number (Optional)</label>
                  <input
                    type="tel"
                    value={weeklyFormValues.attendeePhone || ''}
                    onChange={(e) => setWeeklyFormValues((prev) => ({ ...prev, attendeePhone: e.target.value }))}
                    placeholder="(805) 555-0199"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#5A1E65] text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Accommodations or Notes (Optional)</label>
                  <textarea
                    rows={3}
                    value={weeklyFormValues.accommodations || ''}
                    onChange={(e) => setWeeklyFormValues((prev) => ({ ...prev, accommodations: e.target.value }))}
                    placeholder="Share any questions or accessibility needs..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#5A1E65] text-sm outline-none"
                  />
                </div>
                {weeklyFormStatus === 'error' && weeklyFormMsg && (
                  <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
                    {weeklyFormMsg}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={weeklyFormStatus === 'loading'}
                  className="btn-primary py-3 px-6 text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  <span>{weeklyFormStatus === 'loading' ? 'Submitting...' : 'Submit Program RSVP'}</span>
                </button>
              </form>
            )}
          </div>
        </section>
      )}

    </div>
  );
}
