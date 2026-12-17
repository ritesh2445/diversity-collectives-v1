import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  ShieldCheck,
  Lock,
  Mail,
  Send,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Calendar,
  Share2,
  Check,
  HelpCircle,
  HandHeart,
  Megaphone
} from 'lucide-react';
import { usePageMeta } from '../utils/seo';
import {
  fetchCommunityExchangePost,
  respondToCommunityExchangePost
} from '../services/api';
import {
  getExchangePostTypeMeta,
  getExchangeContactMethodMeta,
  formatExchangeDate
} from '../utils/communityExchange';
import TurnstileWidget from '../components/TurnstileWidget';

const POST_TYPE_ICONS = {
  need_help: HelpCircle,
  can_help: HandHeart,
  notice: Megaphone
};

export default function CommunityExchangeDetail() {
  const { id } = useParams();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const [replyForm, setReplyForm] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
    turnstileToken: ''
  });
  const [replyStatus, setReplyStatus] = useState('idle'); // 'idle' | 'loading' | 'success' | 'error'
  const [replyNotice, setReplyNotice] = useState('');

  useEffect(() => {
    let active = true;
    const loadDetail = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetchCommunityExchangePost(id);
        if (!active) return;
        setPost(res.post || null);
      } catch (err) {
        if (!active) return;
        setError(err?.message || 'This Community Exchange post could not be found or is no longer active.');
      } finally {
        if (active) setLoading(false);
      }
    };
    const t = setTimeout(loadDetail, 0);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [id]);

  usePageMeta({
    title: post ? `${post.title} — Community Exchange` : 'Community Exchange Post',
    description: post?.description ? String(post.description).slice(0, 155) : 'View details and respond privately on DCVC Community Exchange.',
    canonicalPath: post ? `/community-exchange/${post.slug || post.id}` : `/community-exchange/${id || ''}`,
    ogImage: post?.imageUrl || undefined
  });

  const handleCopyLink = async () => {
    try {
      if (typeof window !== 'undefined' && navigator?.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2500);
      }
    } catch {}
  };

  const handleRespondSubmit = async (e) => {
    e.preventDefault();
    if (replyStatus === 'loading' || !post) return;

    if (!replyForm.name.trim()) {
      setReplyStatus('error');
      setReplyNotice('Please enter your name.');
      return;
    }
    if (!replyForm.email.trim() || !replyForm.email.includes('@')) {
      setReplyStatus('error');
      setReplyNotice('Please provide a valid email address so the post author can reply directly.');
      return;
    }
    if (replyForm.message.trim().length < 10) {
      setReplyStatus('error');
      setReplyNotice('Please write a response of at least 10 characters.');
      return;
    }

    setReplyStatus('loading');
    setReplyNotice('');
    const res = await respondToCommunityExchangePost(post.slug || post.id, {
      name: replyForm.name.trim(),
      email: replyForm.email.trim().toLowerCase(),
      phone: replyForm.phone.trim(),
      message: replyForm.message.trim(),
      turnstileToken: replyForm.turnstileToken
    });

    if (res.success) {
      setReplyStatus('success');
      setReplyNotice(res.message || 'Your response has been privately delivered via email.');
    } else {
      setReplyStatus('error');
      setReplyNotice(res.error || 'Could not deliver your response. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="pt-20 pb-24 flex justify-center items-center min-h-[55vh]">
        <div className="flex flex-col items-center gap-3 text-purple-900">
          <RefreshCw className="w-8 h-8 animate-spin text-[#5A1E65]" />
          <span className="text-xs font-bold text-slate-500">Loading Community Exchange post...</span>
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="container-clean max-w-2xl pt-14 pb-24">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-lg p-8 sm:p-10 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-amber-600 mx-auto" />
          <h1 className="font-display text-2xl sm:text-3xl font-black text-slate-950">
            Post Unavailable
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {error || 'This post may have been archived, removed, or is awaiting moderator approval.'}
          </p>
          <Link
            to="/community-exchange"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#5A1E65] hover:bg-purple-900 !text-white text-xs font-black shadow-sm"
          >
            <ArrowLeft className="w-4 h-4 !text-white" />
            <span className="!text-white">Return to Community Exchange</span>
          </Link>
        </div>
      </div>
    );
  }

  const typeMeta = getExchangePostTypeMeta(post.postType);
  const TypeIcon = POST_TYPE_ICONS[typeMeta.id] || Megaphone;
  const contactMeta = getExchangeContactMethodMeta(post.preferredContactMethod);

  const responseHeading =
    post.postType === 'need_help'
      ? `Offer Help to ${post.authorName}`
      : post.postType === 'can_help'
        ? `Connect with ${post.authorName}`
        : `Respond to This Notice`;

  const responseSubtext =
    post.postType === 'need_help'
      ? 'Send a supportive note, offer assistance, or share a lead. Your message will be emailed privately without revealing personal contact information publicly.'
      : post.postType === 'can_help'
        ? 'Reach out directly regarding this offer of support. DCVC delivers your reply via private email relay.'
        : 'Ask a question or connect with the organizer through our private email relay.';

  return (
    <div className="w-full max-w-full overflow-x-clip pt-8 md:pt-12 pb-24 bg-transparent text-slate-800 font-sans">
      <div className="container-clean max-w-6xl space-y-8">
        {/* Top Breadcrumb + Copy Link */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/community-exchange"
            className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 hover:text-[#5A1E65] bg-white px-4 py-2 rounded-full border border-slate-200 hover:border-purple-300 shadow-2xs transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Community Exchange</span>
          </Link>

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-[#5A1E65] bg-white px-4 py-2 rounded-full border border-slate-200 hover:border-purple-300 shadow-2xs transition-colors cursor-pointer"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Link Copied!' : 'Copy Post Link'}</span>
          </button>
        </div>

        {/* Two-Column Detail View */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Post Card */}
          <article className={`lg:col-span-7 bg-white rounded-3xl border border-slate-200 border-t-4 ${typeMeta.cardAccentClass} shadow-sm overflow-hidden`}>
            {post.imageUrl && (
              <div className="relative w-full aspect-[16/10] bg-slate-900 flex items-center justify-center overflow-hidden">
                <img
                  src={post.imageUrl}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover blur-xl opacity-35 scale-125 pointer-events-none"
                />
                <img
                  src={post.imageUrl}
                  alt={post.title}
                  className="relative z-[1] w-full h-full object-contain"
                />
              </div>
            )}

            <div className="p-6 sm:p-9 space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black border ${typeMeta.badgeClass}`}>
                  <TypeIcon className="w-3.5 h-3.5" />
                  <span>{typeMeta.label}</span>
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200">
                  {post.category}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Moderator Approved</span>
                </span>
              </div>

              <div className="space-y-3">
                <h1 className="font-display text-2xl sm:text-4xl font-black text-slate-950 tracking-tight leading-tight break-words">
                  {post.title}
                </h1>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-slate-600 font-semibold">
                  <span>
                    Posted by <strong className="text-slate-950">{post.authorName || 'Community Member'}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#5A1E65]" />
                    <span>{formatExchangeDate(post.createdAt)}</span>
                  </span>
                  {post.location && (
                    <span className="inline-flex items-center gap-1.5 text-amber-900">
                      <MapPin className="w-4 h-4 text-amber-600" />
                      <span>{post.location}</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-2.5">
                  Details
                </h2>
                <div className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line break-words">
                  {post.description}
                </div>
              </div>

              {/* Preferred Contact Info Box (Strict Privacy Preserved) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-purple-50/70 border border-purple-200 space-y-2">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#5A1E65]">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Preferred Contact Method</span>
                </div>
                <p className="text-sm font-bold text-slate-900">
                  {contactMeta.publicSummary}
                </p>
                {post.contactNotes && (
                  <p className="text-xs sm:text-sm text-slate-700">
                    <strong>Note from author:</strong> {post.contactNotes}
                  </p>
                )}
                <p className="text-[11px] text-slate-600 pt-1">
                  To protect community members’ privacy, personal email addresses and phone numbers are never shown publicly. Use the response form to connect safely via email relay.
                </p>
              </div>
            </div>
          </article>

          {/* Right Column: Private Email Relay Response Form */}
          <aside className="lg:col-span-5 bg-white rounded-3xl border-2 border-purple-200 shadow-lg p-6 sm:p-8 space-y-5">
            <div className="space-y-2 border-b border-slate-100 pb-4">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-50 text-[#5A1E65] text-[11px] font-black uppercase tracking-wider border border-purple-200">
                <Mail className="w-3.5 h-3.5" />
                <span>Private Email Relay</span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-black text-slate-950">
                {responseHeading}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {responseSubtext}
              </p>
            </div>

            {replyStatus === 'success' ? (
              <div className="py-6 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-display text-xl font-black text-slate-950">
                    Message Relayed!
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {replyNotice}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setReplyStatus('idle');
                    setReplyNotice('');
                    setReplyForm((prev) => ({ ...prev, message: '' }));
                  }}
                  className="px-5 py-2 rounded-full bg-purple-50 hover:bg-purple-100 text-[#5A1E65] text-xs font-extrabold cursor-pointer"
                >
                  Send Another Follow-Up
                </button>
              </div>
            ) : (
              <form onSubmit={handleRespondSubmit} className="space-y-4">
                {replyStatus === 'error' && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-bold flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{replyNotice}</span>
                  </div>
                )}

                <div>
                  <label htmlFor="resp-name" className="block text-xs font-bold text-slate-700 mb-1">
                    Your Name *
                  </label>
                  <input
                    id="resp-name"
                    type="text"
                    required
                    maxLength={100}
                    value={replyForm.name}
                    onChange={(e) => setReplyForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Preferred name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                </div>

                <div>
                  <label htmlFor="resp-email" className="block text-xs font-bold text-slate-700 mb-1">
                    Your Email * <span className="font-normal text-slate-500">(Shared only with post author)</span>
                  </label>
                  <input
                    id="resp-email"
                    type="email"
                    required
                    value={replyForm.email}
                    onChange={(e) => setReplyForm((prev) => ({ ...prev, email: e.target.value }))}
                    placeholder="you@example.org"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                </div>

                <div>
                  <label htmlFor="resp-phone" className="block text-xs font-bold text-slate-700 mb-1">
                    Your Phone (Optional — only shared privately with author)
                  </label>
                  <input
                    id="resp-phone"
                    type="tel"
                    maxLength={30}
                    value={replyForm.phone}
                    onChange={(e) => setReplyForm((prev) => ({ ...prev, phone: e.target.value }))}
                    placeholder="(805) 555-0199"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                </div>

                <div>
                  <label htmlFor="resp-message" className="block text-xs font-bold text-slate-700 mb-1">
                    Your Message / How You Can Help *
                  </label>
                  <textarea
                    id="resp-message"
                    required
                    rows={4}
                    maxLength={3000}
                    value={replyForm.message}
                    onChange={(e) => setReplyForm((prev) => ({ ...prev, message: e.target.value }))}
                    placeholder="Introduce yourself and share how you'd like to help or connect..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                </div>

                <TurnstileWidget
                  onVerify={(token) => setReplyForm((prev) => ({ ...prev, turnstileToken: token }))}
                  onExpire={() => setReplyForm((prev) => ({ ...prev, turnstileToken: '' }))}
                />

                <button
                  type="submit"
                  disabled={replyStatus === 'loading'}
                  className="w-full py-3 px-5 rounded-xl bg-[#5A1E65] hover:bg-purple-900 text-white text-xs sm:text-sm font-black shadow-md inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {replyStatus === 'loading' ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Sending Privately...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Send Private Response</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
