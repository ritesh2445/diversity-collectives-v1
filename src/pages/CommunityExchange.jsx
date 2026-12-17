import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  PlusCircle,
  MapPin,
  ShieldCheck,
  ArrowRight,
  HelpCircle,
  HandHeart,
  Megaphone,
  Upload,
  Crop,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  Lock,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Mail,
  Users
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { usePageMeta } from '../utils/seo';
import { useScrollLock } from '../utils/scrollLock';
import {
  fetchCommunityExchangePosts,
  submitCommunityExchangePost
} from '../services/api';
import {
  COMMUNITY_EXCHANGE_POST_TYPES,
  COMMUNITY_EXCHANGE_CATEGORIES,
  COMMUNITY_EXCHANGE_CONTACT_METHODS,
  getExchangePostTypeMeta,
  getExchangeContactMethodMeta,
  buildExchangeCategoriesList,
  formatExchangeDate
} from '../utils/communityExchange';
import { optimizeImageFile } from '../admin/services/imageService';
import ImageCropperModal from '../admin/components/ImageCropperModal.jsx';
import TurnstileWidget from '../components/TurnstileWidget';

const POST_TYPE_ICONS = {
  need_help: HelpCircle,
  can_help: HandHeart,
  notice: Megaphone
};

const EMPTY_FORM = {
  postType: 'need_help',
  title: '',
  category: COMMUNITY_EXCHANGE_CATEGORIES[0],
  customCategory: '',
  description: '',
  location: '',
  imageUrl: '',
  authorName: '',
  preferredContactMethod: 'email_relay',
  contactEmail: '',
  contactPhone: '',
  contactNotes: '',
  guidelinesConsent: false,
  turnstileToken: ''
};

export default function CommunityExchange() {
  usePageMeta({
    title: 'Community Exchange — Mutual Aid, Support & Local Notices',
    description: 'Ask for support, offer local assistance, and share trusted Ventura County opportunities through Diversity Collective Community Exchange.',
    canonicalPath: '/community-exchange'
  });

  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState(['All', ...COMMUNITY_EXCHANGE_CATEGORIES]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [selectedType, setSelectedType] = useState('all'); // 'all' | 'need_help' | 'can_help' | 'notice'
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Submission Modal state
  const [showPostModal, setShowPostModal] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [submitStatus, setSubmitStatus] = useState('idle'); // 'idle' | 'loading' | 'success' | 'error'
  const [submitMessage, setSubmitMessage] = useState('');
  const [imageUploading, setImageUploading] = useState(false);
  const [cropSrc, setCropSrc] = useState('');
  const fileInputRef = useRef(null);

  useScrollLock(showPostModal && !cropSrc);

  // Debounce search query cleanly
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
      setCurrentPage(1);
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const res = await fetchCommunityExchangePosts({
        category: selectedCategory,
        postType: selectedType,
        q: debouncedQuery,
        page: currentPage,
        limit: 12
      });
      const nextPosts = Array.isArray(res.posts) ? res.posts : [];
      setPosts(nextPosts);
      setTotalPages(Math.max(1, Number(res.totalPages) || 1));
      setTotalCount(Number(res.total) || nextPosts.length);
      const discovered = buildExchangeCategoriesList(
        nextPosts.concat((res.categories || []).map((c) => ({ category: c }))),
        { includeAll: true }
      );
      setCategories(discovered);
    } catch (err) {
      setFetchError(err?.message || 'Unable to load Community Exchange posts right now.');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, selectedType, debouncedQuery, currentPage]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadPosts();
    }, 0);
    return () => clearTimeout(t);
  }, [loadPosts]);

  useEffect(() => {
    if (!showPostModal) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !cropSrc) {
        setShowPostModal(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [showPostModal, cropSrc]);

  const openPostModal = (presetType = 'need_help') => {
    setSubmitStatus('idle');
    setSubmitMessage('');
    setFormData({ ...EMPTY_FORM, postType: presetType });
    setShowPostModal(true);
  };

  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageUploading(true);
    setSubmitMessage('');
    try {
      const res = await optimizeImageFile(file, { maxWidth: 1200, maxHeight: 750, quality: 0.85 });
      const dataUrl = typeof res === 'string' ? res : (res?.dataUrl || res?.url || '');
      if (dataUrl) {
        setFormData((prev) => ({ ...prev, imageUrl: dataUrl }));
      }
    } catch {
      setSubmitStatus('error');
      setSubmitMessage('Could not process the selected image. Please try a JPG, PNG, or WebP photo.');
    } finally {
      setImageUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmitPost = async (e) => {
    e.preventDefault();
    if (submitStatus === 'loading') return;

    const resolvedCategory = formData.category === 'Other' && formData.customCategory.trim()
      ? formData.customCategory.trim()
      : formData.category;

    if (!formData.title.trim() || formData.title.trim().length < 3) {
      setSubmitStatus('error');
      setSubmitMessage('Please enter a post title (at least 3 characters).');
      return;
    }
    if (!formData.description.trim() || formData.description.trim().length < 15) {
      setSubmitStatus('error');
      setSubmitMessage('Please enter a description of at least 15 characters so neighbors understand how to connect.');
      return;
    }
    if (!formData.authorName.trim()) {
      setSubmitStatus('error');
      setSubmitMessage('Please enter your display name or organization name.');
      return;
    }
    if (!formData.contactEmail.trim() || !formData.contactEmail.includes('@')) {
      setSubmitStatus('error');
      setSubmitMessage('Please provide a valid private email address.');
      return;
    }
    if (formData.preferredContactMethod === 'phone_relay' && !formData.contactPhone.trim()) {
      setSubmitStatus('error');
      setSubmitMessage('Please enter a private phone number when selecting Phone Relay (it will never be shown publicly).');
      return;
    }
    if (!formData.guidelinesConsent) {
      setSubmitStatus('error');
      setSubmitMessage('Please confirm that your post follows DCVC community guidelines.');
      return;
    }

    setSubmitStatus('loading');
    setSubmitMessage('');

    const res = await submitCommunityExchangePost({
      postType: formData.postType,
      title: formData.title.trim(),
      category: resolvedCategory,
      description: formData.description.trim(),
      location: formData.location.trim(),
      imageUrl: formData.imageUrl,
      authorName: formData.authorName.trim(),
      preferredContactMethod: formData.preferredContactMethod,
      contactEmail: formData.contactEmail.trim().toLowerCase(),
      contactPhone: formData.contactPhone.trim(),
      contactNotes: formData.contactNotes.trim(),
      turnstileToken: formData.turnstileToken
    });

    if (res.success) {
      setSubmitStatus('success');
      setSubmitMessage(
        res.message ||
          'Thank you! Your post has been submitted and awaits DCVC moderator approval before appearing on the Community Exchange.'
      );
      try {
        confetti({
          particleCount: 55,
          spread: 65,
          origin: { y: 0.6 },
          colors: ['#5A1E65', '#10B981', '#F59E0B', '#EC4899']
        });
      } catch {}
    } else {
      setSubmitStatus('error');
      setSubmitMessage(res.error || 'Unable to submit your post right now. Please try again.');
    }
  };

  const resetFilters = () => {
    setSelectedType('all');
    setSelectedCategory('All');
    setSearchQuery('');
    setDebouncedQuery('');
    setCurrentPage(1);
  };

  const hasActiveFilters = selectedType !== 'all' || selectedCategory !== 'All' || debouncedQuery !== '';

  const pageHeaderCopy = useMemo(() => {
    return {
      eyebrow: 'PRACTICAL NEIGHBOR SUPPORT & LOCAL NOTICES',
      headline: 'Community Exchange',
      subtitle:
        'A welcoming bulletin board for Ventura County neighbors to request help, offer support, and share trusted local opportunities.'
    };
  }, []);

  return (
    <div className="w-full max-w-full overflow-x-clip pt-8 md:pt-14 pb-20 bg-transparent text-slate-800 font-sans">
      {/* Hero Header Section */}
      <section className="container-clean pb-12 border-b border-purple-200/60 relative overflow-hidden">
        <div
          className="absolute -top-24 -right-12 w-96 h-96 rounded-full bg-gradient-to-tr from-purple-300/30 via-rose-200/25 to-amber-200/30 blur-3xl pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-24 left-1/4 w-80 h-80 rounded-full bg-teal-200/25 blur-3xl pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-3xl flex flex-col gap-4">
            <span className="glass-pill text-xs font-bold text-[#5A1E65] bg-purple-50 border-purple-200/90 shadow-xs w-fit">
              {pageHeaderCopy.eyebrow}
            </span>
            <h1 className="font-display text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-slate-950 leading-[1.05]">
              {pageHeaderCopy.headline}{' '}
              <span className="font-serif italic font-normal text-[#5A1E65]">Board.</span>
            </h1>
            <p className="font-serif italic text-lg sm:text-xl md:text-2xl text-slate-700 leading-relaxed pt-1">
              {pageHeaderCopy.subtitle}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <button
              type="button"
              id="exchange-open-post-modal-btn"
              onClick={() => openPostModal('need_help')}
              className="px-6 py-3.5 rounded-full bg-gradient-to-r from-[#5A1E65] via-purple-700 to-rose-600 text-white font-black text-sm shadow-lg shadow-purple-500/25 hover:brightness-105 hover:-translate-y-0.5 transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span>Post to Community Exchange</span>
            </button>
            <Link
              to="/community"
              className="px-5 py-3.5 rounded-full bg-white hover:bg-purple-50 border-2 border-purple-200 !text-[#5A1E65] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-2xs transition-colors"
            >
              <Users className="w-4 h-4 shrink-0 !text-[#5A1E65]" />
              <span>Peer Support Groups</span>
            </Link>
          </div>
        </div>

        {/* Interactive Post Type Cards (Quick filter & clear explanation of purpose) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-10 relative z-10">
          {COMMUNITY_EXCHANGE_POST_TYPES.map((pt) => {
            const Icon = POST_TYPE_ICONS[pt.id] || Megaphone;
            const isSelected = selectedType === pt.id;
            return (
              <div
                key={pt.id}
                className={`rounded-3xl bg-white/95 backdrop-blur-sm border-2 border-t-4 ${pt.cardAccentClass} p-5 shadow-xs transition-all flex flex-col justify-between gap-4 ${
                  isSelected ? 'border-slate-900 shadow-lg ring-2 ring-purple-300/60' : 'border-slate-200/90 hover:border-purple-300'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black border ${pt.badgeClass}`}>
                      <Icon className="w-3.5 h-3.5" />
                      <span>{pt.label}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => openPostModal(pt.id)}
                      className="text-[11px] font-extrabold text-[#5A1E65] hover:underline cursor-pointer"
                    >
                      + Create Post
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
                    {pt.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedType(isSelected ? 'all' : pt.id);
                    setCurrentPage(1);
                  }}
                  className={`w-full py-2 px-3 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-slate-950 text-white'
                      : 'bg-slate-100 hover:bg-purple-50 text-slate-800 hover:text-[#5A1E65]'
                  }`}
                >
                  {isSelected ? `Showing "${pt.label}" (Clear Filter)` : `Browse "${pt.label}" Posts`}
                </button>
              </div>
            );
          })}
        </div>

        {/* Privacy & Moderation Promise Banner */}
        <div className="mt-6 p-4 rounded-2xl bg-gradient-to-r from-emerald-50/90 via-purple-50/80 to-amber-50/90 border border-purple-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0 shadow-2xs">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <p className="text-xs sm:text-sm text-slate-700 font-medium leading-snug">
              <strong className="text-slate-950">Moderated &amp; Privacy-First:</strong> Every post is reviewed by DCVC staff before appearing here. Personal emails and phone numbers are <strong className="text-[#5A1E65]">never exposed publicly</strong>—replies are delivered securely via private email relay.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-bold text-slate-700 shrink-0 self-start sm:self-center">
            <Lock className="w-3 h-3 text-emerald-700" />
            <span>No Public Contact Leaks</span>
          </span>
        </div>
      </section>

      {/* Search, Type & Category Filter Controls */}
      <section className="container-clean pt-10 pb-6">
        <div className="bg-white/95 rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Search Box */}
            <div className="relative flex-1 max-w-xl">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search roommate leads, job fairs, assistance offers, location..."
                aria-label="Search Community Exchange posts"
                className="w-full pl-11 pr-10 py-3 text-sm bg-slate-50 rounded-2xl border border-slate-200 focus:border-[#5A1E65] focus:bg-white focus:ring-2 focus:ring-purple-200/70 outline-none transition-all font-medium"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setDebouncedQuery('');
                  }}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Post Type Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all', label: 'All Types' },
                ...COMMUNITY_EXCHANGE_POST_TYPES.map((t) => ({ id: t.id, label: t.label }))
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setSelectedType(t.id);
                    setCurrentPage(1);
                  }}
                  className={`px-3.5 py-2 rounded-full text-xs font-extrabold border-2 transition-all cursor-pointer ${
                    selectedType === t.id
                      ? 'bg-[#5A1E65] text-white border-[#5A1E65] shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-purple-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Category Filter Bar */}
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 mr-1">
              Category:
            </span>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-slate-950 text-white border-purple-500 shadow-2xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-purple-50 hover:border-purple-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Posts Feed (Practical Bulletin Grid — Strictly Not Social Media) */}
      <section className="container-clean py-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6 px-1">
          <p className="text-xs sm:text-sm font-bold text-slate-600">
            {loading
              ? 'Loading approved Community Exchange posts...'
              : `${totalCount} ${totalCount === 1 ? 'post' : 'posts'} currently live on the board`}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-extrabold text-[#5A1E65] hover:underline cursor-pointer"
            >
              Reset all filters
            </button>
          )}
        </div>

        {fetchError ? (
          <div className="p-8 rounded-3xl bg-rose-50 border border-rose-200 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
            <p className="text-sm font-bold text-rose-900">{fetchError}</p>
            <button
              type="button"
              onClick={loadPosts}
              className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="rounded-3xl bg-white border border-slate-200 p-6 h-72 animate-pulse flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="h-5 w-28 bg-slate-200 rounded-full" />
                  <div className="h-6 w-3/4 bg-slate-200 rounded-xl" />
                  <div className="h-16 w-full bg-slate-100 rounded-xl" />
                </div>
                <div className="h-10 w-full bg-slate-100 rounded-xl" />
              </div>
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="p-10 sm:p-14 rounded-3xl bg-white/95 border-2 border-dashed border-purple-200 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-purple-100 text-[#5A1E65] flex items-center justify-center mx-auto">
              <HandHeart className="w-7 h-7" />
            </div>
            <div className="space-y-2 max-w-lg mx-auto">
              <h2 className="font-display text-2xl font-extrabold text-slate-950">
                {hasActiveFilters
                  ? 'No Community Exchange posts match these filters'
                  : 'Welcome to the DCVC Community Exchange'}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {hasActiveFilters
                  ? 'Try broadening your category or keyword search, or reset filters to see all approved neighborhood posts.'
                  : 'Looking for a roommate, sharing a local job fair, offering a skill, or requesting a recommendation? Submit a post to share it with the Ventura County community once approved by our team.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-5 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
              <button
                type="button"
                onClick={() => openPostModal('need_help')}
                className="px-6 py-2.5 rounded-full bg-[#5A1E65] hover:bg-purple-900 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Submit a Post</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {posts.map((post) => {
                const typeMeta = getExchangePostTypeMeta(post.postType);
                const TypeIcon = POST_TYPE_ICONS[typeMeta.id] || Megaphone;
                const contactMeta = getExchangeContactMethodMeta(post.preferredContactMethod);
                const detailHref = `/community-exchange/${encodeURIComponent(post.slug || post.id)}`;

                return (
                  <article
                    key={post.id}
                    className={`bg-white rounded-3xl border border-slate-200/90 border-t-4 ${typeMeta.cardAccentClass} hover:border-purple-300 shadow-xs hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 flex flex-col overflow-hidden group`}
                  >
                    {post.imageUrl && (
                      <Link
                        to={detailHref}
                        className="relative w-full aspect-[16/10] bg-slate-900 overflow-hidden shrink-0 flex items-center justify-center"
                      >
                        <img
                          src={post.imageUrl}
                          alt=""
                          aria-hidden="true"
                          className="absolute inset-0 w-full h-full object-cover blur-xl opacity-35 scale-125 pointer-events-none"
                        />
                        <img
                          src={post.imageUrl}
                          alt={post.title}
                          className="relative z-[1] w-full h-full object-contain group-hover:scale-103 transition-transform duration-300"
                        />
                      </Link>
                    )}

                    <div className="p-6 flex flex-col flex-1 gap-3.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black border ${typeMeta.softBadgeClass}`}>
                          <TypeIcon className="w-3 h-3 shrink-0" />
                          <span>{typeMeta.label}</span>
                        </span>
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                          {post.category}
                        </span>
                      </div>

                      <Link to={detailHref} className="group/title block min-w-0">
                        <h2 className="font-display text-xl font-black text-slate-950 group-hover/title:text-[#5A1E65] transition-colors leading-snug line-clamp-2 break-words">
                          {post.title}
                        </h2>
                      </Link>

                      <p className="text-sm text-slate-600 leading-relaxed line-clamp-3 break-words">
                        {post.description}
                      </p>

                      <div className="mt-auto pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-slate-800 truncate">
                            Posted by {post.authorName || 'Community Member'}
                          </span>
                          <span className="text-[11px] text-slate-500 font-medium shrink-0">
                            {formatExchangeDate(post.createdAt)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {post.location && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-semibold">
                              <MapPin className="w-3 h-3 shrink-0 text-amber-700" />
                              <span className="truncate max-w-[180px]">{post.location}</span>
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-[#5A1E65] border border-purple-200 text-[11px] font-semibold">
                            <Mail className="w-3 h-3 shrink-0" />
                            <span>{contactMeta.publicSummary.split(' (')[0]}</span>
                          </span>
                        </div>

                        <Link
                          to={detailHref}
                          className="mt-2 w-full py-2.5 px-4 rounded-xl bg-[#5A1E65] hover:bg-purple-900 !text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors shadow-sm"
                        >
                          <span className="!text-white">
                            {post.postType === 'need_help'
                              ? 'View Details & Offer Help'
                              : post.postType === 'can_help'
                                ? 'View Details & Connect'
                                : 'View Notice & Respond'}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 !text-white shrink-0" />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between gap-4 mt-10 px-2">
                <span className="text-xs font-bold text-slate-600">
                  Page {currentPage} of {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-purple-300 text-xs font-bold text-slate-800 inline-flex items-center gap-1 disabled:opacity-45 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-purple-300 text-xs font-bold text-slate-800 inline-flex items-center gap-1 disabled:opacity-45 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* Post Submission Modal */}
      {showPostModal && (
        <div
          className="fixed inset-0 z-[110] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Submit a Community Exchange Post"
          onClick={(e) => {
            if (e.target === e.currentTarget && !cropSrc) setShowPostModal(false);
          }}
        >
          <div className="bg-white w-full max-w-2xl rounded-3xl border border-purple-200 shadow-2xl max-h-[92vh] overflow-y-auto p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-[#5A1E65] block mb-1">
                  DCVC Community Exchange
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-black text-slate-950">
                  Share a Community Post
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Submissions are reviewed by DCVC staff before appearing on the public board.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPostModal(false)}
                aria-label="Close post form"
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {submitStatus === 'success' ? (
              <div className="py-8 text-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-xs">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <div className="space-y-2 max-w-md mx-auto">
                  <h3 className="font-display text-2xl font-black text-slate-950">
                    Submitted for Approval!
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{submitMessage}</p>
                </div>
                <div className="pt-3 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => openPostModal(formData.postType)}
                    className="px-5 py-2.5 rounded-full bg-purple-50 hover:bg-purple-100 text-[#5A1E65] text-xs font-extrabold cursor-pointer"
                  >
                    Submit Another Post
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPostModal(false)}
                    className="px-6 py-2.5 rounded-full bg-[#5A1E65] hover:bg-purple-900 text-white text-xs font-black cursor-pointer"
                  >
                    Back to Board
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitPost} className="space-y-5">
                {submitStatus === 'error' && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-bold flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{submitMessage}</span>
                  </div>
                )}

                {/* Step 1: Post Type Selector */}
                <div className="space-y-2">
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-700">
                    Post Type *
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {COMMUNITY_EXCHANGE_POST_TYPES.map((pt) => {
                      const Icon = POST_TYPE_ICONS[pt.id] || Megaphone;
                      const active = formData.postType === pt.id;
                      return (
                        <button
                          key={pt.id}
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, postType: pt.id }))}
                          className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col gap-1 ${
                            active
                              ? pt.ringClass
                              : 'border-slate-200 bg-white hover:border-purple-200'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-extrabold text-xs text-slate-950">
                            <Icon className="w-4 h-4 shrink-0 text-[#5A1E65]" />
                            <span>{pt.label}</span>
                          </div>
                          <span className="text-[11px] text-slate-600 leading-snug">
                            {pt.shortLabel === 'Need Help'
                              ? 'Request support or roommate'
                              : pt.shortLabel === 'Can Help'
                                ? 'Offer services or resources'
                                : 'Share local jobs or news'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Title & Category */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label htmlFor="exch-title" className="block text-xs font-bold text-slate-700 mb-1">
                      Post Title *
                    </label>
                    <input
                      id="exch-title"
                      type="text"
                      required
                      maxLength={160}
                      value={formData.title}
                      onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                      placeholder="e.g. Seeking LGBTQ+ friendly roommate in Ventura starting next month"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-400"
                    />
                  </div>

                  <div>
                    <label htmlFor="exch-category" className="block text-xs font-bold text-slate-700 mb-1">
                      Category *
                    </label>
                    <select
                      id="exch-category"
                      value={formData.category}
                      onChange={(e) => setFormData((prev) => ({ ...prev, category: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                    >
                      {COMMUNITY_EXCHANGE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="exch-location" className="block text-xs font-bold text-slate-700 mb-1">
                      Location (Optional)
                    </label>
                    <input
                      id="exch-location"
                      type="text"
                      maxLength={120}
                      value={formData.location}
                      onChange={(e) => setFormData((prev) => ({ ...prev, location: e.target.value }))}
                      placeholder="e.g. Ventura, Oxnard, Remote"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-400"
                    />
                  </div>
                </div>

                {formData.category === 'Other' && (
                  <div>
                    <label htmlFor="exch-custom-cat" className="block text-xs font-bold text-slate-700 mb-1">
                      Specify Category (Optional)
                    </label>
                    <input
                      id="exch-custom-cat"
                      type="text"
                      maxLength={60}
                      value={formData.customCategory}
                      onChange={(e) => setFormData((prev) => ({ ...prev, customCategory: e.target.value }))}
                      placeholder="e.g. Transportation & Carpooling"
                      className="w-full px-4 py-2.5 rounded-xl border border-purple-300 bg-purple-50/40 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-400"
                    />
                  </div>
                )}

                {/* Description */}
                <div>
                  <label htmlFor="exch-description" className="block text-xs font-bold text-slate-700 mb-1">
                    Description *
                  </label>
                  <textarea
                    id="exch-description"
                    required
                    rows={4}
                    maxLength={5000}
                    value={formData.description}
                    onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Share helpful details, timing, or what you're looking for. Please avoid writing private phone numbers or emails directly in the public description — we protect your contact details below."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                </div>

                {/* Optional Image Upload */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-extrabold text-slate-900 block">
                        Optional Image or Flyer
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Upload a helpful photo, job fair flyer, or item picture (JPG, PNG, WebP).
                      </span>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageSelect}
                    />
                    <button
                      type="button"
                      disabled={imageUploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-purple-50 text-[#5A1E65] border border-purple-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{imageUploading ? 'Optimizing...' : formData.imageUrl ? 'Replace Image' : 'Upload Image'}</span>
                    </button>
                  </div>

                  {formData.imageUrl && (
                    <div className="relative aspect-[16/9] max-h-52 rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
                      <img src={formData.imageUrl} alt="Upload preview" className="w-full h-full object-contain" />
                      <div className="absolute top-2 right-2 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCropSrc(formData.imageUrl)}
                          className="px-2.5 py-1.5 rounded-lg bg-white/95 text-[#5A1E65] text-xs font-bold inline-flex items-center gap-1 shadow-xs cursor-pointer"
                        >
                          <Crop className="w-3 h-3" />
                          <span>Crop</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, imageUrl: '' }))}
                          className="p-1.5 rounded-lg bg-rose-600 text-white shadow-xs cursor-pointer"
                          aria-label="Remove uploaded image"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Author Display Name & Privacy-Protected Contact Details */}
                <div className="p-4 sm:p-5 rounded-2xl bg-purple-50/60 border border-purple-200 space-y-4">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#5A1E65]">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Contact Preferences (Private Info Protected)</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label htmlFor="exch-author" className="block text-xs font-bold text-slate-700 mb-1">
                        Display Name / Organization *
                      </label>
                      <input
                        id="exch-author"
                        type="text"
                        required
                        maxLength={100}
                        value={formData.authorName}
                        onChange={(e) => setFormData((prev) => ({ ...prev, authorName: e.target.value }))}
                        placeholder="e.g. Sam T. (Publicly shown)"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-400"
                      />
                    </div>

                    <div>
                      <label htmlFor="exch-contact-method" className="block text-xs font-bold text-slate-700 mb-1">
                        Preferred Contact Method *
                      </label>
                      <select
                        id="exch-contact-method"
                        value={formData.preferredContactMethod}
                        onChange={(e) => setFormData((prev) => ({ ...prev, preferredContactMethod: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-purple-400"
                      >
                        {COMMUNITY_EXCHANGE_CONTACT_METHODS.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="exch-email" className="block text-xs font-bold text-slate-700 mb-1">
                        Private Email Address * <span className="font-normal text-slate-500">(Never shown publicly)</span>
                      </label>
                      <input
                        id="exch-email"
                        type="email"
                        required
                        value={formData.contactEmail}
                        onChange={(e) => setFormData((prev) => ({ ...prev, contactEmail: e.target.value }))}
                        placeholder="you@example.org"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-400"
                      />
                    </div>

                    <div>
                      <label htmlFor="exch-phone" className="block text-xs font-bold text-slate-700 mb-1">
                        Private Phone {formData.preferredContactMethod === 'phone_relay' ? '*' : '(Optional)'}{' '}
                        <span className="font-normal text-slate-500">(Never shown publicly)</span>
                      </label>
                      <input
                        id="exch-phone"
                        type="tel"
                        required={formData.preferredContactMethod === 'phone_relay'}
                        value={formData.contactPhone}
                        onChange={(e) => setFormData((prev) => ({ ...prev, contactPhone: e.target.value }))}
                        placeholder="(805) 555-0140"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="exch-contact-notes" className="block text-xs font-bold text-slate-700 mb-1">
                      Availability / Contact Timing Note (Optional, Public)
                    </label>
                    <input
                      id="exch-contact-notes"
                      type="text"
                      maxLength={220}
                      value={formData.contactNotes}
                      onChange={(e) => setFormData((prev) => ({ ...prev, contactNotes: e.target.value }))}
                      placeholder="e.g. Best reached weekday evenings after 5 PM or at the Saturday meetup"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-purple-400"
                    />
                  </div>
                </div>

                {/* Community Safety Guidelines Consent */}
                <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={Boolean(formData.guidelinesConsent)}
                    onChange={(e) => setFormData((prev) => ({ ...prev, guidelinesConsent: e.target.checked }))}
                    className="mt-1 w-4 h-4 text-[#5A1E65] rounded border-slate-300 focus:ring-[#5A1E65]"
                  />
                  <span className="text-xs text-slate-700 leading-relaxed">
                    I agree to follow Diversity Collective’s respectful, LGBTQ+ affirming community standards and understand my post will be reviewed by moderators before appearing publicly.
                  </span>
                </label>

                <TurnstileWidget
                  onVerify={(token) => setFormData((prev) => ({ ...prev, turnstileToken: token }))}
                  onExpire={() => setFormData((prev) => ({ ...prev, turnstileToken: '' }))}
                />

                <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowPostModal(false)}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitStatus === 'loading'}
                    className="px-6 py-2.5 rounded-xl bg-[#5A1E65] hover:bg-purple-900 text-white text-xs font-black shadow-md inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {submitStatus === 'loading' ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Submitting for Review...</span>
                      </>
                    ) : (
                      <>
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>Submit Post for Approval</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {cropSrc && (
        <ImageCropperModal
          imageSrc={cropSrc}
          initialAspect="original"
          onApply={async (croppedFile, previewUrl) => {
            setCropSrc('');
            try {
              const res = await optimizeImageFile(croppedFile || previewUrl, { maxWidth: 1200, maxHeight: 750, quality: 0.88 });
              const nextUrl = typeof res === 'string' ? res : (res?.dataUrl || res?.url || previewUrl);
              if (nextUrl) setFormData((prev) => ({ ...prev, imageUrl: nextUrl }));
            } catch {
              if (previewUrl) setFormData((prev) => ({ ...prev, imageUrl: previewUrl }));
            }
          }}
          onCancel={() => setCropSrc('')}
        />
      )}
    </div>
  );
}
