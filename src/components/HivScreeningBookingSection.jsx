import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, ShieldCheck, ArrowRight, Sparkles } from 'lucide-react';

/**
 * Homepage Section: STI and HIV Screening
 * Placed immediately above the Community Calendar section by default.
 * Features animated rainbow edge lighting, subtle high-contrast gradient surface,
 * clinic overview, and a prominent "Schedule an Appointment" CTA linking to /appointments.
 */
export default function HivScreeningBookingSection({ props = {}, style = {} }) {
  return (
    <section
      id="sti-hiv-screening"
      data-block-id="block-hiv-screening"
      style={style}
      className="py-12 md:py-16 bg-gradient-to-b from-purple-50/50 via-white to-slate-50/70 border-b border-purple-200/60 relative overflow-hidden scroll-reveal"
    >
      <style>{`
        @keyframes hivRainbowOrbit {
          0% { transform: translate(-50%, -50%) rotate(0deg); }
          100% { transform: translate(-50%, -50%) rotate(360deg); }
        }
        .hiv-rainbow-beam {
          animation: hivRainbowOrbit 5.5s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .hiv-rainbow-beam { animation: none; }
        }
      `}</style>

      <div className="container-clean relative z-10">
        {/* 3D Floating Card with Animated Rainbow Edge Lighting */}
        <div className="relative rounded-[28px] p-[3.5px] overflow-hidden shadow-[0_22px_55px_-15px_rgba(90,30,101,0.32),0_0_28px_rgba(236,72,153,0.16)] hover:-translate-y-1 transition-transform duration-300">
          {/* Auto-Moving Rainbow Edge Light Layer */}
          <div
            aria-hidden="true"
            className="hiv-rainbow-beam pointer-events-none absolute left-1/2 top-1/2 w-[220%] aspect-square"
            style={{
              background:
                'conic-gradient(from 0deg, #ef4444 0deg, #f97316 50deg, #eab308 100deg, #22c55e 160deg, #06b6d4 215deg, #6366f1 270deg, #d946ef 320deg, #ef4444 360deg)'
            }}
          />

          {/* Inner High-Contrast Subtle Gradient Surface */}
          <div className="relative rounded-[24.5px] bg-gradient-to-br from-white via-purple-50/70 to-amber-50/55 p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 overflow-hidden">
            {/* Soft Ambient Gradient Orbs (Behind text, low opacity so font visibility stays crisp) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -left-20 w-72 h-72 rounded-full bg-purple-300/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -right-16 w-80 h-80 rounded-full bg-amber-200/25 blur-3xl"
            />

            <div className="space-y-3.5 max-w-2xl relative z-10">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-purple-100/90 border border-purple-300/80 text-[#5A1E65] text-[11px] font-black uppercase tracking-wider shadow-2xs">
                <Sparkles className="w-3.5 h-3.5 text-[#5A1E65]" />
                <span>{props.eyebrow || 'DIVERSITY SHINES · FREE & CONFIDENTIAL'}</span>
              </span>

              <h2 className="font-display text-3xl sm:text-4xl font-black text-slate-950 tracking-tight leading-tight">
                {props.headline || 'STI and HIV Screening'}
              </h2>

              <p className="text-sm sm:text-base text-slate-800 font-medium leading-relaxed">
                {props.description ||
                  'Free, confidential Comprehensive STI and HIV Screenings performed by certified counselors on the 1st Monday of each month (3:00 PM – 7:00 PM) at 2471 Portola Rd, Suite 100, Ventura.'}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs font-bold">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-900 shadow-2xs">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  100% Free &amp; Confidential
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-purple-50 border border-purple-300 text-[#5A1E65] shadow-2xs">
                  <Clock className="w-3.5 h-3.5 text-[#5A1E65]" />
                  Eight 30-Min Slots (3:00 PM – 7:00 PM)
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-300 text-slate-800 shadow-2xs">
                  <Calendar className="w-3.5 h-3.5 text-slate-700" />
                  1st Monday Monthly
                </span>
              </div>
            </div>

            <div className="shrink-0 relative z-10">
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
      </div>
    </section>
  );
}
