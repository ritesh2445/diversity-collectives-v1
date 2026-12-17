import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Search,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Archive,
  Edit,
  Trash2,
  Plus,
  ExternalLink,
  Mail,
  Phone,
  MapPin,
  X,
  AlertCircle,
  MessageSquare,
  Upload,
  Crop,
  RotateCcw,
  HandHeart
} from 'lucide-react';
import {
  COMMUNITY_EXCHANGE_POST_TYPES,
  COMMUNITY_EXCHANGE_CATEGORIES,
  COMMUNITY_EXCHANGE_CONTACT_METHODS,
  COMMUNITY_EXCHANGE_STATUSES,
  getExchangePostTypeMeta,
  getExchangeContactMethodMeta,
  formatExchangeDate
} from '../../utils/communityExchange';
import { optimizeImageFile } from '../services/imageService';
import ImageCropperModal from './ImageCropperModal.jsx';
import { useScrollLock } from '../../utils/scrollLock';

const API_BASE_URL =
  typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol)
    ? '/api'
    : 'https://dcvc-api.diversity-collective-vc.workers.dev/api';

const EMPTY_ADMIN_FORM = {
  id: null,
  postType: 'notice',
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
  status: 'approved',
  adminNotes: '',
  notifyAuthor: true
};

export default function CommunityExchangeManager({
  buildAuthHeaders,
  user = null,
  onPendingCountChange = null
}) {
  const isReadOnly = user?.role === 'read_only';
  const [posts, setPosts] = useState([]);
  const [counts, setCounts] = useState({ all: 0, pending: 0, approved: 0, rejected: 0, archived: 0 });
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'approved' | 'archived' | 'rejected'
  const [typeFilter, setTypeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState(null);
  const [busyId, setBusyId] = useState(null);

  // Create / Edit Modal state
  const [showEditorModal, setShowEditorModal] = useState(false);
  const [formData, setFormData] = useState(EMPTY_ADMIN_FORM);
  const [saving, setSaving] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [cropSrc, setCropSrc] = useState('');
  const fileInputRef = useRef(null);

  // Responses inspection modal
  const [responsesModalPost, setResponsesModalPost] = useState(null);
  const [responsesList, setResponsesList] = useState([]);
  const [responsesLoading, setResponsesLoading] = useState(false);

  useScrollLock((showEditorModal || Boolean(responsesModalPost)) && !cropSrc);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter && statusFilter !== 'all') params.set('status', statusFilter);
      if (typeFilter && typeFilter !== 'all') params.set('type', typeFilter);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());

      const res = await fetch(`${API_BASE_URL}/admin/community-exchange?${params.toString()}`, {
        method: 'GET',
        credentials: 'include',
        headers: buildAuthHeaders()
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        setPosts(Array.isArray(json.posts) ? json.posts : []);
        const nextCounts = json.counts || { all: 0, pending: 0, approved: 0, rejected: 0, archived: 0 };
        setCounts(nextCounts);
        if (typeof onPendingCountChange === 'function') {
          onPendingCountChange(Number(nextCounts.pending || 0));
        }
      } else {
        setFeedbackMsg({ type: 'error', text: json.error || 'Could not load Community Exchange posts.' });
      }
    } catch {
      setFeedbackMsg({ type: 'error', text: 'Network error loading Community Exchange posts.' });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter, searchQuery, buildAuthHeaders, onPendingCountChange]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchPosts();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchPosts]);

  const handleModerate = async (post, nextStatus) => {
    if (isReadOnly || !post?.id) return;
    let rejectionNote = post.adminNotes || '';
    if (nextStatus === 'rejected') {
      const prompted = window.prompt(
        `Optional moderator note for "${post.title}" (included in author notification if provided):`,
        post.adminNotes || ''
      );
      if (prompted === null) return; // Cancelled prompt
      rejectionNote = prompted;
    }

    setBusyId(post.id);
    setFeedbackMsg(null);
    try {
      const res = await fetch(`${API_BASE_URL}/admin/community-exchange/${encodeURIComponent(post.id)}/moderate`, {
        method: 'POST',
        credentials: 'include',
        headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          status: nextStatus,
          adminNotes: rejectionNote,
          notifyAuthor: nextStatus === 'approved' || nextStatus === 'rejected'
        })
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        setFeedbackMsg({
          type: 'success',
          text: `Post "${post.title}" marked as ${nextStatus}.`
        });
        await fetchPosts();
      } else {
        setFeedbackMsg({ type: 'error', text: json.error || `Failed to mark post as ${nextStatus}.` });
      }
    } catch {
      setFeedbackMsg({ type: 'error', text: 'Network error updating post moderation status.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (post) => {
    if (isReadOnly || !post?.id) return;
    if (!window.confirm(`Permanently delete Community Exchange post "${post.title}" and all its responses? This cannot be undone.`)) {
      return;
    }
    setBusyId(post.id);
    setFeedbackMsg(null);
    try {
      const res = await fetch(`${API_BASE_URL}/admin/community-exchange/${encodeURIComponent(post.id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: buildAuthHeaders()
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        setFeedbackMsg({ type: 'success', text: `Deleted "${post.title}".` });
        await fetchPosts();
      } else {
        setFeedbackMsg({ type: 'error', text: json.error || 'Could not delete post.' });
      }
    } catch {
      setFeedbackMsg({ type: 'error', text: 'Network error deleting post.' });
    } finally {
      setBusyId(null);
    }
  };

  const openCreateModal = () => {
    setFormData({
      ...EMPTY_ADMIN_FORM,
      contactEmail: user?.email || 'info@diversitycollective.org'
    });
    setShowEditorModal(true);
  };

  const openEditModal = (post) => {
    const isStandardCategory = COMMUNITY_EXCHANGE_CATEGORIES.includes(post.category);
    setFormData({
      id: post.id,
      postType: post.postType || 'notice',
      title: post.title || '',
      category: isStandardCategory ? post.category : 'Other',
      customCategory: isStandardCategory ? '' : (post.category || ''),
      description: post.description || '',
      location: post.location || '',
      imageUrl: post.imageUrl || '',
      authorName: post.authorName || '',
      preferredContactMethod: post.preferredContactMethod || 'email_relay',
      contactEmail: post.contactEmail || '',
      contactPhone: post.contactPhone || '',
      contactNotes: post.contactNotes || '',
      status: post.status || 'pending',
      adminNotes: post.adminNotes || '',
      notifyAuthor: true
    });
    setShowEditorModal(true);
  };

  const handleSaveEditor = async (e) => {
    e.preventDefault();
    if (isReadOnly || saving) return;
    setSaving(true);
    setFeedbackMsg(null);

    const resolvedCategory =
      formData.category === 'Other' && formData.customCategory.trim()
        ? formData.customCategory.trim()
        : formData.category;

    const payload = {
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
      status: formData.status,
      adminNotes: formData.adminNotes.trim(),
      notifyAuthor: Boolean(formData.notifyAuthor)
    };

    try {
      const isEdit = Boolean(formData.id);
      const endpoint = isEdit
        ? `${API_BASE_URL}/admin/community-exchange/${encodeURIComponent(formData.id)}`
        : `${API_BASE_URL}/admin/community-exchange`;
      const res = await fetch(endpoint, {
        method: isEdit ? 'PUT' : 'POST',
        credentials: 'include',
        headers: buildAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload)
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        setShowEditorModal(false);
        setFeedbackMsg({
          type: 'success',
          text: json.message || (isEdit ? 'Post updated successfully.' : 'Post created successfully.')
        });
        await fetchPosts();
      } else {
        setFeedbackMsg({ type: 'error', text: json.error || 'Could not save Community Exchange post.' });
      }
    } catch {
      setFeedbackMsg({ type: 'error', text: 'Network error saving Community Exchange post.' });
    } finally {
      setSaving(false);
    }
  };

  const openResponsesModal = async (post) => {
    setResponsesModalPost(post);
    setResponsesList([]);
    setResponsesLoading(true);
    try {
      const res = await fetch(
        `${API_BASE_URL}/admin/community-exchange/${encodeURIComponent(post.id)}/responses`,
        {
          method: 'GET',
          credentials: 'include',
          headers: buildAuthHeaders()
        }
      );
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        setResponsesList(Array.isArray(json.responses) ? json.responses : []);
      }
    } catch {} finally {
      setResponsesLoading(false);
    }
  };

  const handleAdminImageSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageUploading(true);
    try {
      const res = await optimizeImageFile(file, { maxWidth: 1200, maxHeight: 750, quality: 0.85 });
      const dataUrl = typeof res === 'string' ? res : (res?.dataUrl || res?.url || '');
      if (dataUrl) setFormData((prev) => ({ ...prev, imageUrl: dataUrl }));
    } catch {
      setFeedbackMsg({ type: 'error', text: 'Failed to optimize image file.' });
    } finally {
      setImageUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-6">
      {/* Header Row */}
      <div className="border-b border-slate-100 pb-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl sm:text-2xl font-black text-slate-950">
              Community Exchange Moderation
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-purple-100 text-[#5A1E65]">
              {counts.all} Total
            </span>
            {counts.pending > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-100 text-amber-950 border border-amber-300">
                {counts.pending} Pending Approval
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Review community support requests, offers, and local notices. All new submissions stay hidden until approved here.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/community-exchange"
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2 rounded-xl border border-slate-200 hover:border-purple-300 text-slate-700 hover:text-[#5A1E65] text-xs font-bold inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open Public Board</span>
          </a>
          {!isReadOnly && (
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-[#5A1E65] hover:bg-purple-900 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Official Post</span>
            </button>
          )}
          <button
            type="button"
            onClick={fetchPosts}
            disabled={loading}
            className="px-3 py-2 rounded-xl border border-slate-200 text-slate-600 hover:text-[#5A1E65] hover:bg-purple-50 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#5A1E65]' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedbackMsg && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-bold flex items-center justify-between gap-2 ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
              : 'bg-rose-50 text-rose-900 border border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{feedbackMsg.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackMsg(null)}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-2xl">
          {[
            { id: 'all', label: 'All Posts', count: counts.all },
            { id: 'pending', label: 'Pending Review', count: counts.pending, urgent: counts.pending > 0 },
            { id: 'approved', label: 'Approved / Live', count: counts.approved },
            { id: 'archived', label: 'Archived', count: counts.archived },
            { id: 'rejected', label: 'Rejected', count: counts.rejected }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                statusFilter === tab.id
                  ? 'bg-white text-slate-950 shadow-xs font-black'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  tab.urgent
                    ? 'bg-amber-400 text-amber-950 font-black'
                    : statusFilter === tab.id
                      ? 'bg-purple-100 text-[#5A1E65]'
                      : 'bg-slate-200 text-slate-700'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1 sm:flex-none">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, email, location..."
              className="w-full pl-9 pr-7 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400/40"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <select
            aria-label="Filter by post type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-700 cursor-pointer"
          >
            <option value="all">All Post Types</option>
            {COMMUNITY_EXCHANGE_POST_TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Posts List */}
      {loading && posts.length === 0 ? (
        <div className="py-16 text-center text-slate-500 text-xs font-bold">
          Loading Community Exchange queue...
        </div>
      ) : posts.length === 0 ? (
        <div className="py-12 text-center bg-slate-50/70 rounded-2xl border border-dashed border-slate-200 space-y-3">
          <HandHeart className="w-10 h-10 text-purple-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700">
            No Community Exchange posts in "{statusFilter === 'all' ? 'All Posts' : statusFilter}"
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            When visitors submit help requests, support offers, or local notices on /community-exchange, they appear here for review before going live.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => {
            const typeMeta = getExchangePostTypeMeta(post.postType);
            const statusMeta =
              COMMUNITY_EXCHANGE_STATUSES.find((s) => s.id === post.status) || COMMUNITY_EXCHANGE_STATUSES[0];
            const contactMeta = getExchangeContactMethodMeta(post.preferredContactMethod);
            const isBusy = busyId === post.id;

            return (
              <div
                key={post.id}
                className={`p-5 rounded-2xl border transition-all flex flex-col lg:flex-row lg:items-start justify-between gap-5 ${
                  post.status === 'pending'
                    ? 'bg-amber-50/40 border-amber-200'
                    : post.status === 'archived'
                      ? 'bg-slate-50 border-slate-200 opacity-85'
                      : post.status === 'rejected'
                        ? 'bg-rose-50/30 border-rose-200 opacity-85'
                        : 'bg-white border-slate-200 hover:border-purple-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row gap-4 flex-1 min-w-0">
                  {post.imageUrl && (
                    <div className="w-full sm:w-32 h-24 rounded-xl overflow-hidden bg-slate-900 border border-slate-200 shrink-0">
                      <img src={post.imageUrl} alt={post.title} className="w-full h-full object-contain" />
                    </div>
                  )}

                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${statusMeta.badgeClass}`}>
                        {statusMeta.label}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${typeMeta.softBadgeClass}`}>
                        {typeMeta.label}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                        {post.category}
                      </span>
                      <span className="text-[11px] text-slate-400 font-medium">
                        {formatExchangeDate(post.createdAt)}
                      </span>
                    </div>

                    <h3 className="font-display text-base sm:text-lg font-black text-slate-950 break-words">
                      {post.title}
                    </h3>

                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2 whitespace-pre-line">
                      {post.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-600 pt-1">
                      <span>
                        <strong>Display Author:</strong> {post.authorName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#5A1E65] font-semibold">
                        <Mail className="w-3 h-3 shrink-0" />
                        <span>{post.contactEmail}</span>
                      </span>
                      {post.contactPhone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3 shrink-0" />
                          <span>{post.contactPhone}</span>
                        </span>
                      )}
                      {post.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 shrink-0 text-amber-600" />
                          <span>{post.location}</span>
                        </span>
                      )}
                      <span className="text-slate-500">
                        Contact Mode: <strong>{contactMeta.publicSummary.split(' (')[0]}</strong>
                      </span>
                    </div>

                    {post.adminNotes && (
                      <p className="text-[11px] text-slate-600 bg-slate-100/80 px-3 py-1.5 rounded-lg">
                        <strong>Moderator Note:</strong> {post.adminNotes}
                      </p>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap lg:flex-col items-stretch sm:items-center lg:items-end gap-2 shrink-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {!isReadOnly && post.status === 'pending' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleModerate(post, 'approved')}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve &amp; Publish</span>
                      </button>
                    )}

                    {!isReadOnly && (post.status === 'rejected' || post.status === 'archived') && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleModerate(post, 'approved')}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{post.status === 'archived' ? 'Restore Live' : 'Approve'}</span>
                      </button>
                    )}

                    {!isReadOnly && post.status !== 'archived' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleModerate(post, 'archived')}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <Archive className="w-3.5 h-3.5" />
                        <span>Archive</span>
                      </button>
                    )}

                    {!isReadOnly && post.status !== 'rejected' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleModerate(post, 'rejected')}
                        className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openResponsesModal(post)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-purple-300 bg-white text-slate-700 hover:text-[#5A1E65] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Responses ({post.responseCount || 0})</span>
                    </button>

                    {post.status === 'approved' && (
                      <a
                        href={`/community-exchange/${encodeURIComponent(post.slug || post.id)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-xl border border-slate-200 hover:border-purple-300 text-slate-600 hover:text-[#5A1E65]"
                        title="View live post"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}

                    {!isReadOnly && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(post)}
                          className="p-1.5 rounded-xl border border-slate-200 hover:border-purple-300 text-slate-600 hover:text-[#5A1E65] cursor-pointer"
                          title="Edit post"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(post)}
                          className="p-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-600 hover:text-white cursor-pointer disabled:opacity-50"
                          title="Delete permanently"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Admin Create / Edit Post Modal */}
      {showEditorModal && (
        <div
          className="fixed inset-0 z-[110] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={formData.id ? 'Edit Community Exchange Post' : 'Add Official Community Exchange Post'}
          onClick={(e) => {
            if (e.target === e.currentTarget && !cropSrc) setShowEditorModal(false);
          }}
        >
          <div className="bg-white w-full max-w-2xl rounded-3xl border border-purple-200 shadow-2xl max-h-[92vh] overflow-y-auto p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-display text-xl font-black text-slate-950">
                  {formData.id ? 'Edit Community Exchange Post' : 'Create Official Exchange Post'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Update post content, category, status, or private contact metadata.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEditorModal(false)}
                className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditor} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Title *</label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Post Type *</label>
                  <select
                    value={formData.postType}
                    onChange={(e) => setFormData((prev) => ({ ...prev, postType: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
                  >
                    {COMMUNITY_EXCHANGE_POST_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Status *</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
                  >
                    {COMMUNITY_EXCHANGE_STATUSES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData((prev) => ({ ...prev, category: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
                  >
                    {COMMUNITY_EXCHANGE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Location (Optional)</label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData((prev) => ({ ...prev, location: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-medium"
                  />
                </div>

                {formData.category === 'Other' && (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">Custom Category Name</label>
                    <input
                      type="text"
                      value={formData.customCategory}
                      onChange={(e) => setFormData((prev) => ({ ...prev, customCategory: e.target.value }))}
                      placeholder="Enter category name..."
                      className="w-full px-3.5 py-2 rounded-xl border border-purple-300 bg-purple-50/40 text-xs font-semibold"
                    />
                  </div>
                )}

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Description *</label>
                  <textarea
                    rows={4}
                    required
                    value={formData.description}
                    onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-medium"
                  />
                </div>
              </div>

              {/* Optional Image */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-800">Optional Post Image</span>
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleAdminImageSelect}
                    />
                    <button
                      type="button"
                      disabled={imageUploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-xl bg-white border border-purple-200 text-[#5A1E65] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{imageUploading ? 'Processing...' : formData.imageUrl ? 'Replace' : 'Upload Photo'}</span>
                    </button>
                  </div>
                </div>
                {formData.imageUrl && (
                  <div className="relative aspect-[16/9] max-h-44 rounded-xl overflow-hidden bg-slate-900 border border-slate-200">
                    <img src={formData.imageUrl} alt="Post preview" className="w-full h-full object-contain" />
                    <div className="absolute top-2 right-2 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setCropSrc(formData.imageUrl)}
                        className="px-2 py-1 rounded-lg bg-white text-[#5A1E65] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Crop className="w-3 h-3" />
                        <span>Crop</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, imageUrl: '' }))}
                        className="p-1 rounded-lg bg-rose-600 text-white cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Contact & Moderation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-4 rounded-2xl bg-purple-50/50 border border-purple-200">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Display Author *</label>
                  <input
                    type="text"
                    required
                    value={formData.authorName}
                    onChange={(e) => setFormData((prev) => ({ ...prev, authorName: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Preferred Contact Method</label>
                  <select
                    value={formData.preferredContactMethod}
                    onChange={(e) => setFormData((prev) => ({ ...prev, preferredContactMethod: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold"
                  >
                    {COMMUNITY_EXCHANGE_CONTACT_METHODS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Private Email *</label>
                  <input
                    type="email"
                    required
                    value={formData.contactEmail}
                    onChange={(e) => setFormData((prev) => ({ ...prev, contactEmail: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Private Phone</label>
                  <input
                    type="tel"
                    value={formData.contactPhone}
                    onChange={(e) => setFormData((prev) => ({ ...prev, contactPhone: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Public Timing Note</label>
                  <input
                    type="text"
                    value={formData.contactNotes}
                    onChange={(e) => setFormData((prev) => ({ ...prev, contactNotes: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Moderator / Admin Notes</label>
                  <input
                    type="text"
                    value={formData.adminNotes}
                    onChange={(e) => setFormData((prev) => ({ ...prev, adminNotes: e.target.value }))}
                    placeholder="Internal review note or reason shown if rejected"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEditorModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#5A1E65] hover:bg-purple-900 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : formData.id ? 'Save Changes' : 'Publish Post'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Responses Modal */}
      {responsesModalPost && (
        <div
          className="fixed inset-0 z-[110] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Community Exchange Post Responses"
          onClick={(e) => {
            if (e.target === e.currentTarget) setResponsesModalPost(null);
          }}
        >
          <div className="bg-white w-full max-w-xl rounded-3xl border border-purple-200 shadow-2xl max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-[#5A1E65]">
                  Relayed Responses (Admin Audit)
                </span>
                <h3 className="font-display text-lg font-black text-slate-950">
                  {responsesModalPost.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setResponsesModalPost(null)}
                className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {responsesLoading ? (
              <p className="py-8 text-center text-xs font-bold text-slate-500">Loading responses...</p>
            ) : responsesList.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No responses have been submitted for this post yet.
              </p>
            ) : (
              <div className="space-y-3">
                {responsesList.map((r) => (
                  <div key={r.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-extrabold text-slate-950">{r.responderName}</span>
                      <span className="text-[11px] text-slate-500">{formatExchangeDate(r.createdAt)}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5A1E65] font-semibold">
                      <span>{r.responderEmail}</span>
                      {r.responderPhone && <span className="text-slate-600">{r.responderPhone}</span>}
                      <span className={r.emailSent ? 'text-emerald-700' : 'text-amber-700'}>
                        {r.emailSent ? '✓ Email relayed' : 'Stored in DB'}
                      </span>
                    </div>
                    <p className="text-slate-700 leading-relaxed whitespace-pre-line pt-1">
                      {r.message}
                    </p>
                  </div>
                ))}
              </div>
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
