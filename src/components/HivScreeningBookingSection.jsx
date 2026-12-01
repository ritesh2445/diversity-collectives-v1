import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, ShieldCheck, ArrowRight } from 'lucide-react';

/**
 * Homepage Section: STI and HIV Screening
 * Placed immediately above the Community Calendar section by default.
 * Displays clinic overview and a prominent "Schedule an Appointment" CTA linking to /appointments.
 */
export default function HivScreeningBookingSection({ props = {}, style = {} }) {
  return (
    <section
      id="sti-hiv-screening"
      data-block-id="block-hiv-screening"
      style={style}
      className="py-12 md:py-16 bg-gradient-to-b from-purple-50/60 via-white to-slate-50/70 border-b border-purple-200/60 relative overflow-hidden scroll-reveal"
    >
      <div className="container-clean relative z-10">
        <div className="p-6 sm:p-10 rounded-3xl bg-white border-2 border-purple-200/80 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="glass-pill text-[11px] font-black uppercase tracking-wider text-[#5A1E65] bg-purple-50 border-purple-200">
              {props.eyebrow || 'DIVERSITY SHINES · FREE & CONFIDENTIAL'}
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-black text-slate-950 tracking-tight leading-tight">
              {props.headline || 'STI and HIV Screening'}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 font-medium leading-relaxed">
              {props.description ||
                'Free, confidential Comprehensive STI and HIV Screenings performed by certified counselors on the 1st Monday of each month (3:00 PM – 7:00 PM) at 2471 Portola Rd, Suite 100, Ventura.'}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs font-bold text-slate-700">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                100% Free &amp; Confidential
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-purple-50 border border-purple-200 text-[#5A1E65]">
                <Clock className="w-3.5 h-3.5 text-[#5A1E65]" />
                Eight 30-Min Slots (3:00 PM – 7:00 PM)
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700">
                <Calendar className="w-3.5 h-3.5 text-slate-600" />
                1st Monday Monthly
              </span>
            </div>
          </div>

          <div className="shrink-0">
            <Link
              to="/appointments"
              className="btn-primary py-3.5 px-7 text-sm font-bold inline-flex items-center gap-2 shadow-lg hover:shadow-xl"
            >
              <Calendar className="w-4 h-4 text-amber-300" />
              <span>{props.ctaText || 'Schedule an Appointment'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
