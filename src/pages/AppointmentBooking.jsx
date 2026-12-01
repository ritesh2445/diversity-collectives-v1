import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { usePageMeta } from '../utils/seo';
import AppointmentBookingPanel from '../components/AppointmentBookingPanel';
import {
  getSiteFeatures,
  subscribeToSiteFeatures,
  DEFAULT_FORM_SCHEMAS
} from '../services/siteFeaturesStore';
import { fetchAndApplyLiveSiteState } from '../services/liveSync';

export default function AppointmentBooking() {
  usePageMeta({
    title: 'Schedule Confidential HIV & Wellness Screening',
    description: 'Book a free, confidential rapid HIV/STI screening slot with Diversity SHINES in Ventura County.',
    canonicalPath: '/appointments'
  });

  const [features, setFeatures] = useState(getSiteFeatures);

  useEffect(() => {
    fetchAndApplyLiveSiteState({ force: true }).catch(() => {});
    return subscribeToSiteFeatures((next) => setFeatures(next));
  }, []);

  const schema = features.formSchemas?.hiv_screening || DEFAULT_FORM_SCHEMAS.hiv_screening;

  return (
    <div className="pt-8 md:pt-14 pb-20 bg-transparent text-slate-800">
      <div className="container-clean max-w-3xl">
        <Link
          to="/programs/diversity-shines"
          className="inline-flex items-center gap-2 text-xs font-bold text-purple-700 hover:text-purple-900 mb-8 p-1 group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Back to Diversity SHINES</span>
        </Link>

        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <span className="glass-pill text-[10px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-50 border-emerald-200">
              100% Free · Limited Slots
            </span>
            <span className="glass-pill text-[10px] font-black uppercase tracking-wider text-purple-800 bg-purple-50 border-purple-200">
              Live Slot Availability
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-black text-slate-950 tracking-tight leading-tight">
            {schema?.title || 'Confidential STI & HIV Screening Appointment'}
          </h1>
          <p className="font-serif italic text-base sm:text-lg text-slate-600 mt-3 leading-relaxed">
            {schema?.description || 'Minimal details required. Pick a date and an open time slot below.'}
          </p>
        </div>

        <AppointmentBookingPanel />
      </div>
    </div>
  );
}
