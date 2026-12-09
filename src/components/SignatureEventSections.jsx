import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Heart,
  ShieldCheck,
  Users,
  Calendar,
  MapPin,
  ArrowRight,
  ArrowUpRight,
  Music,
  Store,
  HandHeart,
  Mail,
  Phone,
  Check,
  Ribbon,
  Award,
  Megaphone
} from 'lucide-react';
import { programsList, orgInfo } from '../data/dcvcData';
import { useVolunteerPathwayState } from '../hooks/useVolunteerPathwayEnabled';

/**
 * Dedicated, rich page sections for DCVC Signature Events:
 * - Diversity Gala (/events/diversity-gala)
 * - World AIDS Day (/events/world-aids-day)
 * - Ventura County Pride (/events/ventura-county-pride)
 * - Pride Prom (/events/pride-prom)
 */
export default function SignatureEventSections({ event }) {
  const { enabled: volunteerEnabled } = useVolunteerPathwayState();
  const slug = (event?.slug || event?.id || '').toLowerCase();
  const rainbowUmbrella = programsList.find((p) => p.slug === 'rainbow-umbrella');
  const diversityShines = programsList.find((p) => p.slug === 'diversity-shines');

  if (slug === 'diversity-gala') {
    return (
      <div className="space-y-10 pt-2">
        {/* Gala Overview & Mission */}
        <section className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-purple-50 via-white to-amber-50/60 border-2 border-purple-200/80 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#5A1E65] text-white text-[11px] font-black uppercase tracking-wider">
              <Award className="w-3.5 h-3.5 text-amber-300" />
              <span>Annual Benefit Evening</span>
            </span>
            <span className="text-xs font-bold text-purple-800 bg-purple-100 px-3 py-1 rounded-full border border-purple-200">
              Ventura County, CA
            </span>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-black text-slate-950">
            Honoring Champions of Equity &amp; Community Leadership
          </h2>
          <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-medium">
            The Diversity Gala is Diversity Collective Ventura County&apos;s annual benefit evening celebrating community advocates, corporate allies, and volunteers whose leadership and generosity help sustain welcoming, affirming spaces across Ventura County.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-white border border-purple-100 shadow-2xs space-y-1.5">
              <Sparkles className="w-5 h-5 text-[#5A1E65]" />
              <h3 className="font-display text-sm font-black text-slate-900">Community Recognition</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Spotlighting local advocates, volunteers, and partners advancing LGBTQ+ visibility and belonging.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-purple-100 shadow-2xs space-y-1.5">
              <Heart className="w-5 h-5 text-rose-600" />
              <h3 className="font-display text-sm font-black text-slate-900">Sustaining Local Care</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Proceeds support the Community Resource Center, Rainbow Umbrella youth programming, and Diversity SHINES health navigation.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-purple-100 shadow-2xs space-y-1.5">
              <Users className="w-5 h-5 text-amber-600" />
              <h3 className="font-display text-sm font-black text-slate-900">Allies &amp; Partners</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Bringing together residents, civic leaders, and affirming businesses from all 10 Ventura County cities.
              </p>
            </div>
          </div>
        </section>

        {/* Ways to Participate & Optional Sponsorship CTA */}
        <section className="p-6 sm:p-8 rounded-3xl bg-white border-2 border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <span className="text-[11px] font-black uppercase tracking-wider text-[#5A1E65]">
              Get Involved with the Gala
            </span>
            <h3 className="font-display text-xl sm:text-2xl font-black text-slate-950">
              Support, Volunteer, or Partner as a Sponsor
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Interested in attending, volunteering on the Gala committee, or supporting the evening as an organizational sponsor? Reach out to our team or explore our sponsorship opportunities.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/sponsorships"
              className="btn-primary py-3 px-5 text-xs font-bold inline-flex items-center gap-2 shadow-md"
            >
              <span>Explore Sponsorships</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            {volunteerEnabled && (
              <Link
                to="/volunteer"
                className="btn-secondary py-3 px-5 text-xs font-bold inline-flex items-center gap-2 bg-white"
              >
                <span>Volunteer With Us</span>
              </Link>
            )}
          </div>
        </section>
      </div>
    );
  }

  if (slug === 'world-aids-day') {
    return (
      <div className="space-y-10 pt-2">
        {/* Explanation, Historical & Social Significance */}
        <section className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-rose-50/80 via-white to-purple-50/70 border-2 border-rose-200/80 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-700 text-white text-[11px] font-black uppercase tracking-wider">
              <Ribbon className="w-3.5 h-3.5 text-rose-200" />
              <span>December 1st Annually</span>
            </span>
            <span className="text-xs font-bold text-[#5A1E65] bg-purple-100 px-3 py-1 rounded-full border border-purple-200">
              Global Remembrance &amp; Stigma Reduction
            </span>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-black text-slate-950">
            About World AIDS Day
          </h2>
          <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-medium">
            Observed globally every December 1st since 1988, World AIDS Day unites communities to honor the lives lost to HIV/AIDS, stand in solidarity with people living with HIV, and recommit to equitable prevention, testing, and compassionate care.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="p-5 rounded-2xl bg-white border border-rose-100 shadow-2xs space-y-2">
              <h3 className="font-display text-base font-black text-slate-950">
                Historical &amp; Social Significance
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                World AIDS Day was the first international day dedicated to global health. Decades of grassroots activism, caregiving, and mutual aid—led largely by LGBTQ+ communities and allies—transformed public health policy, expanded access to antiretroviral treatment, and challenged systemic stigma and discrimination.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-white border border-purple-100 shadow-2xs space-y-2">
              <h3 className="font-display text-base font-black text-slate-950">
                Why Awareness, Remembrance &amp; Support Matter
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                While medical advances mean HIV is now a manageable chronic condition and undetectable equals untransmittable (U=U), stigma and barriers to care persist. Remembrance keeps community history alive, while accessible testing and education empower every resident to know their status with dignity.
              </p>
            </div>
          </div>
        </section>

        {/* DCVC Activities & Initiatives */}
        <section className="p-6 sm:p-8 rounded-3xl bg-white border-2 border-slate-200 shadow-sm space-y-4">
          <h2 className="font-display text-2xl font-black text-slate-950">
            DCVC World AIDS Day Activities &amp; Initiatives
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            In Ventura County, Diversity Collective convenes community members at the Community Resource Center and partner spaces in collaboration with Ventura County Public Health for:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-rose-700">Remembrance</span>
              <h3 className="font-display text-sm font-black text-slate-950">Candlelight Vigils &amp; Quilts</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Honoring loved ones through candlelight remembrance and community quilt displays.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-[#5A1E65]">Education</span>
              <h3 className="font-display text-sm font-black text-slate-950">Community Dialogue</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Stigma-reduction conversations, safer-sex education, and PrEP/PEP awareness resources.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-teal-700">Action</span>
              <h3 className="font-display text-sm font-black text-slate-950">Confidential Testing &amp; Care</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Connecting Ventura County residents to free, confidential HIV &amp; STI screenings and peer navigation.
              </p>
            </div>
          </div>
        </section>

        {/* Dedicated Diversity SHINES Program Section */}
        {diversityShines && (
          <section className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-purple-900 via-[#5A1E65] to-indigo-950 text-white shadow-xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-amber-300 text-[11px] font-black uppercase tracking-wider border border-amber-300/30">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>DCVC Sexual Health Program</span>
              </span>
              <Link
                to="/programs/diversity-shines"
                className="text-xs font-bold text-amber-300 hover:text-amber-200 inline-flex items-center gap-1 underline underline-offset-4"
              >
                <span>Visit Diversity SHINES Program Page</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-black text-white">
                {diversityShines.title}: {diversityShines.tagline}
              </h2>
              <p className="text-xs sm:text-sm text-purple-100 leading-relaxed">
                {diversityShines.description}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-purple-100">
              {diversityShines.amenities?.map((item) => (
                <div key={item} className="flex items-start gap-2 bg-white/10 rounded-xl p-3 border border-white/10">
                  <Check className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                to="/programs/diversity-shines"
                className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 !text-slate-950 font-black text-xs inline-flex items-center gap-2 transition-colors shadow-md"
              >
                <span>Learn More About Diversity SHINES</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/appointments"
                className="px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 !text-white font-bold text-xs inline-flex items-center gap-2 border border-white/25 transition-colors"
              >
                <Calendar className="w-4 h-4 text-amber-300" />
                <span>Schedule Free Confidential Screening</span>
              </Link>
            </div>
          </section>
        )}
      </div>
    );
  }

  if (slug === 'ventura-county-pride') {
    return (
      <div className="space-y-10 pt-2">
        {/* Microsite-Style Pride Banner */}
        <section className="p-6 sm:p-10 rounded-3xl aurora-bg text-white shadow-2xl relative overflow-hidden space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-amber-300 text-[11px] font-black uppercase tracking-wider border border-amber-300/30 backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ventura County Pride · Official DCVC Celebration</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-purple-100 text-xs font-bold border border-white/20">
              <MapPin className="w-3.5 h-3.5 text-amber-300" />
              <span>Plaza Park, Downtown Ventura, CA</span>
            </span>
          </div>

          <div className="space-y-3 max-w-3xl">
            <h2 className="font-display text-3xl sm:text-4xl font-black text-white leading-tight">
              The Premier LGBTQ+ Cultural Celebration on the Coast
            </h2>
            <p className="text-sm sm:text-base text-purple-100 leading-relaxed">
              Ventura County Pride brings together LGBTQ+ residents, families, youth, elders, and allies from across all 10 Ventura County cities for a vibrant day of main stage entertainment, local artists, community resources, and collective joy in Downtown Ventura.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/sponsorships"
              className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 !text-slate-950 font-black text-xs inline-flex items-center gap-2 shadow-lg transition-colors"
            >
              <span>Become a Pride Sponsor</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            {volunteerEnabled && (
              <Link
                to="/volunteer"
                className="px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 !text-white font-bold text-xs inline-flex items-center gap-2 border border-white/25 transition-colors"
              >
                <HandHeart className="w-4 h-4 text-amber-300" />
                <span>Volunteer at Pride</span>
              </Link>
            )}
            <Link
              to="/directory"
              className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 !text-white font-bold text-xs inline-flex items-center gap-2 border border-white/20 transition-colors"
            >
              <Store className="w-4 h-4 text-amber-300" />
              <span>Affirming Business Directory</span>
            </Link>
          </div>
        </section>

        {/* Festival Pillars */}
        <section className="space-y-4">
          <h3 className="font-display text-2xl font-black text-slate-950">
            What to Expect at Ventura County Pride
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-purple-50/70 border border-purple-200 space-y-2">
              <Music className="w-5 h-5 text-[#5A1E65]" />
              <h4 className="font-display text-base font-black text-slate-950">Main Stage Entertainment</h4>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Live music, drag performances, spoken word, and local coastal talent celebrating queer and trans artistry.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2">
              <Store className="w-5 h-5 text-amber-700" />
              <h4 className="font-display text-base font-black text-slate-950">Local Artists, Food &amp; Vendors</h4>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Independent makers, LGBTQ+ owned businesses, local food vendors, and artisan booths across Plaza Park.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-teal-50/70 border border-teal-200 space-y-2">
              <ShieldCheck className="w-5 h-5 text-teal-700" />
              <h4 className="font-display text-base font-black text-slate-950">Community Resource Village</h4>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Direct connections to affirming healthcare, Diversity SHINES sexual health navigation, legal advocacy, and local nonprofits.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-2">
              <Users className="w-5 h-5 text-rose-700" />
              <h4 className="font-display text-base font-black text-slate-950">Youth, Family &amp; Elder Connection</h4>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Welcoming spaces for Rainbow Umbrella youth, Little Unicorns families, and Silver Collective elders across all 10 cities.
              </p>
            </div>
          </div>
        </section>

        {/* Community Participation Hub */}
        <section className="p-6 sm:p-8 rounded-3xl bg-white border-2 border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#5A1E65]">
            <Megaphone className="w-4 h-4" />
            <span>Community Participation</span>
          </div>
          <h3 className="font-display text-xl sm:text-2xl font-black text-slate-950">
            Join the Celebration Across Ventura County
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Whether you are looking to volunteer, showcase your affirming business, sponsor community programming, or stay updated on upcoming Pride announcements, Diversity Collective is your hub for Ventura County Pride.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link to="/get-involved" className="btn-secondary py-2.5 px-5 text-xs font-bold inline-flex items-center gap-1.5">
              <span>Ways to Get Involved</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link to="/resources" className="btn-secondary py-2.5 px-5 text-xs font-bold inline-flex items-center gap-1.5">
              <span>Community Resource Directory</span>
            </Link>
            <a
              href={`mailto:${orgInfo.email}?subject=${encodeURIComponent('Ventura County Pride Inquiry')}`}
              className="btn-secondary py-2.5 px-5 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5 text-[#5A1E65]" />
              <span>Email Pride Team</span>
            </a>
          </div>
        </section>
      </div>
    );
  }

  if (slug === 'pride-prom') {
    return (
      <div className="space-y-10 pt-2">
        {/* Pride Prom Overview */}
        <section className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-purple-50 via-white to-pink-50/70 border-2 border-purple-200/80 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#5A1E65] text-white text-[11px] font-black uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Annual Youth Celebration (Ages 13–23)</span>
            </span>
            <span className="text-xs font-bold text-purple-800 bg-purple-100 px-3 py-1 rounded-full border border-purple-200">
              Free, Safe &amp; Inclusive
            </span>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-black text-slate-950">
            An Unforgettable, Affirming Night for LGBTQ+ Youth
          </h2>
          <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-medium">
            Pride Prom is Diversity Collective&apos;s free, safe, and inclusive annual prom hosted by Rainbow Umbrella for LGBTQ+ youth and allies ages 13–23—where everyone can dress authentically, dance freely, and celebrate without fear.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-white border border-purple-100 space-y-1.5">
              <MapPin className="w-4 h-4 text-[#5A1E65]" />
              <h3 className="font-display text-sm font-black text-slate-950">Venue &amp; Setting</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {event?.location || 'Oxnard Performing Arts'} — curated as a welcoming, adult-facilitated celebration space.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-purple-100 space-y-1.5">
              <Heart className="w-4 h-4 text-rose-600" />
              <h3 className="font-display text-sm font-black text-slate-950">Community Participation</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Community members and allies can support Pride Prom through volunteering, sponsorships, or connecting youth with Rainbow Umbrella&apos;s weekly gatherings.
              </p>
            </div>
          </div>
        </section>

        {/* Dedicated Rainbow Umbrella Section */}
        {rainbowUmbrella && (
          <section className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-[#5A1E65] via-purple-900 to-indigo-950 text-white shadow-xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-amber-300 text-[11px] font-black uppercase tracking-wider border border-amber-300/30">
                <Users className="w-3.5 h-3.5" />
                <span>Hosted by Rainbow Umbrella</span>
              </span>
              <Link
                to="/programs/rainbow-umbrella"
                className="text-xs font-bold text-amber-300 hover:text-amber-200 inline-flex items-center gap-1 underline underline-offset-4"
              >
                <span>Rainbow Umbrella Program Page</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-black text-white">
                {rainbowUmbrella.title}: {rainbowUmbrella.tagline}
              </h2>
              <p className="text-xs sm:text-sm text-purple-100 leading-relaxed">
                {rainbowUmbrella.description}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-white/10 p-4 rounded-2xl border border-white/15">
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 block">Who Can Join</span>
                <p className="font-semibold text-white">{rainbowUmbrella.audience}</p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 block">Weekly Schedule &amp; Location</span>
                <p className="font-semibold text-white">{rainbowUmbrella.schedule}</p>
                <p className="text-purple-100">{rainbowUmbrella.location}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-purple-100">
              {rainbowUmbrella.amenities?.map((item) => (
                <div key={item} className="flex items-start gap-2 bg-white/10 rounded-xl p-3 border border-white/10">
                  <Check className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                to="/programs/rainbow-umbrella"
                className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 !text-slate-950 font-black text-xs inline-flex items-center gap-2 transition-colors shadow-md"
              >
                <span>Join or Learn More at Rainbow Umbrella</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href={`mailto:${rainbowUmbrella.contactEmail}?subject=${encodeURIComponent('Rainbow Umbrella & Pride Prom Inquiry')}`}
                className="px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 !text-white font-bold text-xs inline-flex items-center gap-2 border border-white/25 transition-colors"
              >
                <Mail className="w-4 h-4 text-amber-300" />
                <span>{rainbowUmbrella.contactEmail}</span>
              </a>
              <a
                href={`tel:${rainbowUmbrella.contactPhone.replace(/[^0-9+]/g, '')}`}
                className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 !text-white font-bold text-xs inline-flex items-center gap-2 border border-white/20 transition-colors"
              >
                <Phone className="w-4 h-4 text-amber-300" />
                <span>{rainbowUmbrella.contactPhone}</span>
              </a>
            </div>
          </section>
        )}
      </div>
    );
  }

  if (slug === 'aids-walk-ventura' || slug === 'mini-aids-walk-ventura-2026') {
    return (
      <div className="space-y-10 pt-2">
        {/* AIDS Walk Ventura Overview */}
        <section className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-rose-50/80 via-white to-purple-50/70 border-2 border-rose-200/80 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-700 text-white text-[11px] font-black uppercase tracking-wider">
              <Ribbon className="w-3.5 h-3.5 text-rose-200" />
              <span>Annual Awareness &amp; Fundraising Walk</span>
            </span>
            <span className="text-xs font-bold text-[#5A1E65] bg-purple-100 px-3 py-1 rounded-full border border-purple-200">
              {event?.location || 'Ventura, CA'}
            </span>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-black text-slate-950">
            Walking in Remembrance, Advocating for a Healthier Future
          </h2>
          <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-medium">
            AIDS Walk Ventura brings together neighbors, families, advocates, and community partners across Ventura County to honor those affected by HIV/AIDS, challenge stigma, and raise vital funds for local HIV/AIDS education, prevention, and free rapid testing.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
            <div className="p-4 rounded-2xl bg-white border border-rose-100 shadow-2xs space-y-1.5">
              <Ribbon className="w-5 h-5 text-rose-600" />
              <h3 className="font-display text-sm font-black text-slate-950">Remembrance &amp; Solidarity</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Honoring community members we have lost and standing alongside people living with HIV across Ventura County.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-purple-100 shadow-2xs space-y-1.5">
              <ShieldCheck className="w-5 h-5 text-[#5A1E65]" />
              <h3 className="font-display text-sm font-black text-slate-950">Prevention &amp; Testing</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Proceeds directly support Diversity SHINES free, confidential rapid HIV/STI testing and PrEP/PEP navigation.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-teal-100 shadow-2xs space-y-1.5">
              <HandHeart className="w-5 h-5 text-teal-700" />
              <h3 className="font-display text-sm font-black text-slate-950">Community Action</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Walk as an individual, form a team, volunteer on event day, or sponsor local health equity programming.
              </p>
            </div>
          </div>
        </section>

        {/* Dedicated Diversity SHINES Connection */}
        {diversityShines && (
          <section className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-purple-900 via-[#5A1E65] to-indigo-950 text-white shadow-xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-amber-300 text-[11px] font-black uppercase tracking-wider border border-amber-300/30">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Supported Program · Diversity SHINES</span>
              </span>
              <Link
                to="/programs/diversity-shines"
                className="text-xs font-bold text-amber-300 hover:text-amber-200 inline-flex items-center gap-1 underline underline-offset-4"
              >
                <span>Visit Diversity SHINES Program Page</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-black text-white">
                {diversityShines.title}: {diversityShines.tagline}
              </h2>
              <p className="text-xs sm:text-sm text-purple-100 leading-relaxed">
                {diversityShines.description}
              </p>
            </div>

            <div className="pt-1 flex flex-wrap items-center gap-3">
              <Link
                to="/programs/diversity-shines"
                className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 !text-slate-950 font-black text-xs inline-flex items-center gap-2 transition-colors shadow-md"
              >
                <span>Learn More About Diversity SHINES</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/appointments"
                className="px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 !text-white font-bold text-xs inline-flex items-center gap-2 border border-white/25 transition-colors"
              >
                <Calendar className="w-4 h-4 text-amber-300" />
                <span>Schedule Free Confidential Screening</span>
              </Link>
              {volunteerEnabled && (
                <Link
                  to="/volunteer"
                  className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 !text-white font-bold text-xs inline-flex items-center gap-2 border border-white/20 transition-colors"
                >
                  <HandHeart className="w-4 h-4 text-amber-300" />
                  <span>Volunteer for AIDS Walk</span>
                </Link>
              )}
            </div>
          </section>
        )}
      </div>
    );
  }

  return null;
}
