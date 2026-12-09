import React, { useEffect, useState } from 'react';
import { useParams, Link, Navigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  MapPin,
  Users,
  Sparkles,
  Share2,
  Check,
  Mail,
  ShieldCheck,
  HeartHandshake
} from 'lucide-react';
import { specialEngagements as defaultSpecialEngagements, orgInfo } from '../data/dcvcData';
import { cmsStore } from '../services/cmsStore';
import { useLiveOrgInfo } from '../hooks/useCmsLive';
import CardSpotlight from '../components/CardSpotlight';
import { usePageMeta } from '../utils/seo';

export default function SpecialEngagementDetail() {
  const { slug } = useParams();
  const location = useLocation();
  const liveOrg = useLiveOrgInfo();
  const [copied, setCopied] = useState(false);

  const [engagements, setEngagements] = useState(() => {
    const list = cmsStore.getSpecialEngagements();
    return Array.isArray(list) && list.length > 0 ? list : defaultSpecialEngagements;
  });

  useEffect(() => {
    const refresh = () => {
      const list = cmsStore.getSpecialEngagements();
      setEngagements(Array.isArray(list) && list.length > 0 ? list : defaultSpecialEngagements);
    };
    window.addEventListener('dcvc-cms-updated', refresh);
    return () => window.removeEventListener('dcvc-cms-updated', refresh);
  }, []);

  const normalizedSlug = String(slug || '').trim().toLowerCase();
  const engagement = engagements.find(
    (item) =>
      String(item.slug || '').trim().toLowerCase() === normalizedSlug ||
      String(item.id || '').trim().toLowerCase() === normalizedSlug
  );

  usePageMeta({
    title: engagement ? engagement.title : 'Special Engagement',
    description: engagement
      ? engagement.description
      : 'Hosted partner collectives and special engagements at Diversity Collective Ventura County.',
    canonicalPath: engagement
      ? `/special-engagements/${engagement.slug || engagement.id}`
      : '/events',
    ogImage: engagement?.image || (Array.isArray(engagement?.images) && engagement.images[0])
  });

  if (!engagement) {
    return <Navigate to="/" replace />;
  }

  const heroImage = engagement.hideImage
    ? ''
    : (engagement.image ||
      (Array.isArray(engagement.images) && engagement.images[0]) ||
      '');

  const contactEmail = engagement.contactEmail || liveOrg.email || orgInfo.email;
  const isAdminPreview = location.search.includes('admin_preview=1');

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (
      typeof navigator !== 'undefined' &&
      navigator.share &&
      /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)
    ) {
      try {
        await navigator.share({
          title: engagement.title,
          text: engagement.description || engagement.title,
          url: shareUrl
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="pt-8 md:pt-14 pb-20 bg-transparent text-slate-800">
      {/* Top Bar: Back + Share */}
      <div className="container-clean mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to={isAdminPreview ? '/?admin_preview=1' : '/'}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-[#5A1E65] transition-colors py-1.5 px-3.5 rounded-full bg-slate-100 hover:bg-purple-50"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home</span>
        </Link>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#5A1E65] py-1.5 px-3.5 rounded-full border border-slate-200 hover:bg-slate-50 transition-all cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
          <span>{copied ? 'Link Copied!' : 'Share Special Engagement'}</span>
        </button>
      </div>

      <article className="container-clean">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Main Content */}
          <div className="lg:col-span-8 space-y-8">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-indigo-100 text-indigo-950 border border-indigo-200">
                  {engagement.host || 'Hosted at DCVC'}
                </span>
                {engagement.category && (
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-purple-50 text-[#5A1E65] border border-purple-200">
                    {engagement.category}
                  </span>
                )}
              </div>

              <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-black text-slate-950 leading-tight">
                {engagement.title}
              </h1>

              {engagement.schedule && (
                <p className="text-sm sm:text-base font-bold text-[#5A1E65] flex items-center gap-2">
                  <Calendar className="w-4 h-4 shrink-0" />
                  <span>{engagement.schedule}</span>
                </p>
              )}
            </div>

            {/* Hero Image — Identical Uncropped Framing Across Desktop & Mobile */}
            {heroImage && (
              <div className={`w-full rounded-3xl overflow-hidden border border-purple-100 shadow-md flex items-center justify-center ${engagement.imageFit === 'contain' ? 'bg-[#f3efe8]' : 'bg-white/95'}`}>
                <img
                  src={heroImage}
                  alt={engagement.title}
                  className="w-full h-auto max-h-[78vh] object-contain object-center block"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
            )}

            {/* Description & Details */}
            <div className="p-6 sm:p-8 rounded-3xl bg-white/90 border border-purple-100 shadow-xs space-y-6">
              <div className="space-y-3">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-950 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#5A1E65]" />
                  <span>About This Special Engagement</span>
                </h2>
                <p className="text-slate-700 text-base leading-relaxed whitespace-pre-line">
                  {engagement.description}
                </p>
              </div>

              {engagement.overview && (
                <div className="pt-5 border-t border-slate-100 space-y-2">
                  <h3 className="font-display text-lg font-bold text-slate-900">What to Expect</h3>
                  <p className="text-slate-700 text-sm sm:text-base leading-relaxed whitespace-pre-line">
                    {engagement.overview}
                  </p>
                </div>
              )}

              {Array.isArray(engagement.features) && engagement.features.length > 0 && (
                <div className="pt-5 border-t border-slate-100 space-y-3">
                  <h3 className="font-display text-lg font-bold text-slate-900">Highlights</h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {engagement.features.map((feat, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-sm text-slate-700 bg-purple-50/50 border border-purple-100 rounded-xl px-3.5 py-2.5"
                      >
                        <ShieldCheck className="w-4 h-4 text-[#5A1E65] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar Quick Info */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-28">
            <CardSpotlight className="card-vibrant-indigo p-6 sm:p-7 space-y-5 shadow-md">
              <div className="flex items-center gap-2 text-[#5A1E65]">
                <HeartHandshake className="w-5 h-5" />
                <h2 className="font-display text-lg font-black text-slate-950">Engagement Details</h2>
              </div>

              <div className="space-y-4 text-sm">
                {engagement.host && (
                  <div className="flex items-start gap-3">
                    <Sparkles className="w-4 h-4 text-[#5A1E65] shrink-0 mt-1" />
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                        Hosted By
                      </span>
                      <span className="font-semibold text-slate-900">{engagement.host}</span>
                    </div>
                  </div>
                )}

                {engagement.schedule && (
                  <div className="flex items-start gap-3">
                    <Calendar className="w-4 h-4 text-[#5A1E65] shrink-0 mt-1" />
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                        Schedule
                      </span>
                      <span className="font-semibold text-slate-900">{engagement.schedule}</span>
                    </div>
                  </div>
                )}

                {engagement.audience && (
                  <div className="flex items-start gap-3">
                    <Users className="w-4 h-4 text-[#5A1E65] shrink-0 mt-1" />
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                        Who Can Attend
                      </span>
                      <span className="font-semibold text-slate-900">{engagement.audience}</span>
                    </div>
                  </div>
                )}

                {engagement.location && (
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#5A1E65] shrink-0 mt-1" />
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                        Location
                      </span>
                      <span className="font-semibold text-slate-900">{engagement.location}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-indigo-100 space-y-2.5">
                <Link
                  to="/contact"
                  className="btn-primary w-full justify-center py-3 text-xs font-bold"
                >
                  <span>Inquire About This Engagement</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <a
                  href={`mailto:${contactEmail}?subject=${encodeURIComponent(`Inquiry: ${engagement.title}`)}`}
                  className="btn-secondary w-full justify-center py-2.5 text-xs font-bold bg-white"
                >
                  <Mail className="w-3.5 h-3.5 text-[#5A1E65]" />
                  <span>Email {contactEmail}</span>
                </a>
              </div>
            </CardSpotlight>
          </aside>
        </div>
      </article>
    </div>
  );
}
