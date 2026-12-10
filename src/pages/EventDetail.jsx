import React, { useState } from 'react';
import { useParams, Link, Navigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Mail,
  Ticket,
  ArrowUpRight,
  Share2,
  ShieldCheck,
  Check,
  Calendar,
  Download,
  AlertTriangle,
  Repeat,
  ArrowRight,
  Clock,
  Star,
  Link2,
  Send,
  CheckCircle2,
  FileText
} from 'lucide-react';
import DynamicSchemaFields, {
  buildInitialValues,
  toggleCheckboxGroupValue,
  validateSchemaFields,
  formatCustomFieldsSummary
} from '../components/DynamicSchemaFields';
import { getSiteFeatures, DEFAULT_FORM_SCHEMAS } from '../services/siteFeaturesStore';
import { liveEvents, annualSignatureEvents, orgInfo } from '../data/dcvcData';
import { useLiveOrgInfo } from '../hooks/useCmsLive';
import SendVoicemailButton from '../components/SendVoicemailButton';
import SignatureEventSections from '../components/SignatureEventSections';
import { cmsStore } from '../services/cmsStore';
import { submitEventRsvp } from '../services/api';
import TurnstileWidget from '../components/TurnstileWidget';
import CardSpotlight from '../components/CardSpotlight';
import AutoSlideImage from '../components/AutoSlideImage.jsx';
import { getGoogleCalendarUrl, downloadIcsFile } from '../utils/calendar';
import { usePageMeta } from '../utils/seo';
import { isPastEvent } from '../utils/eventDates';

export default function EventDetail() {
  const liveOrg = useLiveOrgInfo();
  const { slug } = useParams();
  const location = useLocation();
  const isAdminPreview = location.search.includes('admin_preview=1');

  const signatureEvents = cmsStore.getSignatureEvents({ includeUnpublished: isAdminPreview });
  const cmsEvents = cmsStore.getEvents({ includeUnpublished: isAdminPreview });
  const allStoredEvents = cmsStore.getEvents({ includeUnpublished: true });
  const deletedKeys = new Set(cmsStore.getDeletedEvents().map((d) => String(d).trim().toLowerCase()));
  const normalizedSlug = String(slug || '').trim().toLowerCase();
  const isUnpublishedOrDeleted =
    !isAdminPreview &&
    (deletedKeys.has(normalizedSlug) ||
      allStoredEvents.some(
        (e) =>
          (String(e.slug || '').toLowerCase() === normalizedSlug || String(e.id || '').toLowerCase() === normalizedSlug) &&
          (e.status === 'draft' || e.published === false)
      ));

  const activeMatch =
    cmsEvents.find(e => e.slug === slug || e.id === slug) ||
    signatureEvents.find(e => e.slug === slug || e.id === slug || e.link === `/events/${slug}`);

  const event = activeMatch
    ? activeMatch
    : isUnpublishedOrDeleted
      ? null
      : (liveEvents.find(e => e.slug === slug || e.id === slug) ||
         annualSignatureEvents.find(e => e.slug === slug || e.id === slug || e.link === `/events/${slug}`));

  const hasExplicitDate = Boolean(event?.isoDate || (event?.month && event?.day && event?.year));
  const isExpired = event && hasExplicitDate ? isPastEvent(event) : false;
  const [copied, setCopied] = useState(false);
  const [rsvpForm, setRsvpForm] = useState({
    attendeeName: '',
    attendeeEmail: '',
    attendeePhone: '',
    attendeeCount: 1,
    accommodations: '',
    turnstileToken: ''
  });
  const [rsvpStatus, setRsvpStatus] = useState('idle'); // 'idle' | 'loading' | 'success' | 'error'
  const [rsvpMessage, setRsvpMessage] = useState('');

  const customEventSchema = event?.formEnabled && event?.formId
    ? ((getSiteFeatures()?.formSchemas || DEFAULT_FORM_SCHEMAS)[event.formId] || null)
    : null;
  const [customFormValues, setCustomFormValues] = useState(() =>
    customEventSchema ? buildInitialValues(customEventSchema.fields || [], {}) : {}
  );

  const handleCustomFormSubmit = async (e) => {
    e.preventDefault();
    if (!event || !customEventSchema) return;
    if (isExpired) {
      setRsvpStatus('error');
      setRsvpMessage('Registration for this event occurrence has closed because this event has concluded.');
      return;
    }
    const validationErr = validateSchemaFields(customEventSchema.fields || [], customFormValues);
    if (validationErr) {
      setRsvpStatus('error');
      setRsvpMessage(validationErr);
      return;
    }
    setRsvpStatus('loading');
    setRsvpMessage('');

    const summary = formatCustomFieldsSummary(customEventSchema.fields || [], customFormValues);
    const res = await submitEventRsvp({
      eventId: event.id || event.slug,
      eventTitle: event.title,
      eventDate: `${event.month || ''} ${event.day || ''}${event.year ? `, ${event.year}` : ''}`.trim() || event.schedule || 'Scheduled Event',
      eventTime: event.time || '',
      location: `${event.location || 'DCVC Center'}${event.address ? ` (${event.address})` : ''}`,
      organizerEmail: event.contactEmail || orgInfo.email,
      attendeeName: customFormValues.name || customFormValues.fullName || customFormValues.preferredName || customFormValues.contactName || 'Event Registrant',
      attendeeEmail: customFormValues.email || '',
      attendeePhone: customFormValues.phone || '',
      attendeeCount: Number(customFormValues.attendeeCount || 1),
      accommodations: summary || customFormValues.notes || customFormValues.message || '',
      turnstileToken: rsvpForm.turnstileToken || ''
    });

    if (res.success) {
      setRsvpStatus('success');
      setRsvpMessage(res.message || 'Your registration has been received! We look forward to seeing you.');
    } else {
      setRsvpStatus('error');
      setRsvpMessage(res.message || 'Unable to submit registration.');
    }
  };

  const handleRsvpSubmit = async (e) => {
    e.preventDefault();
    if (!event) return;
    if (isExpired) {
      setRsvpStatus('error');
      setRsvpMessage('Registration for this event occurrence has closed because this event has concluded.');
      return;
    }
    setRsvpStatus('loading');
    setRsvpMessage('');

    const res = await submitEventRsvp({
      eventId: event.id || event.slug,
      eventTitle: event.title,
      eventDate: `${event.month} ${event.day}, ${event.year}`,
      eventTime: event.time,
      location: `${event.location}${event.address ? ` (${event.address})` : ''}`,
      organizerEmail: event.contactEmail || orgInfo.email,
      ...rsvpForm
    });

    if (res.success) {
      setRsvpStatus('success');
      setRsvpMessage(res.message);
    } else {
      setRsvpStatus('error');
      setRsvpMessage(res.message || 'Unable to submit RSVP.');
    }
  };

  usePageMeta({
    title: event ? event.title : 'Event Details',
    description: event ? event.description : 'Event and community calendar details for Diversity Collective Ventura County.',
    canonicalPath: event ? `/events/${event.slug || event.id}` : '/events',
    ogImage: event?.hideImage ? undefined : event?.image
  });

  if (!event) {
    return <Navigate to="/events" replace />;
  }

  const isCustomSignaturePage = [
    'diversity-gala',
    'world-aids-day',
    'ventura-county-pride',
    'pride-prom',
    'aids-walk-ventura',
    'mini-aids-walk-ventura-2026'
  ].includes((event.slug || event.id || '').toLowerCase());
  const showImageBanner = !event.hideImage && Boolean(event.image || (Array.isArray(event.images) && event.images.length > 0));
  const eventScheduleDisplay = event.month && event.day
    ? `${event.month} ${event.day}${event.year ? `, ${event.year}` : ''}${event.time ? ` · ${event.time}` : ''}`
    : (event.schedule || event.date || event.time || 'Annual Signature Event');

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (typeof navigator !== 'undefined' && navigator.share && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) {
      const { shareCardWithImage } = await import('../utils/shareWithImage');
      const shared = await shareCardWithImage({
        title: event.title,
        text: event.description || event.tagline || event.title,
        url: shareUrl,
        imageUrl: event.hideImage ? undefined : (event.image || (Array.isArray(event.images) && event.images[0]))
      });
      if (shared) return;
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const eventSlugStr = String(event.slug || event.id || '');
  const isWeeklyOrMonthly = eventSlugStr.includes('weekly') || eventSlugStr.includes('monthly') || (event.title || '').toLowerCase().includes('weekly');

  return (
    <div className="pt-8 md:pt-14 pb-20 bg-transparent text-slate-800">

      {/* Back button and Share */}
      <div className="container-clean mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/events"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-[#5A1E65] transition-colors py-1.5 px-3.5 rounded-full bg-slate-100 hover:bg-purple-50"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Cultural Calendar</span>
        </Link>

        <button
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#5A1E65] py-1.5 px-3.5 rounded-full border border-slate-200 hover:bg-slate-50 transition-all cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
          <span>{copied ? 'Link Copied!' : 'Share Event'}</span>
        </button>
      </div>

      {/* Main Event Article */}
      <article className="container-clean">

        {/* Cancellation Alert Banner */}
        {event.isCancelled && (
          <div className="mb-8 p-5 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-900 flex items-start gap-3 shadow-xs">
            <AlertTriangle className="w-6 h-6 text-rose-600 flex-shrink-0 mt-0.5" />
            <div className="space-y-1 min-w-0">
              <span className="font-display font-black text-sm uppercase tracking-wide block">
                Notice: Event Cancelled or Rescheduled
              </span>
              <p className="text-xs sm:text-sm font-semibold text-rose-900 whitespace-pre-line break-words leading-relaxed">
                {event.cancellationNotice?.trim() ||
                  `Please contact ${event.contactEmail || orgInfo.email} for revised event dates and questions.`}
              </p>
            </div>
          </div>
        )}

        {/* Rescheduled (One-Time / Holiday) Notice Banner */}
        {event.isRescheduled && !event.isCancelled && (
          <div className="mb-8 p-5 rounded-2xl bg-indigo-50 border-2 border-indigo-300 text-indigo-950 flex items-start gap-3 shadow-xs">
            <Calendar className="w-6 h-6 text-indigo-600 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-display font-black text-sm uppercase tracking-wide block">
                {event.rescheduleOnce ? 'Rescheduled (One-Time Occurrence)' : 'Event Date Rescheduled'}
              </span>
              <p className="text-xs sm:text-sm font-semibold text-indigo-900">
                {event.rescheduleReason || 'This event has been rescheduled to a new date.'}
                {event.rescheduledFromDate ? ` (Previously scheduled for ${event.rescheduledFromDate}.)` : ''}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start pb-16 border-b border-slate-100">

          {/* Main Info */}
          <div className="lg:col-span-8 space-y-8">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                {(event.isHighlighted || event.featured) && (
                  <span className="inline-flex items-center gap-1 text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-amber-400 text-slate-950 shadow-xs">
                    <Star className="w-3.5 h-3.5 fill-slate-950 shrink-0" />
                    <span>{event.highlightBadge || 'Featured Event'}</span>
                  </span>
                )}
                <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-purple-50 text-[#5A1E65] border border-purple-200">
                  {event.category || 'Signature Event'}
                </span>
                <span className="text-xs text-slate-500 font-bold">
                  {eventScheduleDisplay}
                </span>
                {isWeeklyOrMonthly && (
                  <span className="text-xs font-bold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200 flex items-center gap-1">
                    <Repeat className="w-3 h-3" />
                    <span>Recurring Program</span>
                  </span>
                )}
              </div>

              <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-slate-950 leading-[1.08] break-words min-w-0">
                {event.title}
              </h1>
              {event.tagline && (
                <p className="font-serif italic text-lg sm:text-xl text-[#5A1E65] font-semibold">
                  {event.tagline}
                </p>
              )}
            </div>

            {/* Image Banner */}
            {showImageBanner && (
              <div className="rounded-3xl overflow-hidden aspect-[16/9] shadow-xl border-2 border-slate-200">
                <AutoSlideImage
                  images={Array.isArray(event.images) && event.images.length > 0 ? event.images : [event.image || '/images/community-gathering.jpg']}
                  alt={event.title}
                  aspectRatio="aspect-[16/9]"
                  className="w-full h-full"
                  imageFit="cover"
                  fallbackSrc="/images/community-gathering.jpg"
                  showDots={true}
                  showArrows={true}
                />
              </div>
            )}

            {/* Dedicated Signature Event Sections (Gala, World AIDS Day, VC Pride, Pride Prom) */}
            {isCustomSignaturePage && <SignatureEventSections event={event} />}

            {/* Description Body */}
            <div className="space-y-4 text-base text-slate-600 leading-relaxed font-medium">
              <h2 className="font-display text-2xl font-black text-slate-950">
                About This Event
              </h2>
              <p>
                {event.description}
              </p>
              <p>
                Diversity Collective Ventura County programs are grounded in cultural affirmation, trauma-informed care, and welcoming community spaces. All participants are respected regardless of identity or expression.
              </p>
            </div>

            {/* Add to Calendar Button Row (when event has a confirmed date) */}
            {hasExplicitDate && (
              <div className="p-6 rounded-2xl bg-purple-50/70 border border-purple-200 space-y-3">
                <span className="text-xs font-black uppercase tracking-wider text-[#5A1E65] flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" />
                  <span>Add Event to Your Calendar</span>
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => downloadIcsFile(event)}
                    className="py-2.5 px-4 rounded-xl bg-white border border-slate-300 hover:border-purple-500 text-slate-900 text-xs font-bold shadow-xs hover:shadow-md transition-all inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#5A1E65]" />
                    <span>Download .ICS (Apple & Outlook)</span>
                  </button>

                  <a
                    href={getGoogleCalendarUrl(event)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 px-4 rounded-xl bg-[#5A1E65] !text-white text-xs font-bold shadow-xs hover:shadow-md transition-all inline-flex items-center gap-2 hover:bg-[#43144A]"
                  >
                    <Calendar className="w-3.5 h-3.5 text-amber-300" />
                    <span className="!text-white font-bold">Add to Google Calendar</span>
                    <ArrowUpRight className="w-3 h-3 !text-white" />
                  </a>
                </div>
              </div>
            )}

            {/* Custom Event Links & Action Buttons */}
            {(() => {
              const safeLinks = (Array.isArray(event.links) ? event.links : []).filter(
                (l) => l && l.label && l.url && /^(https?:\/\/|\/|mailto:)/i.test(String(l.url).trim())
              );
              if (safeLinks.length === 0) return null;
              return (
                <div className="p-6 rounded-2xl bg-gradient-to-br from-amber-50/80 via-white to-purple-50/70 border-2 border-purple-200/80 space-y-3 shadow-xs">
                  <span className="text-xs font-black uppercase tracking-wider text-[#5A1E65] flex items-center gap-1.5">
                    <Link2 className="w-4 h-4 text-amber-600" />
                    <span>Event Links &amp; Resources</span>
                  </span>
                  <div className="flex flex-wrap items-center gap-3">
                    {safeLinks.map((lnk, idx) => {
                      const href = String(lnk.url).trim();
                      const isInternal = href.startsWith('/');
                      return isInternal ? (
                        <Link
                          key={idx}
                          to={href}
                          className="py-2.5 px-5 rounded-full bg-gradient-to-r from-[#5A1E65] to-fuchsia-700 hover:brightness-110 !text-white text-xs sm:text-sm font-extrabold shadow-sm inline-flex items-center gap-2 transition-all hover:-translate-y-0.5"
                        >
                          <span>{lnk.label}</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        </Link>
                      ) : (
                        <a
                          key={idx}
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-2.5 px-5 rounded-full bg-gradient-to-r from-[#5A1E65] to-fuchsia-700 hover:brightness-110 !text-white text-xs sm:text-sm font-extrabold shadow-sm inline-flex items-center gap-2 transition-all hover:-translate-y-0.5"
                        >
                          <span>{lnk.label}</span>
                          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Action Bar */}
            {(() => {
              const isTestingEvent =
                event.slug === 'free-hiv-sti-screening' ||
                String(event.slug || '').includes('hiv-sti-screening') ||
                event.registrationUrl === '/appointments';

              return (
                <>
                  <div className="pt-4 flex flex-wrap items-center gap-4">
                    {isExpired ? (
                      <div className="p-4 bg-slate-100 border-2 border-slate-300 rounded-2xl text-xs text-slate-700 font-bold flex items-center gap-2">
                        <Clock className="w-4 h-4 text-slate-500" />
                        <span>This event occurrence has concluded.</span>
                      </div>
                    ) : isTestingEvent ? (
                      <Link
                        to="/appointments"
                        className="btn-primary py-3.5 px-7 text-sm font-bold inline-flex items-center gap-2 shadow-lg hover:shadow-xl"
                      >
                        <Ticket className="w-4 h-4 text-amber-300" />
                        <span>Schedule an Appointment</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    ) : event.formEnabled ? (
                      <a
                        href="#event-registration-form"
                        className="py-3.5 px-7 rounded-full bg-gradient-to-r from-[#5A1E65] via-purple-700 to-fuchsia-600 hover:brightness-110 !text-white text-sm font-extrabold inline-flex items-center gap-2 shadow-lg hover:shadow-xl transition-all"
                      >
                        <FileText className="w-4 h-4 text-amber-300" />
                        <span>{event.formTitle || 'Register / RSVP Below'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </a>
                    ) : (
                      <div className="p-4 bg-emerald-50 border-2 border-emerald-200 rounded-2xl text-xs text-emerald-900 font-bold flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        <span>Open Community Event — No registration or RSVP required.</span>
                      </div>
                    )}

                    <a
                      href={`mailto:${isTestingEvent ? 'SHINES@DiversityCollective.org' : (event.contactEmail || orgInfo.email)}?subject=Inquiry%20about%20${encodeURIComponent(event.title)}`}
                      className="btn-secondary py-3.5 px-6 text-sm font-bold inline-flex items-center gap-2 bg-white"
                    >
                      <Mail className="w-4 h-4 text-purple-600" />
                      <span>Contact Organizer</span>
                    </a>
                  </div>

                  {/* Attached Event Registration / RSVP Form */}
                  {event.formEnabled && !isExpired && (
                    <div
                      id="event-registration-form"
                      className="mt-6 p-6 sm:p-8 rounded-3xl bg-white border-2 border-purple-200/90 shadow-lg space-y-5"
                    >
                      <div className="space-y-1.5 border-b border-purple-100 pb-4">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#5A1E65] bg-purple-50 px-3 py-1 rounded-full border border-purple-200">
                          <FileText className="w-3.5 h-3.5" />
                          <span>Event Form</span>
                        </span>
                        <h3 className="font-display text-2xl font-black text-slate-950">
                          {event.formTitle || customEventSchema?.title || 'Event Registration & RSVP'}
                        </h3>
                        {(event.formDescription || customEventSchema?.description) && (
                          <p className="text-xs sm:text-sm text-slate-600 font-medium">
                            {event.formDescription || customEventSchema?.description}
                          </p>
                        )}
                      </div>

                      {rsvpStatus === 'success' ? (
                        <div className="p-5 rounded-2xl bg-emerald-50 border-2 border-emerald-200 text-emerald-900 flex items-start gap-3">
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-extrabold text-sm">Registration Confirmed!</p>
                            <p className="text-xs mt-1">{rsvpMessage || 'Thank you for registering. We look forward to welcoming you!'}</p>
                          </div>
                        </div>
                      ) : customEventSchema ? (
                        <form onSubmit={handleCustomFormSubmit} className="space-y-4">
                          <DynamicSchemaFields
                            fields={customEventSchema.fields || []}
                            values={customFormValues}
                            onChange={(id, val) => setCustomFormValues((prev) => ({ ...prev, [id]: val }))}
                            onCheckboxGroupToggle={(id, opt) =>
                              setCustomFormValues((prev) => ({
                                ...prev,
                                [id]: toggleCheckboxGroupValue(prev[id], opt)
                              }))
                            }
                          />
                          <TurnstileWidget
                            onVerify={(token) => setRsvpForm((prev) => ({ ...prev, turnstileToken: token }))}
                          />
                          {rsvpStatus === 'error' && rsvpMessage && (
                            <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
                              {rsvpMessage}
                            </p>
                          )}
                          <button
                            type="submit"
                            disabled={rsvpStatus === 'loading'}
                            className="btn-primary py-3 px-6 text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                          >
                            <Send className="w-4 h-4" />
                            <span>{rsvpStatus === 'loading' ? 'Submitting...' : (customEventSchema.submitLabel || 'Submit Registration')}</span>
                          </button>
                        </form>
                      ) : (
                        <form onSubmit={handleRsvpSubmit} className="space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                              <input
                                type="text"
                                required
                                value={rsvpForm.attendeeName}
                                onChange={(e) => setRsvpForm((prev) => ({ ...prev, attendeeName: e.target.value }))}
                                placeholder="Your full name"
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#5A1E65] text-sm outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-700 mb-1">Email Address *</label>
                              <input
                                type="email"
                                required
                                value={rsvpForm.attendeeEmail}
                                onChange={(e) => setRsvpForm((prev) => ({ ...prev, attendeeEmail: e.target.value }))}
                                placeholder="you@example.com"
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#5A1E65] text-sm outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number (Optional)</label>
                              <input
                                type="tel"
                                value={rsvpForm.attendeePhone}
                                onChange={(e) => setRsvpForm((prev) => ({ ...prev, attendeePhone: e.target.value }))}
                                placeholder="(805) 555-0199"
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#5A1E65] text-sm outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-700 mb-1">Number of Guests</label>
                              <input
                                type="number"
                                min={1}
                                max={20}
                                value={rsvpForm.attendeeCount}
                                onChange={(e) => setRsvpForm((prev) => ({ ...prev, attendeeCount: Number(e.target.value) || 1 }))}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#5A1E65] text-sm outline-none"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Accommodations or Notes (Optional)</label>
                            <textarea
                              rows={3}
                              value={rsvpForm.accommodations}
                              onChange={(e) => setRsvpForm((prev) => ({ ...prev, accommodations: e.target.value }))}
                              placeholder="Any accessibility needs, dietary notes, or questions..."
                              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#5A1E65] text-sm outline-none"
                            />
                          </div>
                          <TurnstileWidget
                            onVerify={(token) => setRsvpForm((prev) => ({ ...prev, turnstileToken: token }))}
                          />
                          {rsvpStatus === 'error' && rsvpMessage && (
                            <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
                              {rsvpMessage}
                            </p>
                          )}
                          <button
                            type="submit"
                            disabled={rsvpStatus === 'loading'}
                            className="btn-primary py-3 px-6 text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                          >
                            <Send className="w-4 h-4" />
                            <span>{rsvpStatus === 'loading' ? 'Submitting RSVP...' : 'Submit Event RSVP'}</span>
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                </>
              );
            })()}
          </div>

          {/* Sidebar Logistics Card */}
          <div className="lg:col-span-4 sticky top-28">
            <CardSpotlight
              className="bg-slate-50/90 p-8 rounded-3xl border-2 border-slate-200 shadow-xl space-y-6"
              tilt={true}
              maxTilt={5}
              glare={true}
            >

              {/* Date Box */}
              <div className="flex items-center gap-4 pb-6 border-b border-slate-200">
                <div className="flex flex-col items-center justify-center min-w-[76px] p-3 rounded-2xl bg-gradient-to-b from-[#5A1E65] to-purple-900 text-white shadow-md">
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                    {event.month || 'ANNUAL'}
                  </span>
                  <span className="font-display text-2xl font-black">
                    {event.day || '★'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider block">DATE &amp; SCHEDULE</span>
                  <p className="font-black text-slate-900 text-sm sm:text-base">
                    {event.month && event.day
                      ? `${event.month} ${event.day}${event.year ? `, ${event.year}` : ''}`
                      : (event.schedule || event.date || 'Annual Signature Event')}
                  </p>
                  {event.time && (
                    <p className="text-xs text-slate-600 font-medium">{event.time}</p>
                  )}
                </div>
              </div>

              {/* Location Box */}
              <div className="space-y-2 pb-6 border-b border-slate-200">
                <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider block">LOCATION</span>
                <p className="font-bold text-slate-900 text-sm">{event.location || 'Ventura County, CA'}</p>
                {event.address && (
                  <p className="text-xs text-slate-600 font-medium">{event.address}</p>
                )}
                {(event.address || event.location) && (
                  <div className="pt-2">
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.address || event.location)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5A1E65] hover:underline"
                    >
                      <MapPin className="w-3.5 h-3.5 text-amber-500" />
                      <span>View Map Directions</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>

              {/* Host & Questions */}
              <div className="space-y-2">
                <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider block">ORGANIZER</span>
                <p className="font-bold text-slate-900 text-sm">Diversity Collective Ventura County</p>
                <p className="text-xs text-slate-600 font-medium break-words">
                  Email: <a href={`mailto:${event.contactEmail || orgInfo.email}`} className="text-[#5A1E65] hover:underline font-bold break-all">{event.contactEmail || orgInfo.email}</a>
                </p>
                <p className="text-xs text-slate-600 font-medium">
                  {liveOrg.voicemailOnly ? <SendVoicemailButton label="Send Voice Message" subject={`Question about ${event.title}`} compact /> : <>Phone: <a href={`tel:${liveOrg.phoneRaw || orgInfo.phoneRaw}`} className="text-[#5A1E65] hover:underline font-bold">{liveOrg.phone || orgInfo.phone}</a></>}
                </p>
              </div>

            </CardSpotlight>
          </div>

        </div>
      </article>

    </div>
  );
}
