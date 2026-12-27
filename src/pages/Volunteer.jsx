import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Users, 
  Send, 
  CheckCircle2, 
  AlertCircle, 
  Heart, 
  Sparkles, 
  Calendar, 
  ShieldCheck 
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { submitVolunteer } from '../services/api';
import TurnstileWidget from '../components/TurnstileWidget';
import MobileCarousel from '../components/MobileCarousel';
import DynamicSchemaFields, {
  useLiveFormSchema,
  buildInitialValues,
  toggleCheckboxGroupValue,
  validateSchemaFields,
  formatCustomFieldsSummary
} from '../components/DynamicSchemaFields';
import { orgInfo } from '../data/dcvcData';
import { usePageMeta } from '../utils/seo';
import { useVolunteerPathwayState } from '../hooks/useVolunteerPathwayEnabled';

export const VOLUNTEER_OPPORTUNITIES = [
  {
    id: 'AIDS Walk',
    icon: '🎗️',
    badge: 'Community Event',
    title: 'AIDS Walk',
    description: 'Support check-in, route hospitality, and community engagement for AIDS Walk Ventura.',
    cardClass: 'bg-gradient-to-br from-rose-50/95 via-white to-pink-50/75 border-rose-200 hover:border-rose-400 hover:shadow-[0_14px_34px_-10px_rgba(244,63,94,0.34)]',
    selectedClass: 'ring-2 ring-rose-500 border-rose-500 shadow-lg',
    stripClass: 'from-rose-500 via-pink-500 to-amber-400',
    glowClass: 'bg-rose-400/20',
    iconBgClass: 'bg-rose-100 border-rose-200',
    badgeClass: 'text-rose-800 bg-rose-100/80 border-rose-200'
  },
  {
    id: 'Pride Prom',
    icon: '✨',
    badge: 'Annual Event',
    title: 'Pride Prom',
    description: 'Help with event setup, welcoming guests, and celebration logistics for Pride Prom.',
    cardClass: 'bg-gradient-to-br from-purple-50/95 via-white to-fuchsia-50/75 border-purple-200 hover:border-purple-400 hover:shadow-[0_14px_34px_-10px_rgba(147,51,234,0.38)]',
    selectedClass: 'ring-2 ring-purple-600 border-purple-600 shadow-lg',
    stripClass: 'from-purple-600 via-fuchsia-500 to-purple-400',
    glowClass: 'bg-purple-400/20',
    iconBgClass: 'bg-purple-100 border-purple-200',
    badgeClass: 'text-purple-800 bg-purple-100/80 border-purple-200'
  },
  {
    id: 'Pride',
    icon: '🌈',
    badge: 'Festival Event',
    title: 'Pride',
    description: 'Assist with Ventura County Pride festival welcoming, booth coordination, and event operations.',
    cardClass: 'bg-gradient-to-br from-emerald-50/95 via-white to-teal-50/75 border-emerald-200 hover:border-emerald-400 hover:shadow-[0_14px_34px_-10px_rgba(16,185,129,0.38)]',
    selectedClass: 'ring-2 ring-emerald-600 border-emerald-600 shadow-lg',
    stripClass: 'from-emerald-500 via-teal-500 to-cyan-400',
    glowClass: 'bg-emerald-400/20',
    iconBgClass: 'bg-emerald-100 border-emerald-200',
    badgeClass: 'text-emerald-800 bg-emerald-100/80 border-emerald-200'
  },
  {
    id: 'Diversity Gala',
    icon: '🎉',
    badge: 'Annual Benefit',
    title: 'Diversity Gala',
    description: 'Support guest check-in, hospitality, and evening coordination for the annual Diversity Gala.',
    cardClass: 'bg-gradient-to-br from-amber-50/95 via-white to-orange-50/75 border-amber-200 hover:border-amber-400 hover:shadow-[0_14px_34px_-10px_rgba(245,158,11,0.40)]',
    selectedClass: 'ring-2 ring-amber-500 border-amber-500 shadow-lg',
    stripClass: 'from-amber-500 via-orange-500 to-rose-500',
    glowClass: 'bg-amber-400/20',
    iconBgClass: 'bg-amber-100 border-amber-200',
    badgeClass: 'text-amber-900 bg-amber-100/80 border-amber-200'
  }
];

const STANDARD_VOLUNTEER_FIELDS = [
  'opportunities',
  'preferredName',
  'pronouns',
  'email',
  'phone',
  'message'
];

export default function Volunteer() {
  usePageMeta({
    title: 'Volunteer Opportunities & Community Action',
    description: 'Volunteer with Diversity Collective Ventura County for community events including AIDS Walk, Pride Prom, Pride, and Diversity Gala.',
    canonicalPath: '/volunteer'
  });

  const { enabled: volunteerEnabled, disabledMessage } = useVolunteerPathwayState();
  const schema = useLiveFormSchema('volunteer');
  const [status, setStatus] = useState('idle'); // 'idle' | 'loading' | 'success' | 'error'
  const [statusMsg, setStatusMsg] = useState('');
  const [formData, setFormData] = useState(() => ({
    ...buildInitialValues(schema.fields, {
      opportunities: []
    }),
    backgroundCheckConsent: false,
    turnstileToken: ''
  }));

  useEffect(() => {
    setFormData((prev) => ({
      ...buildInitialValues(schema.fields, prev),
      backgroundCheckConsent: Boolean(prev.backgroundCheckConsent),
      turnstileToken: prev.turnstileToken || ''
    }));
  }, [schema.fields]);

  const handleFieldChange = (id, val) => {
    setFormData((prev) => ({ ...prev, [id]: val }));
  };

  const handleOptionToggle = (id, optionLabel) => {
    setFormData((prev) => ({
      ...prev,
      [id]: toggleCheckboxGroupValue(prev[id], optionLabel)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErr = validateSchemaFields(schema.fields, formData);
    if (validationErr) {
      setStatus('error');
      setStatusMsg(validationErr);
      return;
    }

    if (!formData.backgroundCheckConsent) {
      setStatus('error');
      setStatusMsg('Please confirm the volunteer consent checkbox before submitting.');
      return;
    }

    const selectedOpportunities = Array.isArray(formData.opportunities) ? formData.opportunities : [];
    const extraFieldsNote = formatCustomFieldsSummary(schema.fields, formData, STANDARD_VOLUNTEER_FIELDS);
    const composedMessage = [formData.message || '', extraFieldsNote].filter(Boolean).join('\n\n');

    setStatus('loading');
    const res = await submitVolunteer({
      preferredName: formData.preferredName || '',
      pronouns: formData.pronouns || '',
      email: formData.email || '',
      phone: formData.phone || '',
      opportunities: selectedOpportunities,
      roles: selectedOpportunities,
      message: composedMessage,
      backgroundCheckConsent: Boolean(formData.backgroundCheckConsent),
      turnstileToken: formData.turnstileToken || ''
    });

    if (res.success) {
      setStatus('success');
      const confirmationGreeting = formData.preferredName || 'Friend';
      setStatusMsg(
        res.message ||
        `Thank you, ${confirmationGreeting}! Your volunteer application has been received. Our team will reach out with upcoming event details.`
      );
      try {
        confetti({
          particleCount: 50,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#5A1E65', '#10B981', '#F59E0B']
        });
      } catch {
        // Fallback
      }
    } else {
      setStatus('error');
      setStatusMsg(res.message || 'Submission error. Please call (805) 644-5428.');
    }
  };

  if (!volunteerEnabled) {
    return (
      <div className="w-full max-w-full overflow-x-clip pt-14 md:pt-20 pb-24 bg-transparent text-slate-800">
        <section className="container-clean max-w-2xl">
          <div className="rounded-3xl bg-white/95 border-2 border-purple-200 shadow-xl p-8 sm:p-10 text-center space-y-5">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-purple-100 text-[#5A1E65] border border-purple-200">
              <Heart className="w-3.5 h-3.5" />
              <span>Volunteer Pathways</span>
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-black text-slate-950 leading-tight">
              Volunteer Applications Are Currently Paused
            </h1>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-medium">
              {disabledMessage}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                to="/events"
                className="btn-primary py-3 px-6 text-sm font-bold inline-flex items-center gap-2"
              >
                <Calendar className="w-4 h-4" />
                <span>Explore Upcoming Events</span>
              </Link>
              <Link
                to="/contact"
                className="btn-secondary py-3 px-6 text-sm font-bold inline-flex items-center gap-2"
              >
                <span>Contact Our Center</span>
              </Link>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="w-full max-w-full overflow-x-clip pt-8 md:pt-14 pb-20 bg-transparent text-slate-800">
      
      {/* Header */}
      <section className="container-clean pb-14 border-b border-slate-100 relative overflow-hidden">
        <div 
          className="absolute -top-24 right-10 w-96 h-96 rounded-full bg-emerald-200/25 blur-3xl pointer-events-none" 
          aria-hidden="true" 
        />

        <div className="max-w-3xl relative z-10 flex flex-col gap-4">
          <span className="glass-pill text-xs font-bold text-emerald-800 bg-emerald-50 border-emerald-200/90 shadow-xs">
            GRASSROOTS ACTION & PARTICIPATION
          </span>
          <h1 className="font-display text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-slate-950 leading-[1.05]">
            Volunteer With Us & <br />
            <span className="font-serif italic font-normal text-emerald-700">Make an Impact.</span>
          </h1>
          <p className="font-serif italic text-xl md:text-2xl text-slate-700 leading-relaxed pt-2">
            We do what we do, because of you. Our volunteers are at the heart of our Community Resource Center, community programs, and festival events.
          </p>
        </div>
      </section>

      {/* Selectable Volunteer Opportunities Showcase */}
      <section className="container-clean py-12" aria-label="Volunteer Opportunities">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
            Select one or more event opportunities below (or in the form)
          </p>
          {Array.isArray(formData.opportunities) && formData.opportunities.length > 0 && (
            <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              Selected: {formData.opportunities.join(', ')}
            </span>
          )}
        </div>
        <MobileCarousel cols={4} autoScrollMs={0} cardClassName="h-full flex flex-col">
          {VOLUNTEER_OPPORTUNITIES.map((opportunity) => {
            const isSelected = Array.isArray(formData.opportunities) && formData.opportunities.includes(opportunity.id);
            return (
              <button
                key={opportunity.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleOptionToggle('opportunities', opportunity.id)}
                className={`group relative overflow-hidden p-6 rounded-3xl border-2 shadow-sm hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between gap-3.5 h-full text-left cursor-pointer ${opportunity.cardClass} ${isSelected ? opportunity.selectedClass : ''}`}
              >
                {/* Top vibrant accent bar */}
                <div className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${opportunity.stripClass}`} />

                {/* Soft radial cursor-hover halo */}
                <div
                  className={`absolute -top-10 -right-10 w-32 h-32 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none ${opportunity.glowClass}`}
                  aria-hidden="true"
                />

                <div className="relative z-10 space-y-3 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`w-11 h-11 rounded-2xl border flex items-center justify-center text-2xl shadow-2xs group-hover:scale-110 transition-transform duration-300 ${opportunity.iconBgClass}`}>
                      {opportunity.icon}
                    </span>
                    <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border inline-flex items-center gap-1 ${
                      isSelected ? 'bg-emerald-700 text-white border-emerald-700' : opportunity.badgeClass
                    }`}>
                      {isSelected && <CheckCircle2 className="w-3 h-3" />}
                      <span>{isSelected ? 'Selected' : opportunity.badge}</span>
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-extrabold text-slate-950 tracking-tight">
                    {opportunity.title}
                  </h3>
                  <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed font-medium">
                    {opportunity.description}
                  </p>
                </div>
              </button>
            );
          })}
        </MobileCarousel>
      </section>

      {/* Main Application Form */}
      <section className="container-clean py-8 max-w-3xl">
        <div className="bg-white p-8 sm:p-12 rounded-3xl border-2 border-slate-200 shadow-2xl space-y-8">
          
          <div className="space-y-3 pb-6 border-b border-slate-100">
            <span className="glass-pill text-xs font-bold text-emerald-800 bg-emerald-50 border-emerald-200">
              JOIN THE TEAM
            </span>
            <h2 className="font-display text-2xl sm:text-4xl font-black text-slate-950">
              {schema?.title || 'Volunteer Application Form'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 font-medium">
              {schema?.description || 'Select the community event opportunities you would like to support and share how we can reach you.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
              
              {status === 'error' && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                  <span>{statusMsg}</span>
                </div>
              )}

              {/* Live Admin-Synchronized Volunteer Form Fields */}
              <DynamicSchemaFields
                formId="volunteer"
                fields={schema?.fields || []}
                values={formData}
                onChange={handleFieldChange}
                onToggleOption={handleOptionToggle}
              />

              {/* Volunteer Consent & Privacy Notice (unchecked by default) */}
              <div className="flex items-start gap-3 p-4 bg-emerald-50/70 rounded-xl border border-emerald-200">
                <input
                  id="bgCheck"
                  type="checkbox"
                  required
                  checked={Boolean(formData.backgroundCheckConsent)}
                  onChange={(e) => setFormData({ ...formData, backgroundCheckConsent: e.target.checked })}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                />
                <label htmlFor="bgCheck" className="text-xs text-slate-700 leading-relaxed font-medium">
                  <strong>Volunteer Safety &amp; Privacy Consent:</strong> I understand that Diversity Collective Ventura County reviews volunteer applications to maintain safe, affirming community events, and I consent to my application details being handled under our{' '}
                  <Link
                    to="/privacy"
                    className="text-emerald-700 font-bold underline hover:text-emerald-900"
                  >
                    Privacy Policy
                  </Link>
                  . <span className="text-rose-600">*</span>
                </label>
              </div>

              {/* Cloudflare Turnstile Spam Protection */}
              <TurnstileWidget
                onVerify={(token) => setFormData(prev => ({ ...prev, turnstileToken: token }))}
                onExpire={() => setFormData(prev => ({ ...prev, turnstileToken: '' }))}
              />

              {/* Inline Success Message near Submit Button (prevents scroll jump) */}
              {status === 'success' && (
                <div
                  role="status"
                  aria-live="polite"
                  className="p-5 sm:p-6 rounded-2xl bg-emerald-50 border-2 border-emerald-300 space-y-3 shadow-sm"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="font-display text-lg font-black text-emerald-950">
                        Application Received!
                      </h3>
                      <p className="text-xs sm:text-sm text-emerald-900 font-medium leading-relaxed">
                        {statusMsg}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Link to="/" className="btn-primary py-2 px-5 text-xs font-bold">
                      Return to Home
                    </Link>
                  </div>
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={status === 'loading'}
                  className="w-full sm:w-auto py-4 px-10 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 text-white font-black text-sm tracking-wide shadow-lg hover:shadow-2xl hover:scale-102 transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-4 h-4 text-amber-300" />
                  <span>{status === 'loading' ? 'Submitting Application...' : (schema?.submitLabel || 'Submit Volunteer Application')}</span>
                </button>
              </div>

            </form>

        </div>
      </section>

    </div>
  );
}

