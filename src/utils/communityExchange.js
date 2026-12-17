/**
 * Diversity Collective Ventura County — Community Exchange Constants & Pure Helpers
 * Shared across frontend UI, validation, and tests.
 * Practical, moderated community notice & support board (not a social media feed).
 */

export const COMMUNITY_EXCHANGE_POST_TYPES = [
  {
    id: 'need_help',
    label: 'I Need Help',
    shortLabel: 'Need Help',
    description: 'Ask neighbors for assistance, a roommate, recommendations, rides, or mutual aid.',
    badgeClass: 'bg-rose-600 text-white border-rose-700',
    softBadgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    cardAccentClass: 'border-t-rose-500',
    ringClass: 'ring-rose-500 border-rose-500 bg-rose-50/70'
  },
  {
    id: 'can_help',
    label: 'I Can Help',
    shortLabel: 'Can Help',
    description: 'Offer a skill, tutoring, rides, household items, mentoring, or local support.',
    badgeClass: 'bg-emerald-700 text-white border-emerald-800',
    softBadgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    cardAccentClass: 'border-t-emerald-600',
    ringClass: 'ring-emerald-600 border-emerald-600 bg-emerald-50/70'
  },
  {
    id: 'notice',
    label: 'Community Notice',
    shortLabel: 'Notice',
    description: 'Share local job fairs, housing leads, workshops, volunteering calls, or community announcements.',
    badgeClass: 'bg-[#5A1E65] text-white border-purple-900',
    softBadgeClass: 'bg-purple-50 text-[#5A1E65] border-purple-200',
    cardAccentClass: 'border-t-[#5A1E65]',
    ringClass: 'ring-[#5A1E65] border-[#5A1E65] bg-purple-50/70'
  }
];

export const COMMUNITY_EXCHANGE_CATEGORIES = [
  'Housing & Roommates',
  'Jobs & Career Opportunities',
  'Mutual Aid & Basic Needs',
  'Services & Skill Shares',
  'Recommendations & Advice',
  'Local Events & Volunteering',
  'Community Announcements',
  'Other'
];

export const COMMUNITY_EXCHANGE_CONTACT_METHODS = [
  {
    id: 'email_relay',
    label: 'Private Email Relay (Recommended)',
    publicSummary: 'Private Email Relay (via DCVC Response Form)',
    helper: 'Your email is kept private. When neighbors respond, DCVC forwards their message to you directly.'
  },
  {
    id: 'phone_relay',
    label: 'Phone Call / Text Relay (Keep Number Private)',
    publicSummary: 'Phone Call / Text Relay (via DCVC Response Form)',
    helper: 'Your phone number is never published. Share your contact preferences below and respond privately.'
  },
  {
    id: 'in_person_center',
    label: 'Coordinate Through DCVC Resource Center',
    publicSummary: 'Coordinate via DCVC Community Center / Response Form',
    helper: 'Connect with neighbors through the moderated response form and meet safely at public spaces or the Center.'
  },
  {
    id: 'either_relay',
    label: 'Email or Phone Relay (Private)',
    publicSummary: 'Email or Phone Relay (via DCVC Response Form)',
    helper: 'Both your email and phone stay private until you choose to reply directly.'
  }
];

export const COMMUNITY_EXCHANGE_STATUSES = [
  { id: 'pending', label: 'Pending Review', badgeClass: 'bg-amber-100 text-amber-900 border-amber-300' },
  { id: 'approved', label: 'Approved / Live', badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { id: 'archived', label: 'Archived', badgeClass: 'bg-slate-200 text-slate-700 border-slate-300' },
  { id: 'rejected', label: 'Rejected', badgeClass: 'bg-rose-100 text-rose-800 border-rose-200' }
];

const POST_TYPE_MAP = new Map(COMMUNITY_EXCHANGE_POST_TYPES.map((t) => [t.id, t]));
const CONTACT_METHOD_MAP = new Map(COMMUNITY_EXCHANGE_CONTACT_METHODS.map((m) => [m.id, m]));

export function getExchangePostTypeMeta(typeId) {
  return POST_TYPE_MAP.get(String(typeId || '').trim()) || COMMUNITY_EXCHANGE_POST_TYPES[2];
}

export function getExchangeContactMethodMeta(methodId) {
  return CONTACT_METHOD_MAP.get(String(methodId || '').trim()) || COMMUNITY_EXCHANGE_CONTACT_METHODS[0];
}

export function buildExchangeCategoriesList(posts = [], { includeAll = false } = {}) {
  const seen = new Map();
  const add = (raw) => {
    const clean = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (!seen.has(key)) seen.set(key, clean);
  };

  for (const cat of COMMUNITY_EXCHANGE_CATEGORIES) add(cat);
  if (Array.isArray(posts)) {
    for (const p of posts) {
      if (p?.category) add(p.category);
    }
  }

  const list = Array.from(seen.values());
  return includeAll ? ['All', ...list] : list;
}

export function formatExchangeDate(isoString) {
  if (!isoString) return 'Recently posted';
  const normalized = String(isoString).includes('T')
    ? String(isoString)
    : `${String(isoString).replace(' ', 'T')}Z`;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return String(isoString);
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}
