
export function mergeProgramsWithDefaults(savedPrograms = [], defaultPrograms = programsList, deletedSlugs = []) {
  const seed = Array.isArray(defaultPrograms) && defaultPrograms.length > 0 ? defaultPrograms : programsList;
  const deletedSet = new Set(Array.isArray(deletedSlugs) ? deletedSlugs : []);
  
  if (!Array.isArray(savedPrograms) || savedPrograms.length === 0) {
    return seed.filter(p => !deletedSet.has(p.slug) && !deletedSet.has(p.id));
  }

  const result = [];
  const seenKeys = new Set();

  // 1. First, preserve all saved programs (including new additions and edits) in their exact saved order
  for (const prog of savedPrograms) {
    if (!prog || typeof prog !== 'object') continue;
    const titleSlug = prog.title ? String(prog.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : '';
    const rawKey = prog.slug || prog.id || titleSlug;
    const key = rawKey ? String(rawKey).trim() : '';
    if (key && !deletedSet.has(key) && !deletedSet.has(prog.slug) && !deletedSet.has(prog.id) && !seenKeys.has(key)) {
      seenKeys.add(key);
      const seedMatch = seed.find(s => (s.slug && s.slug === key) || (s.id && s.id === key) || (s.slug && prog.slug && s.slug === prog.slug));
      const hasExplicitImages = Array.isArray(prog.images);
      const savedImages = hasExplicitImages ? prog.images.filter(Boolean) : [];
      const isHiddenImg = prog.hideImage === true || (hasExplicitImages && savedImages.length === 0 && !prog.heroImage);
      const resolvedHero = isHiddenImg
        ? ''
        : (prog.heroImage || savedImages[0] || prog.image || (seedMatch && (seedMatch.heroImage || seedMatch.image)) || '');
      const resolvedImages = isHiddenImg
        ? []
        : (savedImages.length > 0
            ? (resolvedHero ? [resolvedHero, ...savedImages.filter((u) => u !== resolvedHero)] : savedImages)
            : (resolvedHero ? [resolvedHero] : []));
      result.push({
        ...(seedMatch || {}),
        ...prog,
        heroImage: resolvedHero,
        image: resolvedHero,
        images: resolvedImages,
        hideImage: isHiddenImg,
        slug: prog.slug || (seedMatch && seedMatch.slug) || key,
        id: prog.id || (seedMatch && seedMatch.id) || `prog-${key}`
      });
    }
  }

  // 2. Append any missing seed programs that have not been explicitly deleted
  for (const prog of seed) {
    const key = prog.slug || prog.id;
    if (key && !deletedSet.has(key) && !deletedSet.has(prog.slug) && !deletedSet.has(prog.id) && !seenKeys.has(key)) {
      seenKeys.add(key);
      result.push({
        ...prog,
        slug: prog.slug || key,
        id: prog.id || `prog-${key}`
      });
    }
  }

  return result;
}

const APPROVED_BOARD_ORDER = [
  'steve somann',
  'celia sandhya daniels',
  'aj holmes',
  'roland catabona',
  'luis andrade',
  'unique dowtin'
];
const APPROVED_BOARD_SET = new Set(APPROVED_BOARD_ORDER);

export const KNOWN_OPERATIONAL_STAFF = new Set([
  'tess allen',
  'genevieve flores-haro',
  'crc program coordinator',
  'youth programs facilitator',
  'health navigation specialist'
]);

export const STAFF_IMAGE_OVERRIDES_KEY = 'dcvc_staff_image_overrides';
let memoryImageOverrides = {};

export function getStaffImageOverrides() {
  if (typeof localStorage === 'undefined') return memoryImageOverrides;
  try {
    const parsed = JSON.parse(localStorage.getItem(STAFF_IMAGE_OVERRIDES_KEY) || '{}');
    return { ...memoryImageOverrides, ...(parsed || {}) };
  } catch {
    return memoryImageOverrides;
  }
}

export function setStaffImageOverride(nameOrSlugOrId, photoUrl) {
  if (!nameOrSlugOrId || !photoUrl) return;
  const cleanKey = String(nameOrSlugOrId).trim().toLowerCase();
  const slugKey = cleanKey.replace(/[^a-z0-9]+/g, '-');
  memoryImageOverrides[cleanKey] = photoUrl;
  memoryImageOverrides[slugKey] = photoUrl;
  if (typeof localStorage !== 'undefined') {
    try {
      const overrides = getStaffImageOverrides();
      overrides[cleanKey] = photoUrl;
      overrides[slugKey] = photoUrl;
      localStorage.setItem(STAFF_IMAGE_OVERRIDES_KEY, JSON.stringify(overrides));
    } catch (err) {
      console.warn('[cmsStore] Could not persist staff image override:', err);
    }
  }
}

export function lookupStaffImageOverride(name, slug, id) {
  const overrides = getStaffImageOverrides();
  const keys = [
    name ? String(name).trim().toLowerCase() : null,
    name ? String(name).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') : null,
    slug ? String(slug).trim().toLowerCase() : null,
    id ? String(id).trim().toLowerCase() : null
  ].filter(Boolean);

  for (const k of keys) {
    if (overrides[k] && typeof overrides[k] === 'string' && overrides[k].trim()) {
      return overrides[k].trim();
    }
  }
  return null;
}

export function mergeStaffWithDefaults(savedStaff = [], defaultStaff = null, deletedIds = []) {
  const seed = Array.isArray(defaultStaff) && defaultStaff.length > 0 ? defaultStaff : [
    ...(staffMembers || []).map((s, idx) => ({
      id: s.id || `staff-${(s.slug || s.name || idx).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      slug: s.slug || (s.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      category: 'staff',
      title: s.title || s.role || 'Staff Member',
      role: s.role || s.title || 'Staff Member',
      photo: s.photo || s.image || '/images/volunteers.jpg',
      image: s.photo || s.image || '/images/volunteers.jpg',
      ...s
    })),
    ...(boardMembers || []).map((b, idx) => ({
      id: b.id || `board-${(b.slug || b.name || idx).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      slug: b.slug || (b.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      category: 'board',
      title: b.title || b.role || 'Board Member',
      role: b.role || b.title || 'Board Member',
      photo: b.photo || b.image || '/images/volunteers.jpg',
      image: b.photo || b.image || '/images/volunteers.jpg',
      ...b
    }))
  ];

  const deletedSet = new Set(Array.isArray(deletedIds) ? deletedIds.map(d => String(d).trim().toLowerCase()) : []);

  const getKeys = (m) => {
    const name = String(m?.name || '').trim().toLowerCase();
    const slug = String(m?.slug || name.replace(/[^a-z0-9]+/g, '-')).toLowerCase().replace(/(^-|-$)/g, '');
    const id = m?.id ? String(m.id).trim().toLowerCase() : '';
    return { name, slug, id };
  };

  const isDeleted = (m) => {
    const { name, slug, id } = getKeys(m);
    const slugKey = name ? name.replace(/[^a-z0-9]+/g, '-') : '';
    return (
      (id && deletedSet.has(id)) ||
      (name && deletedSet.has(name)) ||
      (slug && deletedSet.has(slug)) ||
      (slugKey && deletedSet.has(slugKey)) ||
      (slugKey && deletedSet.has(`staff-${slugKey}`)) ||
      (slugKey && deletedSet.has(`board-${slugKey}`))
    );
  };

  const seenKeys = new Set();
  const seenNames = new Set();
  const seenSlugs = new Set();

  const isSeen = (m) => {
    const { name, slug, id } = getKeys(m);
    if (id && seenKeys.has(id)) return true;
    if (name && seenNames.has(name)) return true;
    if (slug && seenSlugs.has(slug)) return true;
    return false;
  };

  const markSeen = (m) => {
    const { name, slug, id } = getKeys(m);
    if (id) seenKeys.add(id);
    if (name) seenNames.add(name);
    if (slug) seenSlugs.add(slug);
  };

  const result = [];

  // 1. Process and preserve saved staff/board, filtering duplicates and unapproved board members
  if (Array.isArray(savedStaff)) {
    for (const member of savedStaff) {
      if (!member || typeof member !== 'object') continue;
      const { name, slug, id } = getKeys(member);
      if (!name && !id && !slug) continue;

      if (isDeleted(member)) continue;

      // Filter unapproved legacy members (e.g. tess allen who was moved to executive director)
      if (member.category === 'board' && name === 'tess allen') {
        continue;
      }

      if (isSeen(member)) continue; // NO REPETITIONS

      markSeen(member);

      const seedMatch = seed.find((s) => {
        const sKeys = getKeys(s);
        return (id && sKeys.id === id) || (slug && sKeys.slug === slug) || (name && sKeys.name === name);
      });

      const override = lookupStaffImageOverride(member.name || (seedMatch && seedMatch.name), slug, id);
      const effectivePhoto = override || member.photo || member.image || (seedMatch && (seedMatch.photo || seedMatch.image)) || '/images/volunteers.jpg';

      const effectiveBio = (member.bio !== undefined && member.bio !== null && member.bio !== '')
        ? member.bio
        : (seedMatch && seedMatch.bio);
      const effectiveExtendedBio = (member.bio && typeof member.bio === 'string' && member.bio.trim())
        ? member.bio.split(/\n\s*\n|\r\n\r\n|\n/).map(p => p.trim()).filter(Boolean)
        : ((member.extendedBio && member.extendedBio.length > 0)
            ? member.extendedBio
            : (seedMatch && seedMatch.extendedBio));

      result.push({
        ...(seedMatch || {}),
        ...member,
        id: member.id || (seedMatch && seedMatch.id) || id || `member-${slug}`,
        slug: member.slug || (seedMatch && seedMatch.slug) || slug,
        name: member.name || (seedMatch && seedMatch.name) || '',
        title: member.title || member.role || (seedMatch && (seedMatch.title || seedMatch.role)) || 'Team Member',
        role: member.role || member.title || (seedMatch && (seedMatch.role || seedMatch.title)) || 'Team Member',
        photo: effectivePhoto,
        image: effectivePhoto,
        bio: effectiveBio,
        extendedBio: effectiveExtendedBio
      });
    }
  }

  // 2. Append any missing seed members not explicitly deleted or already seen
  for (const member of seed) {
    if (!member || typeof member !== 'object') continue;
    const { name, slug, id } = getKeys(member);

    // Keep only the 6 approved board members in seed
    if (member.category === 'board' && !APPROVED_BOARD_SET.has(name)) {
      continue;
    }

    if (isDeleted(member)) continue;
    if (isSeen(member)) continue;

    markSeen(member);
    const override = lookupStaffImageOverride(member.name, slug, id);
    const effectivePhoto = override || member.photo || member.image || '/images/volunteers.jpg';
    result.push({
      ...member,
      photo: effectivePhoto,
      image: effectivePhoto
    });
  }

  return result;
}

export function mergeEventsWithDefaults(savedEvents = [], defaultEvents = null, deletedIds = []) {
  const seed = Array.isArray(defaultEvents) && defaultEvents.length > 0 ? defaultEvents : (liveEvents || []);
  const deletedSet = new Set(Array.isArray(deletedIds) ? deletedIds.map(d => String(d).trim().toLowerCase()) : []);
  const isDeleted = (e) => {
    const id = e?.id ? String(e.id).trim().toLowerCase() : '';
    const slug = e?.slug ? String(e.slug).trim().toLowerCase() : '';
    const title = e?.title ? String(e.title).trim().toLowerCase() : '';
    return (id && deletedSet.has(id)) || (slug && deletedSet.has(slug)) || (title && deletedSet.has(title));
  };

  if (!Array.isArray(savedEvents) || savedEvents.length === 0) {
    return normalizeCmsEventList(seed.filter(e => !isDeleted(e)));
  }

  const result = [];
  const seenKeys = new Set();

  // 1. Process all saved events first (including new events and edits) in their exact saved order
  for (const evt of savedEvents) {
    if (!evt || typeof evt !== 'object') continue;
    const cleanId = evt.id ? String(evt.id).trim() : null;
    const cleanSlug = evt.slug ? String(evt.slug).trim() : null;
    const cleanTitle = (evt.title || '').trim().toLowerCase();
    const key = cleanId || cleanSlug || cleanTitle;

    if (key && !isDeleted(evt) && !seenKeys.has(key)) {
      seenKeys.add(key);
      if (cleanId) seenKeys.add(cleanId);
      if (cleanSlug) seenKeys.add(cleanSlug);

      const seedMatch = seed.find(s => (s.id && s.id === cleanId) || (s.slug && cleanSlug && s.slug === cleanSlug) || (s.title && s.title.toLowerCase().trim() === cleanTitle));
      const hasExplicitImages = Array.isArray(evt.images);
      const savedImages = hasExplicitImages ? evt.images.filter(Boolean) : [];
      const isHiddenImg = evt.hideImage === true || (hasExplicitImages && savedImages.length === 0 && !evt.image);
      const resolvedEvtImage = isHiddenImg
        ? ''
        : (evt.image || savedImages[0] || (seedMatch && seedMatch.image) || '');
      const resolvedEvtImages = isHiddenImg
        ? []
        : (savedImages.length > 0
            ? (resolvedEvtImage ? [resolvedEvtImage, ...savedImages.filter((u) => u !== resolvedEvtImage)] : savedImages)
            : (resolvedEvtImage ? [resolvedEvtImage] : []));
      const norm = normalizeCmsEvent({
        ...(seedMatch || {}),
        ...evt,
        image: resolvedEvtImage,
        images: resolvedEvtImages,
        hideImage: isHiddenImg,
        id: cleanId || (seedMatch && seedMatch.id) || `evt-${Date.now()}`,
        slug: cleanSlug || (seedMatch && seedMatch.slug) || (evt.title ? evt.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'event')
      });
      result.push(norm);
    }
  }

  // 2. Pre-populate all seed events that have not been explicitly deleted
  for (const s of seed) {
    if (!s) continue;
    const cleanId = s.id ? String(s.id).trim() : null;
    const cleanSlug = s.slug ? String(s.slug).trim() : null;
    const cleanTitle = (s.title || '').trim().toLowerCase();
    const key = cleanId || cleanSlug || cleanTitle;

    if (key && !isDeleted(s) && !seenKeys.has(key) && !seenKeys.has(cleanId) && !seenKeys.has(cleanSlug)) {
      seenKeys.add(key);
      if (cleanId) seenKeys.add(cleanId);
      if (cleanSlug) seenKeys.add(cleanSlug);
      result.push(normalizeCmsEvent(s));
    }
  }

  return normalizeCmsEventList(result);
}

export function mergePodcastsWithDefaults(savedPodcasts = null, defaultPodcasts = null, deletedIds = []) {
  const seed = Array.isArray(defaultPodcasts) && defaultPodcasts.length > 0 ? defaultPodcasts : (podcastsSeed || []);
  const deletedSet = new Set(Array.isArray(deletedIds) ? deletedIds.map(d => String(d).trim().toLowerCase()) : []);

  if (Array.isArray(savedPodcasts)) {
    return savedPodcasts.filter(p => {
      if (!p || typeof p !== 'object') return false;
      const cleanId = p.id ? String(p.id).trim().toLowerCase() : null;
      const cleanSlug = p.slug ? String(p.slug).trim().toLowerCase() : null;
      return (!cleanId || !deletedSet.has(cleanId)) && (!cleanSlug || !deletedSet.has(cleanSlug));
    });
  }

  return seed.filter(p => {
    if (!p || typeof p !== 'object') return false;
    const cleanId = p.id ? String(p.id).trim().toLowerCase() : null;
    const cleanSlug = p.slug ? String(p.slug).trim().toLowerCase() : null;
    return (!cleanId || !deletedSet.has(cleanId)) && (!cleanSlug || !deletedSet.has(cleanSlug));
  });
}

export function mergeNewsWithDefaults(savedNews = null, defaultNews = null, deletedIds = []) {
  const seed = Array.isArray(defaultNews) && defaultNews.length > 0 ? defaultNews : (newsArticles || []);
  const deletedSet = new Set(Array.isArray(deletedIds) ? deletedIds.map(d => String(d).trim().toLowerCase()) : []);

  if (Array.isArray(savedNews)) {
    return savedNews
      .filter(n => {
        if (!n || typeof n !== 'object') return false;
        const cleanId = n.id ? String(n.id).trim().toLowerCase() : '';
        const cleanSlug = n.slug ? String(n.slug).trim().toLowerCase() : '';
        return (!cleanId || !deletedSet.has(cleanId)) && (!cleanSlug || !deletedSet.has(cleanSlug));
      })
      .map((n, i) => ({
        id: n.id || n.slug || `news-${i}`,
        ...n,
        body: n.body || n.content || '',
        content: n.content || (Array.isArray(n.body) ? n.body.join('\n\n') : (n.body || n.excerpt || ''))
      }));
  }

  return seed
    .filter(n => {
      if (!n || typeof n !== 'object') return false;
      const cleanId = n.id ? String(n.id).trim().toLowerCase() : '';
      const cleanSlug = n.slug ? String(n.slug).trim().toLowerCase() : '';
      return (!cleanId || !deletedSet.has(cleanId)) && (!cleanSlug || !deletedSet.has(cleanSlug));
    })
    .map((n, i) => ({
      id: n.id || n.slug || `news-${i}`,
      ...n,
      body: n.body || n.content || '',
      content: n.content || (Array.isArray(n.body) ? n.body.join('\n\n') : (n.body || n.excerpt || ''))
    }));
}

/**
 * DCVC Centralized Content Management System (CMS) Reactive Store
 * Provides complete reactive CRUD operations, local persistence, multi-tab sync,
 * and seamless fallback to authentic seed data from dcvcData.js.
 */

import {
  orgInfo,
  programsList,
  liveEvents,
  annualSignatureEvents,
  resourcesDirectory,
  boardMembers,
  staffMembers,
  sponsorsList,
  trainingCourses,
  communityGroups,
  specialEngagements,
  newsArticles,
  galleryPhotos,
  memoryLaneMilestones,
  businessDirectorySeed,
  podcastsSeed,
  getBoardMemberSlug
} from '../data/dcvcData.js';
import {
  fetchAllSanityWebsiteData,
  optimizeSanityImageUrl,
  preloadImageUrls
} from '../lib/sanity.js';
import { setActiveHeroTheme } from './heroThemeStore.js';
import {
  DEFAULT_PAGE_BLOCKS,
  normalizePageLayoutBlocks,
  replaceSanctuaryWithCenter
} from '../data/siteDefaults.js';
import { normalizeCmsEvent, normalizeCmsEventList } from '../utils/eventDates.js';
import { DEFAULT_WEEKLY_SCHEDULE } from '../utils/recurringSchedule.js';
import { SYNC_EVENTS, hasPublishedSiteState, broadcastPatch, publishAdminSitePatch, fetchAndApplyLiveSiteState } from './liveSync.js';

const CMS_STORAGE_KEY = 'dcvc_live_cms_data';
const HERO_THEME_STORAGE_KEY = 'dcvc_active_hero_theme';
const LAYOUT_STORAGE_KEY = 'dcvc_admin_custom_layout';
const THEME_STORAGE_KEY = 'dcvc_site_theme_settings';

function mapSanityCategoryLabel(rawCat) {
  switch ((rawCat || '').toLowerCase()) {
    case 'crisis':
      return 'Crisis & Immediate Helplines';
    case 'healthcare':
      return 'Health & Sexual Wellness';
    case 'youth':
      return 'Youth & Family Support';
    case 'housing':
      return 'Housing & Food Assistance';
    case 'legal':
      return 'Legal & Advocacy';
    case 'seniors':
      return 'Senior & Community Resources';
    default:
      return rawCat || 'Community Resources';
  }
}

function groupSanityResources(resources = []) {
  const groups = new Map();
  resources.forEach((r) => {
    const label = mapSanityCategoryLabel(r.category);
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push({
      id: r._id,
      name: r.title,
      phone: r.phone || null,
      url: r.website || '',
      notes: r.description || '',
      address: r.address || '',
      city: r.city || '',
      spanishAvailable: !!r.spanishAvailable,
      isFreeOrSlidingScale: r.isFreeOrSlidingScale !== false
    });
  });
  return Array.from(groups.entries()).map(([category, items]) => ({ category, items }));
}

function normalizeResourceUrl(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('#') ||
    /^(https?:|mailto:|tel:)/i.test(trimmed)
  ) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

function slugifyResourceKey(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/**
 * Normalizes community resources into the canonical grouped directory shape
 * `[{ category, items: [...] }]`, healing any legacy flat resource items and
 * filtering out deleted entries.
 */
export function normalizeResourcesDirectory(rawResources = null, defaultResources = null, deletedIds = []) {
  const seed = Array.isArray(defaultResources) && defaultResources.length > 0 ? defaultResources : (resourcesDirectory || []);
  const source = Array.isArray(rawResources) ? rawResources : seed;
  const deletedSet = new Set(
    Array.isArray(deletedIds) ? deletedIds.map((d) => String(d).trim().toLowerCase()).filter(Boolean) : []
  );

  const isDeleted = (item) => {
    if (!item || typeof item !== 'object') return true;
    const id = item.id ? String(item.id).trim().toLowerCase() : '';
    const name = item.name ? String(item.name).trim().toLowerCase() : '';
    const nameSlug = slugifyResourceKey(name);
    return (
      (id && deletedSet.has(id)) ||
      (name && deletedSet.has(name)) ||
      (nameSlug && (deletedSet.has(nameSlug) || deletedSet.has(`res-${nameSlug}`)))
    );
  };

  const groupsMap = new Map();
  const seenKeys = new Set();

  const addItemToCategory = (rawItem, categoryName, { prepend = false } = {}) => {
    if (!rawItem || typeof rawItem !== 'object') return;
    const name = String(rawItem.name || rawItem.title || '').trim();
    if (!name || isDeleted({ ...rawItem, name })) return;

    const cat = String(categoryName || rawItem.category || 'Community Resources').trim() || 'Community Resources';
    const nameSlug = slugifyResourceKey(name);
    const id = rawItem.id ? String(rawItem.id).trim() : (nameSlug ? `res-${nameSlug}` : `res-${Date.now()}`);
    const dedupeKey = `${cat.toLowerCase()}::${id.toLowerCase()}`;
    const nameDedupeKey = `${cat.toLowerCase()}::${name.toLowerCase()}`;
    if (seenKeys.has(dedupeKey) || seenKeys.has(nameDedupeKey)) return;
    seenKeys.add(dedupeKey);
    seenKeys.add(nameDedupeKey);

    const notes =
      rawItem.notes !== undefined && rawItem.notes !== null && String(rawItem.notes).trim() !== ''
        ? String(rawItem.notes)
        : (rawItem.description ? String(rawItem.description) : '');
    const description =
      rawItem.description !== undefined && rawItem.description !== null && String(rawItem.description).trim() !== ''
        ? String(rawItem.description)
        : notes;
    const url = normalizeResourceUrl(rawItem.url || rawItem.website || '');

    const normalizedItem = {
      ...rawItem,
      id,
      name,
      category: cat,
      phone: rawItem.phone !== undefined ? (String(rawItem.phone || '').trim() || null) : null,
      url,
      website: url,
      notes,
      description,
      address: rawItem.address || '',
      city: rawItem.city || '',
      spanishAvailable: Boolean(rawItem.spanishAvailable),
      isFreeOrSlidingScale: rawItem.isFreeOrSlidingScale !== false,
      verified: rawItem.verified !== false,
      urgent: Boolean(rawItem.urgent),
      voicemailOnly: Boolean(rawItem.voicemailOnly)
    };

    if (!groupsMap.has(cat)) {
      groupsMap.set(cat, []);
    }
    const list = groupsMap.get(cat);
    if (prepend) list.unshift(normalizedItem);
    else list.push(normalizedItem);
  };

  const legacyFlatItems = [];
  for (const entry of source) {
    if (!entry || typeof entry !== 'object') continue;
    if (Array.isArray(entry.items)) {
      const cat = String(entry.category || 'Community Resources').trim() || 'Community Resources';
      for (const item of entry.items) {
        addItemToCategory(item, cat);
      }
    } else if (entry.name || entry.title) {
      legacyFlatItems.push(entry);
    }
  }

  for (let i = legacyFlatItems.length - 1; i >= 0; i--) {
    const flatItem = legacyFlatItems[i];
    addItemToCategory(flatItem, flatItem.category, { prepend: true });
  }

  return Array.from(groupsMap.entries())
    .filter(([, items]) => items.length > 0)
    .map(([category, items]) => ({ category, items }));
}

export const DEFAULT_TRAINING_PAGE_CONTENT = {
  // Hero section
  heroEyebrow: "P.R.I.D.E. EDUCATION & ACCREDITATION",
  heroTitle: "LGBTQ+ Competency",
  heroSubtitle: "Ventura County's accredited workshops transforming workplaces, clinics, educators, and local storefronts into authentically affirming spaces.",
  stat1Number: "40+",
  stat1Label: "Accredited Ventura County Businesses",
  stat2Number: "98%",
  stat2Label: "Trainee Satisfaction & Confidence",
  stat3Number: "100%",
  stat3Label: "Customized for Local Realities",

  // Quiz section
  quizEyebrow: "60-SECOND SELF-AUDIT",
  quizTitle: "Is Your Business Ready for DCVC Approved Status?",
  quizSubtitle: "Answer 5 quick questions to gauge your storefront readiness and discover your custom training track.",

  // Pathway roadmap section
  roadmapEyebrow: "OFFICIAL ACCREDITATION ROADMAP",
  roadmapTitle: "How Your Business Becomes DCVC Approved & Certified",
  roadmapSubtitle: "A seamless 4-step journey from staff education to trusted community storefront status across Ventura County.",
  roadmapBannerHeading: "Ready to train your team and earn the DCVC Approved seal?",
  roadmapBannerText: "Join over 40+ accredited Ventura County cafes, health clinics, salons, and offices that pride themselves on authentic inclusivity.",
  roadmapBannerButtonText: "Schedule Storefront Training",

  // Welcome kit section
  welcomeKitEyebrow: "TANGIBLE VALUE FOR YOUR STOREFRONT",
  welcomeKitTitle: "What's Inside the DCVC Approved Welcome Kit?",
  welcomeKitSubtitle: "Upon graduating from the accreditation workshop, every certified business receives our comprehensive physical and digital welcoming package shipped directly to their storefront.",
  welcomeKitButtonText: "Get Your Storefront Kit",

  // ROI / Impact calculator section
  calculatorEyebrow: "INTERACTIVE IMPACT & ROI CALCULATOR",
  calculatorTitle: "Estimate Your Business Impact & Training Track",
  calculatorSubtitle: "Discover the measurable community reach, compliance safeguards, and customer loyalty your business unlocks through DCVC accreditation.",

  // Course Catalog section
  catalogEyebrow: "WORKSHOP & CERTIFICATION CATALOG",
  catalogTitle: "Curriculum Tracks & Specialized Modules",
  catalogSubtitle: "From storefront accreditation to clinical intake and youth advocacy, every workshop is led by certified educators and customized to your sector.",

  // Testimonials section
  testimonialsEyebrow: "PROVEN COMMUNITY TRUST",
  testimonialsTitle: "Trusted by Ventura County Commerce",
  testimonialsSubtitle: "See how local cafes, clinics, salons, and offices have elevated their patron experience with DCVC Affirming Business Accreditation.",

  // FAQ section
  faqEyebrow: "COMMON QUESTIONS",
  faqTitle: "Frequently Asked Questions",
  faqSubtitle: "Everything you need to know about certifying your business and booking a DCVC workshop.",
  faqs: [
    {
      q: "How does training help our business become a 'DCVC Approved' partner?",
      a: "Diversity Collective requires businesses to complete an affirming cultural competency workshop before earning the official DCVC Approved badge. This ensures that the rainbow glow and 3D verified badge in our Business Directory represent authentic, trained welcoming standards — not just self-declarations. Upon completing the workshop and affirming our space charter, you unlock storefront window clings, framed certificates, and directory verification."
    },
    {
      q: "Can the training be hosted on-site at our storefront or is it virtual?",
      a: "We offer both! DCVC educators routinely travel on-site to local cafes, restaurants, health clinics, and corporate offices across Ventura, Oxnard, Camarillo, Simi Valley, Thousand Oaks, and Ojai. We also host engaging, interactive virtual workshops via Zoom for remote or hybrid teams."
    },
    {
      q: "Do all staff members need to attend, or can managers train-the-trainer?",
      a: "For small businesses (under 15 staff), we strongly recommend having all frontline and management staff attend together for maximum team cohesion. For mid-size and enterprise organizations (50+ staff), we provide a certified 'Train-the-Trainer' and shift-lead curriculum so your supervisors can onboard new hires consistently."
    },
    {
      q: "What are the fees for local small businesses versus corporate teams?",
      a: "DCVC is a local 501(c)(3) nonprofit dedicated to community wellbeing. We offer generous sliding-scale pricing for independent Ventura County small businesses, co-ops, and grassroots nonprofits. For mid-size and enterprise corporate teams, training fees support DCVC's free youth circles and HIV/STI community wellness clinics."
    },
    {
      q: "What California legal mandates do your workshops cover?",
      a: "Our corporate and business tracks cover California SB 396 (transgender, gender identity, and gender expression rights in employment), the California Fair Employment and Housing Act (FEHA), and California Health and Safety Code § 118600 (all-gender single-user restroom signage)."
    },
    {
      q: "How long does our DCVC Approved status stay active?",
      a: "Accreditation is valid for 1 full calendar year. Each year, certified partners receive a free 45-minute annual refresher and an updated annual window cling to keep their storefront and directory status active."
    }
  ],

  // Bottom consultation banner (Section 8)
  bottomBannerTag: "VENTURA COUNTY COMMERCE & EQUITY",
  bottomBannerHeading: "Bring DCVC Accreditation to Your Team",
  bottomBannerText: "Whether you run an independent coffee shop on Main Street or a healthcare clinic in Oxnard, our certified educators are ready to tailor an engaging workshop for your team.",
  bottomBannerPhone: "Call (805) 644-5428",
  bottomBannerPhoneRaw: "tel:8056445428",
  bottomBannerBullet1: "Sliding scale for local small businesses",
  bottomBannerBullet2: "On-site or interactive virtual",
  bottomBannerButtonText: "Request Workshop Proposal"
};

export const DEFAULT_ABOUT_SECTION = {
  mission: {
    eyebrow: "OUR MISSION",
    tag: "Ventura County",
    headline: "Advocacy, visibility, safety & wellness for the LGBTQ+ community.",
    body: "We exist to eliminate isolation, combat discriminatory stigmas, and guarantee immediate access to health, fellowship, and care across Ventura County.",
    image: "/images/hero/elp-diversitycollective-main-copy-mwwj7zuw.webp",
    pills: ["Eliminate Isolation", "Combat Stigma", "Health & Fellowship"]
  },
  vision: {
    eyebrow: "OUR VISION",
    tag: "Equity & Dignity",
    headline: "Immediate access to services, celebrated and treated with equity.",
    body: "A Ventura County where every LGBTQ+ individual and intersecting identity has immediate access to affirming resources, safe gathering spaces, and equitable care.",
    image: "/images/media/pride-month-2024-3-mx5ot3w7.webp",
    pills: ["Intersecting Identities", "Immediate Care", "Equity & Respect"]
  },
  dei: {
    eyebrow: "DIVERSITY, EQUITY & INCLUSION",
    tag: "Core Values",
    headline: "Fostering a Culture of Authentic Belonging",
    image: "/images/media/elp-diversitycollective-74of80-1-mx45qupa.webp",
    pillars: [
      {
        eyebrow: "01 · Culture",
        title: "Mission & People",
        desc: "Cultivating diversity, equity, and inclusion across our mission, staff, volunteers, and community."
      },
      {
        eyebrow: "02 · Inclusion",
        title: "Every Perspective",
        desc: "Welcoming all perspectives and incorporating all points of view into how we serve."
      },
      {
        eyebrow: "03 · Equity",
        title: "Equal Opportunity",
        desc: "Driving toward a Ventura County where everyone has the same opportunity to thrive."
      }
    ],
    quote: "The collective sum of individual differences, life experiences, knowledge, and unique capabilities that our employees, volunteers, and community invest in their work shapes our shared culture and organizational achievement."
  }
};

export const DEFAULT_SPONSORSHIP_PAGE_CONTENT = {
  heroEyebrow: "PARTNER WITH DIVERSITY COLLECTIVE",
  campaignBadge: "2027 Sponsorship Campaign",
  docLibraryBadge: "Official Document Library",
  headline: "Corporate Partnerships & Sponsorship Opportunities",
  subtitle: "Investing in LGBTQ+ Advocacy, Community Health, and Youth Sanctuaries Across Ventura County",
  introduction: "Diversity Collective Ventura County welcomes corporate sponsors, civic foundations, regional employers, and community partners committed to making a lasting impact. Your partnership directly champions our four foundational pillars: Community Advocacy, Cultural Visibility, Safe Peer Sanctuaries, and Equitable Public Health Access across all ten cities of Ventura County.",
  primaryCtaText: "Explore 2027 Tiers",
  secondaryCtaText: "2027 Packets & PDFs",
  heroCollage: [
    {
      image: "/images/hero/elp-diversitycollective-main-copy-mwwj7zuw.webp",
      eyebrow: "Ventura County Wide",
      title: "Year-Round Community Visibility",
      badge: "501(c)(3)"
    },
    {
      image: "/images/media/20240504-195308-mx5mubky.webp",
      eyebrow: "Annual Celebration",
      title: "Youth Pride Prom",
      badge: ""
    },
    {
      image: "/images/media/estebanleyvaphoto-diversitycollective-34-mx5nssif.webp",
      eyebrow: "Ventura County Pride",
      title: "Partner Activations",
      badge: ""
    }
  ],
  pillars: [
    { pillar: "Pillar I", title: "Advocacy", desc: "Civic representation & policy" },
    { pillar: "Pillar II", title: "Visibility", desc: "Pride & community culture" },
    { pillar: "Pillar III", title: "Safety", desc: "Affirming youth peer centers" },
    { pillar: "Pillar IV", title: "Wellness", desc: "Free confidential clinical care" }
  ],
  tiersEyebrow: "2027 SPONSORSHIP OPPORTUNITIES",
  tiersHeading: "2027 Sponsorship Tiers & Partner Benefits",
  tiersSubtitle: "Structured investment levels designed for meaningful brand alignment, premier recognition at major regional events, and direct community impact.",
  compareTiersLinkText: "Compare all tiers below",
  tiers: [
    {
      id: "premier-corporate",
      number: "01",
      name: "Premier Corporate Partner",
      price: "$25,000+",
      cadence: "Annual Title Partnership",
      badge: "Flagship Tier",
      image: "/images/hero/elp-diversitycollective-main-copy-mwwj7zuw.webp",
      featured: true,
      summary: "Top-tier title alignment across Ventura County Pride, Health & Wellness Fairs, and year-round Community Resource Center recognition.",
      benefits: [
        "Title alignment at Ventura County Pride & Health & Wellness Fairs",
        "Year-round Community Resource Center naming recognition",
        "VIP executive gala passes & prime banner placement",
        "Dedicated social spotlights to 25,000+ followers"
      ]
    },
    {
      id: "major-community",
      number: "02",
      name: "Major Community Sponsor",
      price: "$10,000 – $24,999",
      cadence: "Program Track Sponsor",
      badge: "High Impact",
      image: "/images/media/estebanleyvaphoto-diversitycollective-34-mx5nssif.webp",
      featured: false,
      summary: "Official sponsor of key program tracks—Youth Safe Sanctuaries or Diversity SHINES clinical suites—with prominent stage presence.",
      benefits: [
        "Sponsor of Youth Safe Sanctuaries or Diversity SHINES suites",
        "Prominent stage recognition at signature DCVC events",
        "Premium festival exhibition booth placement",
        "Feature spotlight in quarterly DCVC newsletters"
      ]
    },
    {
      id: "specialty-event",
      number: "03",
      name: "Specialty & Event Partner",
      price: "$5,000 – $9,999",
      cadence: "Signature Program Activation",
      badge: "Event Focus",
      image: "/images/pride-prom.jpeg",
      featured: false,
      summary: "Targeted activation sponsorship for signature DCVC programs such as Pride Prom, AIDS Walk Ventura, or Diversity Toastmasters.",
      benefits: [
        "Targeted sponsorship of Pride Prom, AIDS Walk, or Toastmasters",
        "Co-branded event signage across activation zones",
        "Employee volunteer engagement packages"
      ]
    },
    {
      id: "community-ally",
      number: "04",
      name: "Community Ally",
      price: "$1,500 – $4,999",
      cadence: "Local Business & Storefront",
      badge: "Local Ally",
      image: "/images/media/cc1-mx4594rp.webp",
      featured: false,
      summary: "Storefront and local business sponsorship connecting neighborhood allies with Ventura County’s LGBTQ+ community.",
      benefits: [
        "Official DCVC Approved badge accreditation",
        "Community partner directory listing",
        "Recognition in official event digital guides"
      ]
    },
    {
      id: "in-kind",
      number: "05",
      name: "In-Kind Partnership",
      price: "Valued Gift-in-Kind",
      cadence: "Goods, Tech & Pro-Bono",
      badge: "Operational Support",
      image: "/images/media/elp-diversitycollective-74of80-1-mx45qupa.webp",
      featured: false,
      summary: "Essential hardware, clinic supplies, event hospitality, and professional services that directly power DCVC operations.",
      benefits: [
        "Hardware, technology workstations & clinic supplies",
        "Event catering & hospitality support",
        "Professional pro-bono services & media production"
      ]
    }
  ],
  comparisonHeading: "2027 Tier Benefits Comparison",
  comparisonSubtitle: "Side-by-side overview of monetary sponsorship tiers. Looking for goods or pro-bono services? See our In-Kind Partnership tier above.",
  comparisonMatrixTitle: "DCVC 2027 Corporate Sponsorship Matrix",
  comparisonRows: [
    { feature: "2027 Investment Level", values: ["$25,000+", "$10,000 – $24,999", "$5,000 – $9,999", "$1,500 – $4,999"] },
    { feature: "Title & Program Track Alignment", values: ["Pride & Wellness Fairs Title", "Youth or SHINES Track", "Signature Event Activation", "Storefront & Ally"] },
    { feature: "Resource Center & Stage Recognition", values: ["Year-Round Center Naming", "Prominent Stage Billing", "Event Zone Signage", ""] },
    { feature: "Festival Booth & Exhibition", values: ["Prime Placement & Banners", "Premium Exhibition Booth", "Program Activation Booth", ""] },
    { feature: "Digital, Newsletter & Social Reach", values: ["Spotlights (25,000+ Reach)", "Quarterly Newsletter Feature", "Event Digital Recognition", "Directory & Digital Guide"] },
    { feature: "VIP Passes & Team Engagement", values: ["VIP Executive Gala Passes", "VIP Event Access", "Employee Volunteer Package", "DCVC Approved Badge"] }
  ],
  impactEyebrow: "REGIONAL IMPACT & ACTIVATIONS",
  impactHeading: "Measurable Community Impact Across Ventura County",
  impactSubtitle: "Your 2027 sponsorship directly funds free confidential HIV/STI screenings, Rainbow Umbrella youth drop-in sanctuaries, transgender support circles, and countywide Pride programming.",
  impactMetrics: [
    { value: "20,000+", label: "Annual Community Reach", detail: "Individuals engaged across Ventura, Oxnard, Camarillo, Thousand Oaks, Simi Valley, Ojai & Moorpark." },
    { value: "25,000+", label: "Digital Audience", detail: "Followers and regional subscribers reached through partner spotlights and campaign storytelling." },
    { value: "10 Cities", label: "Countywide Footprint", detail: "Sole 501(c)(3) operating a physical LGBTQ+ Community Resource Center across Ventura County." },
    { value: "501(c)(3)", label: "EIN 46-5312131", detail: "100% local tax-deductible investment powering free HIV/STI screenings and Rainbow Umbrella youth spaces." }
  ],
  activationPathways: [
    {
      title: "Employee DEI & Volunteering",
      desc: "Engage your workforce with tailored DEI workshops, corporate volunteer days, and Pride mobilization.",
      image: "/images/media/audience-mx45ok39.webp"
    },
    {
      title: "Signature Program Underwriting",
      desc: "Align directly with Rainbow Umbrella youth mentorship, Diversity SHINES clinical care, or Pride Prom.",
      image: "/images/shines-screening.jpg"
    },
    {
      title: "Multi-Year Strategic Alliances",
      desc: "Co-create custom multi-year agreements aligned with your CSR goals, foundation guidelines, and regional footprint.",
      image: "/images/media/pride-month-2024-3-mx5ot3w7.webp"
    }
  ],
  documentsEyebrow: "DOWNLOADS & MATERIALS",
  sectionTitle: "Official Sponsorship Documents & Packets",
  sectionSubtitle: "Explore our official 2027 corporate partnership opportunities, investment tier breakdowns, and strategic community impact blueprints. View online or download official PDFs.",
  contactEyebrow: "BESPOKE PARTNERSHIP ACTIVATIONS",
  contactCardTitle: "Direct Partnership Contacts",
  contactHeading: "Ready to Discuss a Corporate Partnership?",
  contactSubtitle: "Our leadership and community development team works directly with corporate sponsors to create tailored engagement packages, employee volunteer days, and premier brand recognition.",
  gemNote: "Corporate sponsorship packages are distinct from our individual GEM Membership recurring donor program. Corporate packages include event branding, volunteer activations, and marketing alignments.",
  contactCtaText: "Contact Partnership Team",
  contactEmail: "info@diversitycollective.org",
  contactPhone: "(805) 644-LGBT (5428)",
  contactAddress: "2471 Portola Road, Suite 100, Ventura, CA 93003"
};

// Sponsorship document seed is intentionally empty.
// Real sponsorship PDFs are uploaded and managed via the Admin Panel (Sponsorship Manager).
// Do NOT add placeholder documents here — they would reappear after every liveSync poll
// overwriting any real documents the admin has uploaded.
export const DEFAULT_SPONSORSHIP_DOCUMENTS = [];

export function mergeSponsorshipDocumentsWithDefaults(savedDocs = [], defaultDocs = DEFAULT_SPONSORSHIP_DOCUMENTS, deletedIds = []) {
  const seed = Array.isArray(defaultDocs) && defaultDocs.length > 0 ? defaultDocs : DEFAULT_SPONSORSHIP_DOCUMENTS;
  const deletedSet = new Set(Array.isArray(deletedIds) ? deletedIds.map(d => String(d).trim().toLowerCase()) : []);

  if (!Array.isArray(savedDocs) || savedDocs.length === 0) {
    return seed.filter(d => !deletedSet.has(String(d.id || '').toLowerCase()));
  }

  const result = [];
  const seenIds = new Set();

  for (const doc of savedDocs) {
    if (!doc || typeof doc !== 'object') continue;
    const id = String(doc.id || '').trim();
    if (id && !deletedSet.has(id.toLowerCase()) && !seenIds.has(id.toLowerCase())) {
      seenIds.add(id.toLowerCase());
      const seedMatch = seed.find(s => String(s.id).toLowerCase() === id.toLowerCase());
      result.push({
        ...(seedMatch || {}),
        ...doc,
        id,
        displayOrder: typeof doc.displayOrder === 'number' ? doc.displayOrder : (result.length + 1)
      });
    }
  }

  for (const doc of seed) {
    const id = String(doc.id || '').trim();
    if (id && !deletedSet.has(id.toLowerCase()) && !seenIds.has(id.toLowerCase())) {
      seenIds.add(id.toLowerCase());
      result.push({
        ...doc,
        displayOrder: typeof doc.displayOrder === 'number' ? doc.displayOrder : (result.length + 1)
      });
    }
  }

  return result.sort((a, b) => (Number(a.displayOrder) || 0) - (Number(b.displayOrder) || 0));
}

export const INITIAL_CMS_DATA = {
  version: '3.1',
  lastUpdated: new Date().toISOString(),
  settings: {
    name: orgInfo.name || "Diversity Collective Ventura County",
    tagline: orgInfo.tagline || "You Are Always Welcome Here.",
    mission: orgInfo.mission || "Providing advocacy, visibility, safety, and wellness for the LGBTQ+ community.",
    ein: orgInfo.ein || "46-5312131",
    caCorpNumber: orgInfo.caCorpNumber || "C3666108",
    phone: orgInfo.phone || "(805) 644-LGBT (5428)",
    phoneRaw: orgInfo.phoneRaw || "+18056445428",
    voicemailOnly: Boolean(orgInfo.voicemailOnly || false),
    email: orgInfo.email || "info@diversitycollective.org",
    address: orgInfo.address?.full || "2471 Portola Road, Suite 100, Ventura, CA 93003",
    googleMapsUrl: orgInfo.address?.googleMapsUrl || "",
    hours: orgInfo.hours || "1:00 PM – 5:00 PM Weekdays (Drop-ins & Supplies; HIV/STI Screenings 1st Mon 3–7 PM)",
    emergencyCrisisNotice: "24/7 LGBTQ+ Suicide & Crisis Lifeline: Dial 988 or text 'START' to 678-678 (Trevor Project).",
    bannerAlertActive: true,
    bannerAlertText: "Center Open Today · Mon–Fri 1:00 PM – 5:00 PM · HIV/STI Screenings 1st Mon 3–7 PM",
    bannerAlertLink: "/events",
    donationUrl: orgInfo.donationUrl || "/donate",
    zeffyDonationUrl: orgInfo.zeffyDonationUrl || "https://www.zeffy.com/en-US/donation-form/donate-to-change-lives-30236",
    zeffyGeneralUrl: orgInfo.zeffyGeneralUrl || orgInfo.zeffyDonationUrl || "https://www.zeffy.com/en-US/donation-form/donate-to-change-lives-30236",
    zeffyGemUrl: orgInfo.zeffyGemUrl || "https://www.zeffy.com/en-US/donation-form/gem",
    volunteerUrl: orgInfo.volunteerUrl || "/volunteer",
    facebook: orgInfo.socials?.facebook || "https://www.facebook.com/diversitycollectivevc",
    instagram: orgInfo.socials?.instagram || "https://www.instagram.com/diversitycollectivevc",
    youtube: orgInfo.socials?.youtube || "https://www.youtube.com/@diversitycollectivevc",
    showOperationalStaff: true
  },
  programs: programsList || [],
  weeklySchedule: DEFAULT_WEEKLY_SCHEDULE,
  events: normalizeCmsEventList(liveEvents || []),
  news: (newsArticles || []).map((n, i) => ({
    id: n.id || n.slug || `news-${i}`,
    ...n,
    body: n.body || n.content || '',
    content: n.content || (Array.isArray(n.body) ? n.body.join('\n\n') : (n.body || n.excerpt || ''))
  })),
  resources: resourcesDirectory || [],
  sponsors: sponsorsList || [],
  trainings: trainingCourses || [],
  communityGroups: communityGroups || [],
  staff: [
    ...(staffMembers || []).map((s, idx) => {
      const photo = s.photo || s.image || '/images/volunteers.jpg';
      return {
        ...s,
        id: s.id || `staff-${(s.slug || s.name || idx).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        slug: s.slug || (s.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        category: 'staff',
        title: s.title || s.role || 'Staff Member',
        role: s.role || s.title || 'Staff Member',
        photo,
        image: photo
      };
    }),
    ...(boardMembers || []).map((b, idx) => {
      const photo = b.photo || b.image || '/images/volunteers.jpg';
      return {
        ...b,
        id: b.id || `board-${(b.slug || b.name || idx).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        slug: b.slug || (b.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        category: 'board',
        title: b.title || b.role || 'Board Member',
        role: b.role || b.title || 'Board Member',
        photo,
        image: photo
      };
    })
  ],
  businesses: businessDirectorySeed || [],
  customKnowledge: [],
  gallery: galleryPhotos || [],
  deletedGallery: [],
  memoryLane: memoryLaneMilestones || [],
  podcasts: podcastsSeed || [],
  deletedPodcasts: [],
  trainingPageContent: DEFAULT_TRAINING_PAGE_CONTENT,
  sponsorshipDocuments: DEFAULT_SPONSORSHIP_DOCUMENTS,
  sponsorshipPageContent: DEFAULT_SPONSORSHIP_PAGE_CONTENT,
  deletedSponsorshipDocuments: [],
  mediaSuggestions: [
    {
      id: 'sug-seed-1',
      topic: 'Amplifying Queer Small Businesses in Ventura County',
      category: 'Community Stories',
      name: 'Elena Torres',
      email: 'elena@venturabakery.com',
      guestRecommendation: 'Marco & Sofia (Main St. Collective)',
      linkUrl: 'https://diversitycollective.org/directory',
      description: 'A conversation about navigating storefront challenges, local customer allyship, and how the DCVC directory boosted community foot traffic.',
      status: 'new',
      createdAt: '2026-11-18T14:30:00.000Z'
    },
    {
      id: 'sug-seed-2',
      topic: 'Youth Mental Health & Affirming Spaces in High Schools',
      category: 'Youth Voices',
      name: 'Jordan Hayes',
      email: 'jordan.h@vcu.edu',
      guestRecommendation: 'Rainbow Umbrella Youth Peer Leads',
      linkUrl: 'https://diversitycollective.org/programs/rainbow-umbrella',
      description: 'Discussing our latest youth center peer group findings, safe space stickers, and school counselor collaborations across Oxnard and Simi Valley.',
      status: 'reviewed',
      createdAt: '2026-11-15T10:15:00.000Z'
    },
    {
      id: 'sug-seed-3',
      topic: 'Frontline Healthcare Equity & LGBTQ+ Patient Dignity',
      category: 'Health & Wellness',
      name: 'Dr. Alicia Vance',
      email: 'avance@coastalclinic.org',
      guestRecommendation: 'Diversity SHINES Clinical Outreach Nurses',
      linkUrl: 'https://diversitycollective.org/programs/diversity-shines',
      description: 'Practical strategies for clinics and care centers to implement gender-affirming intake workflows and non-stigmatizing medical consultations.',
      status: 'in_production',
      createdAt: '2026-11-10T09:00:00.000Z'
    }
  ]
};

const LEGACY_EVENT_FALLBACK_IMAGES = new Set([
  '/images/youth-umbrella.jpg',
  '/images/shines-screening.jpg',
  '/images/community-gathering.jpg',
  '/images/hero-community.jpg',
  '/images/crc-building.jpg',
  '/images/volunteers.jpg',
  '/images/little-unicorns.png'
]);

function isLegacyOrEmptyEventImage(img) {
  const clean = String(img || '').trim();
  return !clean || LEGACY_EVENT_FALLBACK_IMAGES.has(clean);
}

function findMatchingProgramOrGroupImage(evt, programs = [], groups = []) {
  const title = String(evt?.title || '').toLowerCase().trim();
  const slug = String(evt?.slug || '').toLowerCase().trim();
  const email = String(evt?.contactEmail || '').toLowerCase().trim();
  if (!title && !slug) return null;

  const matchedGroup = groups.find((g) => {
    const gName = String(g?.name || g?.title || '').toLowerCase().trim();
    const gSlug = String(g?.slug || '').toLowerCase().trim();
    if (!gName && !gSlug) return false;
    if (gName && (title === gName || title.includes(gName) || gName.includes(title))) return true;
    if (gSlug && slug && (slug.includes(gSlug) || (title.includes('transverse') && gSlug.includes('transverse')))) return true;
    if (title === 'pflag' && gSlug.includes('pflag')) return true;
    return false;
  });

  if (matchedGroup) {
    const gImg = matchedGroup.image || (Array.isArray(matchedGroup.images) && matchedGroup.images[0]);
    if (gImg && !isLegacyOrEmptyEventImage(gImg)) {
      return {
        image: gImg,
        images: Array.isArray(matchedGroup.images) && matchedGroup.images.length > 0 ? matchedGroup.images : [gImg]
      };
    }
  }

  const matchedProg = programs.find((p) => {
    const pTitle = String(p?.title || '').toLowerCase().trim();
    const pSlug = String(p?.slug || '').toLowerCase().trim();
    if (!pTitle && !pSlug) return false;
    if (pTitle && (title === pTitle || title.includes(pTitle) || pTitle.includes(title))) return true;
    if (pSlug && slug && slug.includes(pSlug)) return true;
    if (pSlug === 'diversity-shines' && (title.includes('hiv') || title.includes('sti') || email.includes('shines'))) return true;
    if (pSlug === 'transverse' && title.includes('transverse')) return true;
    if (pSlug === 'pflag-ventura' && title === 'pflag') return true;
    return false;
  });

  if (matchedProg) {
    const pImg = matchedProg.heroImage || matchedProg.image || (Array.isArray(matchedProg.images) && matchedProg.images[0]);
    if (pImg && !isLegacyOrEmptyEventImage(pImg)) {
      return {
        image: pImg,
        images: Array.isArray(matchedProg.images) && matchedProg.images.length > 0 ? matchedProg.images : [pImg]
      };
    }
  }

  return null;
}

const STALE_OXNARD_VENUES = new Set([
  'downtown ventura (the palomino & partner venues)',
  'oxnard performing arts center',
  'cal lutheran university',
  'ventura college — guthrie hall',
  'ventura college guthrie hall & partner community venues'
]);

function normalizeOxnardVenueEvent(evt) {
  const id = String(evt?.id || '').toLowerCase().trim();
  const slug = String(evt?.slug || '').toLowerCase().trim();
  const isPrideProm = id === 'pride-prom' || slug === 'pride-prom';
  const isTdor =
    id === 'historical-tdor-2026' ||
    id === 'transgender-day-of-remembrance' ||
    slug === 'transgender-day-of-remembrance-2026';
  if (!isPrideProm && !isTdor) return evt;

  const locLower = String(evt?.location || '').toLowerCase().trim();
  const tagLower = String(evt?.tagline || '').toLowerCase().trim();
  const next = { ...evt };
  if (STALE_OXNARD_VENUES.has(locLower)) {
    next.location = 'Oxnard Performing Arts';
  }
  if (STALE_OXNARD_VENUES.has(tagLower)) {
    next.tagline = isPrideProm
      ? 'An Unforgettable, Affirming Night for LGBTQ+ Youth'
      : 'Honoring Victims of Violence & Celebrating Trans Resilience';
  }
  if (isTdor && String(next.address || '').includes('4667 Telegraph Rd')) {
    next.address = 'Oxnard, CA';
  }
  if (isTdor && next.registrationUrl === '/events') {
    next.registrationUrl = null;
  }
  return next;
}

class CmsStoreEngine {
  constructor() {
    this.listeners = new Set();
    this.data = this.loadData();

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (e) => {
        if (e.key === CMS_STORAGE_KEY && e.newValue) {
          try {
            const parsed = JSON.parse(e.newValue);
            this.data = {
              ...INITIAL_CMS_DATA,
              ...parsed,
              deletedEvents: parsed.deletedEvents || [],
              events: mergeEventsWithDefaults(parsed.events, INITIAL_CMS_DATA.events, parsed.deletedEvents || [])
            };
            this.notify();
          } catch (err) {
            console.error('[CMS Store] Cross-tab parse error:', err);
          }
        }
      });

      window.addEventListener(SYNC_EVENTS.CMS_CHANGED, (e) => {
        if (e.detail && e.detail._fromCmsStore) return;
        const fromStorage = this.loadData();
        if (e.detail && typeof e.detail === 'object' && !Array.isArray(e.detail)) {
          this.data = {
            ...fromStorage,
            ...e.detail,
            settings: { ...(fromStorage.settings || {}), ...(e.detail.settings || {}) }
          };
        } else {
          this.data = fromStorage;
        }
        this.notify();
      });

      // 1. Fetch live published site state from Cloudflare Worker backend on startup.
      // Only hydrate from Sanity AFTER live backend fetch settles and reports no published state.
      fetchAndApplyLiveSiteState()
        .catch(() => {})
        .finally(() => {
          setTimeout(() => {
            if (!hasPublishedSiteState()) {
              this.syncFromSanity().catch(() => {});
            }
          }, 350);
        });

      // 2. Poll server state on tab focus / visibility
      window.addEventListener('focus', () => {
        fetchAndApplyLiveSiteState().catch(() => {});
      });
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
          fetchAndApplyLiveSiteState().catch(() => {});
        }
      });
    }
  }

  /**
   * Hydrate live website content, hero, theme, section order, and Sanity CDN images
   * directly from Sanity's Edge APICDN (`apicdn.sanity.io`).
   */
  async syncFromSanity(force = false) {
    if (typeof window === 'undefined') return null;
    if (!force && hasPublishedSiteState()) return this.data;
    if (this._syncPromise && !force) return this._syncPromise;

    this._syncPromise = (async () => {
      const sanityData = await fetchAllSanityWebsiteData();
      if (!sanityData) return null;
      if (!force && hasPublishedSiteState()) return this.data;

      const preloadUrls = [];
      const fallbackMap = (arr = [], key = 'slug') =>
        new Map(arr.map((item) => [item[key] || item.name || item.title, item]));

      const progFallbacks = fallbackMap(programsList, 'slug');
      const evtFallbacks = fallbackMap(liveEvents, 'slug');
      const boardFallbacks = fallbackMap(boardMembers, 'name');
      const staffFallbacks = fallbackMap(staffMembers, 'name');
      const sponsorFallbacks = fallbackMap(sponsorsList, 'name');
      const newsFallbacks = fallbackMap(newsArticles, 'slug');
      const galFallbacks = fallbackMap(galleryPhotos, 'title');

      const nextData = { ...this.data };

      // 1. Programs
      if (Array.isArray(sanityData.programs) && sanityData.programs.length > 0) {
        const sanityPrograms = sanityData.programs.map((p) => {
          const fb = progFallbacks.get(p.slug) || {};
          const img = p.heroImage
            ? optimizeSanityImageUrl(p.heroImage, { width: 1200, quality: 85 })
            : fb.heroImage || '/images/hero-community.jpg';
          if (img.includes('cdn.sanity.io')) preloadUrls.push(img);
          return {
            ...fb,
            id: p._id,
            slug: p.slug,
            title: p.title,
            chapter: p.chapter || fb.chapter,
            tagline: p.tagline || fb.tagline,
            summary: p.summary || fb.summary,
            description: p.description || fb.description,
            audience: p.audience || fb.audience,
            audienceColor: p.audienceColor || fb.audienceColor || fb.accent || '#7E22CE',
            schedule: p.schedule || fb.schedule,
            location: p.location || fb.location,
            contactEmail: p.contactEmail || fb.contactEmail,
            contactPhone: p.contactPhone || fb.contactPhone,
            accent: p.accentColor || fb.accent || '#5A1E65',
            imageFit: p.imageFit || fb.imageFit || 'cover',
            heroImage: img,
            amenities: Array.isArray(p.amenities) && p.amenities.length > 0 ? p.amenities : (fb.amenities || []),
            ctaText: fb.ctaText || `Explore ${p.title}`,
            ctaLink: `/programs/${p.slug}`
          };
        });

        // Retain custom programs created by users, merged with Sanity seed programs
        nextData.programs = mergeProgramsWithDefaults(
          this.data.programs,
          sanityPrograms,
          this.data.deletedPrograms || []
        );
      }

      // 2. Events
      if (Array.isArray(sanityData.events) && sanityData.events.length > 0) {
        nextData.events = normalizeCmsEventList(sanityData.events.map((e) => {
          const fb = evtFallbacks.get(e.slug) || {};
          const img = e.image
            ? optimizeSanityImageUrl(e.image, { width: 1200, quality: 85 })
            : fb.image || '/images/community-gathering.jpg';
          if (img.includes('cdn.sanity.io')) preloadUrls.push(img);
          return normalizeCmsEvent({
            ...fb,
            id: e._id,
            slug: e.slug,
            title: e.title,
            date: e.date,
            month: e.month || fb.month,
            day: e.day || fb.day,
            year: e.year || fb.year,
            time: e.time || fb.time || 'Check schedule',
            category: e.category || fb.category || 'Support',
            location: e.location || fb.location,
            address: e.address || fb.address || e.location,
            description: e.description || fb.description,
            registrationUrl: e.registrationUrl || fb.registrationUrl || null,
            contactEmail: e.contactEmail || fb.contactEmail || 'info@diversitycollective.org',
            isRecurring: !!e.isRecurring,
            recurrenceRule: e.recurrenceRule || '',
            isCancelled: !!e.isCancelled,
            cancellationNotice: e.cancellationReason || '',
            featured: typeof e.featured === 'boolean' ? e.featured : !!fb.featured,
            image: img
          });
        }));
      }

      // 3. Board & Staff
      const nextBoard = (Array.isArray(sanityData.boardMembers) && sanityData.boardMembers.length > 0)
        ? sanityData.boardMembers.map((b) => {
            const fb = boardFallbacks.get(b.name) || {};
            const photo = b.photo
              ? optimizeSanityImageUrl(b.photo, { width: 600, quality: 85 })
              : fb.photo || fb.image || '/images/volunteers.jpg';
            if (photo.includes('cdn.sanity.io')) preloadUrls.push(photo);
            return {
              ...fb,
              id: b._id,
              slug: b.slug?.current || b.slug || fb.slug || getBoardMemberSlug(b),
              name: b.name,
              role: b.role,
              bio: b.bio || fb.bio || '',
              quote: b.quote || fb.quote || '',
              committee: b.committee || fb.committee || 'Board Governance & Stewardship',
              tenure: b.tenure || fb.tenure || 'Board of Directors',
              photo,
              image: photo,
              category: 'board',
              order: b.order || 99
            };
          })
        : (boardMembers || []).map((b) => ({ ...b, category: 'board' }));

      const nextStaff = (Array.isArray(sanityData.staffMembers) && sanityData.staffMembers.length > 0)
        ? sanityData.staffMembers.map((s) => {
            const fb = staffFallbacks.get(s.name) || {};
            const photo = s.photo
              ? optimizeSanityImageUrl(s.photo, { width: 600, quality: 85 })
              : fb.photo || '/images/volunteers.jpg';
            if (photo.includes('cdn.sanity.io')) preloadUrls.push(photo);
            return {
              ...fb,
              id: s._id,
              name: s.name,
              title: s.title,
              role: s.title,
              department: s.department || fb.department || 'Operations',
              bio: s.bio || fb.bio || '',
              email: s.email || fb.email || 'info@diversitycollective.org',
              photo,
              category: 'staff',
              order: s.order || 99
            };
          })
        : (staffMembers || []).map((s) => ({ ...s, category: 'staff' }));

      nextData.staff = [...nextStaff, ...nextBoard];

      // 4. Sponsors
      if (Array.isArray(sanityData.sponsors) && sanityData.sponsors.length > 0) {
        nextData.sponsors = sanityData.sponsors.map((sp) => {
          const fb = sponsorFallbacks.get(sp.name) || {};
          const logo = sp.logo
            ? optimizeSanityImageUrl(sp.logo, { width: 600, quality: 90 })
            : fb.logo || '/images/logo-square.png';
          return {
            ...fb,
            id: sp._id,
            name: sp.name,
            shortName: sp.shortName || fb.shortName || sp.name,
            tier: sp.tier || fb.tier || 'Community Ally',
            role: sp.role || fb.role || '',
            url: sp.url || fb.url || 'https://diversitycollective.pages.dev',
            logo
          };
        });
      }

      // 5. News Articles
      if (Array.isArray(sanityData.newsArticles) && sanityData.newsArticles.length > 0) {
        const deletedNewsSet = new Set((this.data?.deletedNews || []).map(d => String(d).toLowerCase().trim()));
        nextData.news = sanityData.newsArticles
          .filter(n => {
            const cleanId = String(n._id || '').toLowerCase().trim();
            const cleanSlug = String(n.slug || '').toLowerCase().trim();
            return (!cleanId || !deletedNewsSet.has(cleanId)) && (!cleanSlug || !deletedNewsSet.has(cleanSlug));
          })
          .map((n) => {
            const fb = newsFallbacks.get(n.slug) || {};
            const img = n.mainImage
              ? optimizeSanityImageUrl(n.mainImage, { width: 1200, quality: 85 })
              : fb.image || fb.heroImage || '/images/community-gathering.jpg';
            return {
              ...fb,
              id: n._id,
              slug: n.slug,
              title: n.title,
              date: n.publishedAt ? new Date(n.publishedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : fb.date,
              excerpt: n.excerpt || fb.excerpt || '',
              author: n.author || fb.author || 'DCVC Communications Team',
              readingTime: n.readingTime || fb.readingTime || '4 min read',
              content: n.body || fb.content || '',
              image: img
            };
          });
      }

      // 6. Gallery Items (Instant Sanity CDN!)
      if (Array.isArray(sanityData.galleryItems) && sanityData.galleryItems.length > 0) {
        nextData.gallery = sanityData.galleryItems.map((g, idx) => {
          const fb = galFallbacks.get(g.title) || {};
          const img = g.image
            ? optimizeSanityImageUrl(g.image, { width: 1400, quality: 85 })
            : fb.image || '/images/community-gathering.jpg';
          if (idx < 4 && img.includes('cdn.sanity.io')) preloadUrls.push(img);
          return {
            ...fb,
            id: g._id || fb.id || `gal-${idx + 1}`,
            title: g.title,
            category: g.eventTag || fb.category || 'Center & Community',
            year: g.year || fb.year || '2026',
            quote: g.caption || fb.quote || '',
            description: g.alt || g.caption || fb.description || g.title,
            image: img
          };
        });
      }

      // 7. Resources
      if (Array.isArray(sanityData.resources) && sanityData.resources.length > 0) {
        nextData.resources = groupSanityResources(sanityData.resources);
      }

      // 8. Training Modules
      if (Array.isArray(sanityData.trainingModules) && sanityData.trainingModules.length > 0) {
        nextData.trainings = sanityData.trainingModules.map((t) => ({
          id: t._id,
          code: t.code,
          slug: t.slug,
          title: t.title,
          duration: t.duration || 'Tailored Session',
          targetAudience: t.audience || '',
          format: t.format || ['In-Person', 'Virtual', 'Hybrid'],
          summary: t.description || '',
          learningObjectives: t.learningObjectives || [],
          materials: t.curriculum || [],
          ceus: t.ceus || '',
          feeStructure: t.feeStructure || ''
        }));
      }

      // 9. Site Settings, Hero, Theme Colors & Section Order
      const ss = sanityData.siteSettings;
      if (ss && (!hasPublishedSiteState() || force)) {
        nextData.settings = {
          ...nextData.settings,
          name: ss.orgName || nextData.settings.name,
          tagline: ss.tagline || nextData.settings.tagline,
          mission: ss.mission || nextData.settings.mission,
          ein: ss.ein || nextData.settings.ein,
          phone: ss.phone || nextData.settings.phone,
          email: ss.email || nextData.settings.email,
          address: ss.address || nextData.settings.address,
          hours: ss.hours || nextData.settings.hours,
          facebook: ss.socials?.facebook || nextData.settings.facebook,
          instagram: ss.socials?.instagram || nextData.settings.instagram,
          youtube: ss.socials?.youtube || nextData.settings.youtube,
          bannerAlertActive:
            typeof ss.announcementBanner?.enabled === 'boolean'
              ? ss.announcementBanner.enabled
              : nextData.settings.bannerAlertActive,
          bannerAlertText: ss.announcementBanner?.text || nextData.settings.bannerAlertText,
          bannerAlertLink: ss.announcementBanner?.linkUrl || nextData.settings.bannerAlertLink
        };

        // Sync Hero Props & Section Order from Sanity only if no Admin layout/hero exists locally
        const hasLocalLayout = Boolean(localStorage.getItem(LAYOUT_STORAGE_KEY));
        const hasLocalHero = Boolean(localStorage.getItem(HERO_THEME_STORAGE_KEY));
        if (!hasLocalLayout) {
          try {
            let nextBlocks = normalizePageLayoutBlocks(DEFAULT_PAGE_BLOCKS);
            const existingByType = new Map(nextBlocks.map((b) => [b.type, b]));

            const sanityHasPartnerships = Array.isArray(ss.sections) && ss.sections.some((s) => s.sectionId === 'partnerships_section');
            if (Array.isArray(ss.sections) && ss.sections.length > 0 && sanityHasPartnerships) {
              nextBlocks = ss.sections.map((sec, idx) => {
                const matched = existingByType.get(sec.sectionId);
                return {
                  id: matched?.id || `block-${sec.sectionId || idx}`,
                  type: sec.sectionId,
                  title: sec.label || matched?.title || sec.sectionId,
                  label: sec.label || matched?.label || matched?.title || sec.sectionId,
                  enabled: sec.visible !== false,
                  props: { ...(matched?.props || {}) }
                };
              });
            } else if (Array.isArray(ss.sections) && ss.sections.length > 0) {
              // Legacy Sanity document predates partnerships_section — keep updated homepage order
              // while syncing label & visibility overrides cleanly for matching blocks
              const sanityById = new Map(ss.sections.map((s) => [s.sectionId, s]));
              nextBlocks = nextBlocks.map((block) => {
                const sec = sanityById.get(block.type);
                if (!sec) return block;
                return {
                  ...block,
                  title: sec.label || block.title,
                  label: sec.label || block.label || block.title,
                  enabled: sec.visible !== false
                };
              });
            }

            if (ss.hero) {
              const rawHeroImg = ss.hero.spotlightImage || '';
              const isFakeSanityPlaceholder = rawHeroImg.includes('ed0c2b37e815c37ac76709667f68329a0ffbe600');
              const heroImg = rawHeroImg && !isFakeSanityPlaceholder
                ? optimizeSanityImageUrl(rawHeroImg, { width: 1400, quality: 88 })
                : null;
              if (heroImg) preloadUrls.unshift(heroImg);

              const heroPatch = {
                ...(ss.hero.titleLine1 ? { titleLine1: ss.hero.titleLine1 } : {}),
                ...(ss.hero.titleAccentWord ? { titleAccentWord: ss.hero.titleAccentWord } : {}),
                ...(ss.hero.titleLine2 ? { titleLine2: ss.hero.titleLine2 } : {}),
                ...(ss.hero.subtitle ? { subtitle: ss.hero.subtitle, description: ss.hero.subtitle } : {}),
                ...(ss.hero.primaryCtaText ? { primaryCtaText: ss.hero.primaryCtaText } : {}),
                ...(ss.hero.primaryCtaLink ? { primaryCtaLink: ss.hero.primaryCtaLink } : {}),
                ...(ss.hero.secondaryCtaText ? { secondaryCtaText: ss.hero.secondaryCtaText } : {}),
                ...(ss.hero.secondaryCtaLink ? { secondaryCtaLink: ss.hero.secondaryCtaLink } : {}),
                ...(ss.hero.emailAddress ? { emailAddress: ss.hero.emailAddress } : {}),
                ...(heroImg ? { spotlightImage: heroImg, photoUrl: heroImg } : {}),
                ...(ss.hero.cardTitle ? { cardTitle: ss.hero.cardTitle } : {}),
                ...(ss.hero.cardSubtitle ? { cardSubtitle: ss.hero.cardSubtitle } : {}),
                ...(ss.hero.helplineText ? { helplineText: ss.hero.helplineText } : {})
              };

              const heroIdx = nextBlocks.findIndex((b) => b.type === 'hero_banner');
              if (heroIdx >= 0) {
                nextBlocks[heroIdx] = {
                  ...nextBlocks[heroIdx],
                  props: { ...(nextBlocks[heroIdx].props || {}), ...heroPatch }
                };
              }
            }

            nextBlocks = normalizePageLayoutBlocks(nextBlocks);
            if (nextBlocks.length > 0) {
              localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(nextBlocks));
              window.dispatchEvent(new Event(SYNC_EVENTS.LAYOUT_CHANGED));
            }
          } catch (err) {
            console.warn('[Sanity Sync] Layout merge skipped:', err.message);
          }
        }

        if (!hasLocalHero && ss.hero?.heroTheme) {
          setActiveHeroTheme(ss.hero.heroTheme);
        }

        // Sync Colors, Buttons & Fonts from Sanity only if no Admin theme is saved locally
        if (ss.theme && !localStorage.getItem(THEME_STORAGE_KEY)) {
          try {
            const mergedTheme = {
              ...(ss.theme.btnPrimaryBg ? { btnPrimaryBg: ss.theme.btnPrimaryBg, btnPrimaryBgGradient: ss.theme.btnPrimaryBg } : {}),
              ...(ss.theme.btnPrimaryText ? { btnPrimaryText: ss.theme.btnPrimaryText } : {}),
              ...(ss.theme.btnSecondaryBg ? { btnSecondaryBg: ss.theme.btnSecondaryBg } : {}),
              ...(ss.theme.btnSecondaryText ? { btnSecondaryText: ss.theme.btnSecondaryText } : {}),
              ...(ss.theme.btnDonateBg ? { btnDonateBg: ss.theme.btnDonateBg } : {}),
              ...(ss.theme.btnDonateText ? { btnDonateText: ss.theme.btnDonateText } : {}),
              ...(ss.theme.navBtnText ? { navBtnText: ss.theme.navBtnText } : {}),
              ...(ss.theme.navBtnActiveBg ? { navBtnActiveBg: ss.theme.navBtnActiveBg } : {}),
              ...(ss.theme.navBtnActiveText ? { navBtnActiveText: ss.theme.navBtnActiveText } : {}),
              ...(ss.theme.btnPrimaryRadius ? { btnPrimaryRadius: ss.theme.btnPrimaryRadius } : {}),
              ...(ss.theme.cardRadius ? { cardRadius: ss.theme.cardRadius } : {}),
              ...(ss.theme.headingFont ? { headingFont: ss.theme.headingFont } : {}),
              ...(ss.theme.bodyFont ? { bodyFont: ss.theme.bodyFont } : {})
            };
            localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(mergedTheme));
            window.dispatchEvent(new CustomEvent('SITE_THEME_UPDATED', { detail: mergedTheme }));
            window.dispatchEvent(new CustomEvent(SYNC_EVENTS.THEME_CHANGED, { detail: mergedTheme }));
          } catch (err) {
            console.warn('[Sanity Sync] Theme merge skipped:', err.message);
          }
        }
      }

      if (preloadUrls.length > 0) preloadImageUrls(preloadUrls);
      this.saveData(nextData, { broadcast: false });
      return nextData;
    })();

    return this._syncPromise;
  }

  getAllData() {
    return this.data;
  }

  getSponsors() {
    return this.data.sponsors || sponsorsList || [];
  }

  getTrainings() {
    return this.data.trainings || trainingCourses || [];
  }

  getBoardMembers() {
    const deletedSet = new Set((this.data?.deletedStaff || []).map(d => String(d).trim().toLowerCase()));
    const rawBoard = this.getStaff().filter((s) => s.category === 'board');
    const baseList = rawBoard.length > 0 ? rawBoard : (deletedSet.size > 0 ? [] : (boardMembers || []));

    const isMemberDeleted = (name, slug, id) => {
      const n = String(name || '').trim().toLowerCase();
      const s = String(slug || n.replace(/[^a-z0-9]+/g, '-')).trim().toLowerCase();
      const i = String(id || '').trim().toLowerCase();
      return (
        deletedSet.has(n) ||
        deletedSet.has(s) ||
        (i && deletedSet.has(i)) ||
        deletedSet.has(`board-${s}`) ||
        deletedSet.has(`staff-${s}`)
      );
    };

    // 1. First get the approved board members in requested order, unless deleted:
    const orderedApproved = APPROVED_BOARD_ORDER.map((name) => {
      if (deletedSet.has(name) || deletedSet.has(`board-${name.replace(/[^a-z0-9]+/g, '-')}`)) {
        return null;
      }
      const match = baseList.find(m => {
        if (!m || !m.name) return false;
        const mNorm = m.name.trim().toLowerCase();
        const mSlug = String(m.slug || mNorm.replace(/[^a-z0-9]+/g, '-')).toLowerCase();
        return mNorm === name || mSlug === name.replace(/[^a-z0-9]+/g, '-');
      });
      if (match) {
        if (isMemberDeleted(match.name, match.slug, match.id)) return null;
        const override = lookupStaffImageOverride(match.name, match.slug, match.id);
        const photo = override || match.photo || match.image || '/images/volunteers.jpg';
        return { ...match, category: 'board', photo, image: photo };
      }
      const seedMatch = (boardMembers || []).find(m => m.name && m.name.trim().toLowerCase() === name);
      if (seedMatch) {
        if (isMemberDeleted(seedMatch.name, seedMatch.slug, seedMatch.id)) return null;
        const override = lookupStaffImageOverride(seedMatch.name, seedMatch.slug, seedMatch.id);
        const photo = override || seedMatch.photo || seedMatch.image || '/images/volunteers.jpg';
        return { ...seedMatch, category: 'board', photo, image: photo };
      }
      return null;
    }).filter(Boolean);

    const seen = new Set();
    for (const m of orderedApproved) {
      if (m.name) seen.add(m.name.trim().toLowerCase());
      if (m.id) seen.add(String(m.id).trim().toLowerCase());
      if (m.slug) seen.add(String(m.slug).trim().toLowerCase());
    }

    // 2. Append newly added or edited board members from baseList (excluding deleted, operational staff, or duplicates)
    const customBoard = [];
    for (const b of baseList) {
      if (!b || !b.name) continue;
      const norm = b.name.trim().toLowerCase();
      const slug = String(b.slug || norm.replace(/[^a-z0-9]+/g, '-')).toLowerCase();
      const id = b.id ? String(b.id).trim().toLowerCase() : '';

      if (isMemberDeleted(b.name, b.slug, b.id)) continue;
      if (norm === 'tess allen' || KNOWN_OPERATIONAL_STAFF.has(norm) || APPROVED_BOARD_SET.has(norm)) continue;
      if (seen.has(norm) || (id && seen.has(id)) || (slug && seen.has(slug))) continue;
      if (b.category !== 'board') continue;

      seen.add(norm);
      if (id) seen.add(id);
      if (slug) seen.add(slug);

      const override = lookupStaffImageOverride(b.name, b.slug, b.id);
      const photo = override || b.photo || b.image || '/images/volunteers.jpg';
      customBoard.push({ ...b, category: 'board', photo, image: photo });
    }

    return [...orderedApproved, ...customBoard];
  }

  getStaffMembers() {
    const deletedSet = new Set((this.data?.deletedStaff || []).map(d => String(d).trim().toLowerCase()));
    const rawStaff = this.getStaff().filter((s) => s.category === 'staff');
    const baseList = rawStaff.length > 0 ? rawStaff : (deletedSet.size > 0 ? [] : (staffMembers || []));
    const seen = new Set();
    return baseList.filter(s => {
      if (!s || !s.name) return false;
      const norm = s.name.trim().toLowerCase();
      const slug = String(s.slug || norm.replace(/[^a-z0-9]+/g, '-')).toLowerCase();
      const id = s.id ? String(s.id).trim().toLowerCase() : '';
      if (deletedSet.has(norm) || deletedSet.has(slug) || (id && deletedSet.has(id))) return false;
      // Ensure board members never bleed into staff
      if (APPROVED_BOARD_SET.has(norm)) return false;
      if (seen.has(norm)) return false;
      seen.add(norm);
      return true;
    }).map(s => {
      const override = lookupStaffImageOverride(s.name, s.slug, s.id);
      const photo = override || s.photo || s.image || '/images/volunteers.jpg';
      return { ...s, photo, image: photo };
    });
  }

  loadData() {
    if (typeof localStorage === 'undefined') return INITIAL_CMS_DATA;
    try {
      const stored = localStorage.getItem(CMS_STORAGE_KEY);
      if (!stored) {
        this.saveData(INITIAL_CMS_DATA, { broadcast: false, publish: false });
        return INITIAL_CMS_DATA;
      }
      const parsed = replaceSanctuaryWithCenter(JSON.parse(stored));
      if (stored.includes('anctuary')) {
        try {
          localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(parsed));
        } catch {}
      }
      // Ensure all primary collections exist
      return {
        ...INITIAL_CMS_DATA,
        ...parsed,
        settings: { ...INITIAL_CMS_DATA.settings, ...(parsed.settings || {}) },
        programs: mergeProgramsWithDefaults(parsed.programs, INITIAL_CMS_DATA.programs, parsed.deletedPrograms || []),
        deletedPrograms: parsed.deletedPrograms || [],
        events: mergeEventsWithDefaults(parsed.events, INITIAL_CMS_DATA.events, parsed.deletedEvents || []),
        deletedEvents: parsed.deletedEvents || [],
        sponsors: parsed.sponsors || INITIAL_CMS_DATA.sponsors,
        trainings: parsed.trainings || INITIAL_CMS_DATA.trainings,
        communityGroups: (Array.isArray(parsed.communityGroups)
          ? parsed.communityGroups.filter(g => !(parsed.deletedCommunityGroups || []).includes(g?.id) && !(parsed.deletedCommunityGroups || []).includes(g?.slug))
          : INITIAL_CMS_DATA.communityGroups),
        deletedCommunityGroups: parsed.deletedCommunityGroups || [],
        news: mergeNewsWithDefaults(parsed.news, INITIAL_CMS_DATA.news, parsed.deletedNews || []),
        deletedNews: parsed.deletedNews || [],
        resources: normalizeResourcesDirectory(
          Array.isArray(parsed.resources) ? parsed.resources : null,
          INITIAL_CMS_DATA.resources,
          parsed.deletedResources || []
        ),
        deletedResources: parsed.deletedResources || [],
        staff: mergeStaffWithDefaults(parsed.staff, INITIAL_CMS_DATA.staff, parsed.deletedStaff || []),
        deletedStaff: parsed.deletedStaff || [],
        gallery: (Array.isArray(parsed.gallery)
          ? parsed.gallery.filter(g => !(parsed.deletedGallery || []).includes(g?.id))
          : INITIAL_CMS_DATA.gallery),
        deletedGallery: parsed.deletedGallery || [],
        memoryLane: parsed.memoryLane || INITIAL_CMS_DATA.memoryLane,
        podcasts: mergePodcastsWithDefaults(parsed.podcasts, INITIAL_CMS_DATA.podcasts, parsed.deletedPodcasts || []),
        deletedPodcasts: parsed.deletedPodcasts || [],
        trainingPageContent: {
          ...DEFAULT_TRAINING_PAGE_CONTENT,
          ...(parsed.trainingPageContent || {})
        },
        sponsorshipDocuments: mergeSponsorshipDocumentsWithDefaults(parsed.sponsorshipDocuments, INITIAL_CMS_DATA.sponsorshipDocuments, parsed.deletedSponsorshipDocuments || []),
        sponsorshipPageContent: {
          ...DEFAULT_SPONSORSHIP_PAGE_CONTENT,
          ...(parsed.sponsorshipPageContent || {})
        },
        deletedSponsorshipDocuments: parsed.deletedSponsorshipDocuments || [],
        specialEngagements: Array.isArray(parsed.specialEngagements)
          ? parsed.specialEngagements.filter(se => {
              const del = new Set((parsed.deletedSpecialEngagements || []).map(k => String(k || '').toLowerCase().trim()));
              const id = String(se?.id || '').toLowerCase().trim();
              const slug = String(se?.slug || '').toLowerCase().trim();
              return (!id || !del.has(id)) && (!slug || !del.has(slug));
            })
          : undefined,
        deletedSpecialEngagements: parsed.deletedSpecialEngagements || [],
        mediaSuggestions: parsed.mediaSuggestions || []
      };
    } catch {
      return INITIAL_CMS_DATA;
    }
  }

  saveData(data, { broadcast = true, publish = true, patchKeys = null } = {}) {
    const mergedDeletedEvents = Array.isArray(data.deletedEvents)
      ? Array.from(new Set(data.deletedEvents))
      : Array.from(new Set(this.data?.deletedEvents || []));
    const mergedDeletedGallery = Array.from(new Set([...(this.data?.deletedGallery || []), ...(data.deletedGallery || [])]));
    const deletedGallerySet = new Set(mergedDeletedGallery);
    const rawGallery = Array.isArray(data.gallery) ? data.gallery : (this.data?.gallery || INITIAL_CMS_DATA.gallery || []);
    const filteredGallery = rawGallery.filter(g => g && !deletedGallerySet.has(g.id));
    const existingGalleryIds = new Set(filteredGallery.map(g => g.id).filter(Boolean));
    const cachedApiAdditions = (this.cachedApiGalleryPhotos || []).filter(
      p => p && p.id && !deletedGallerySet.has(p.id) && !existingGalleryIds.has(p.id)
    );
    const mergedGallery = cachedApiAdditions.length > 0 ? [...cachedApiAdditions, ...filteredGallery] : filteredGallery;

    const mergedDeletedResources = Array.from(new Set([...(this.data?.deletedResources || []), ...(data.deletedResources || [])]));
    const normalizedResources = normalizeResourcesDirectory(
      data.resources !== undefined ? data.resources : this.data?.resources,
      INITIAL_CMS_DATA.resources,
      mergedDeletedResources
    );

    const cleanData = {
      ...data,
      programs: mergeProgramsWithDefaults(data.programs || this.data?.programs, INITIAL_CMS_DATA.programs, data.deletedPrograms || this.data?.deletedPrograms || []),
      events: mergeEventsWithDefaults(data.events || this.data?.events, INITIAL_CMS_DATA.events, mergedDeletedEvents),
      deletedEvents: mergedDeletedEvents,
      staff: mergeStaffWithDefaults(data.staff || this.data?.staff, INITIAL_CMS_DATA.staff, data.deletedStaff || this.data?.deletedStaff || []),
      sponsorshipDocuments: mergeSponsorshipDocumentsWithDefaults(data.sponsorshipDocuments || this.data?.sponsorshipDocuments, INITIAL_CMS_DATA.sponsorshipDocuments, data.deletedSponsorshipDocuments || this.data?.deletedSponsorshipDocuments || []),
      podcasts: mergePodcastsWithDefaults(data.podcasts !== undefined ? data.podcasts : this.data?.podcasts, INITIAL_CMS_DATA.podcasts, data.deletedPodcasts || this.data?.deletedPodcasts || []),
      deletedPodcasts: Array.from(new Set([...(this.data?.deletedPodcasts || []), ...(data.deletedPodcasts || [])])),
      news: mergeNewsWithDefaults(data.news !== undefined ? data.news : this.data?.news, INITIAL_CMS_DATA.news, data.deletedNews || this.data?.deletedNews || []),
      deletedNews: Array.from(new Set([...(this.data?.deletedNews || []), ...(data.deletedNews || [])])),
      resources: normalizedResources,
      deletedResources: mergedDeletedResources,
      deletedCommunityGroups: Array.from(new Set([...(this.data?.deletedCommunityGroups || []), ...(data.deletedCommunityGroups || [])])),
      deletedSpecialEngagements: Array.from(new Set([...(this.data?.deletedSpecialEngagements || []), ...(data.deletedSpecialEngagements || [])])),
      gallery: mergedGallery,
      deletedGallery: mergedDeletedGallery,
      sponsorshipPageContent: {
        ...DEFAULT_SPONSORSHIP_PAGE_CONTENT,
        ...(data.sponsorshipPageContent || this.data?.sponsorshipPageContent || {})
      },
      lastUpdated: new Date().toISOString()
    };
    this.data = cleanData;
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(this.data));
      } catch (err) {
        console.warn('[CMS Store] LocalStorage write error:', err);
      }
    }
    this.notify();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(SYNC_EVENTS.CMS_CHANGED, {
        detail: { ...this.data, _fromCmsStore: true }
      }));
    }
    if (broadcast) {
      let outboundCms = this.data;
      if (Array.isArray(patchKeys) && patchKeys.length > 0) {
        const partial = {};
        for (const k of patchKeys) {
          if (Object.prototype.hasOwnProperty.call(this.data, k)) {
            partial[k] = this.data[k];
          }
        }
        if (Object.keys(partial).length > 0) {
          outboundCms = partial;
        }
      }
      broadcastPatch({ cmsData: outboundCms });
      if (publish && typeof window !== 'undefined') {
        this.lastPublishPromise = publishAdminSitePatch({ cmsData: outboundCms }).catch((err) => ({
          success: false,
          syncedToServer: false,
          error: err?.message || 'Publish failed'
        }));
      }
    }
    return this.lastPublishPromise || Promise.resolve({ success: true, syncedToServer: false, localOnly: true });
  }

  waitForLastPublish() {
    return this.lastPublishPromise || Promise.resolve({ success: true, syncedToServer: false, localOnly: true });
  }

  notify() {
    this.listeners.forEach((listener) => {
      try {
        listener(this.data);
      } catch (e) {
        console.error('[CMS Store] Listener error:', e);
      }
    });
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  getData() {
    return {
      ...this.data,
      staffImageOverrides: getStaffImageOverrides()
    };
  }

  // --------------------------------------------------------------------------
  // Reset & Serialization
  // --------------------------------------------------------------------------
  resetToFactoryDefaults() {
    this.saveData(INITIAL_CMS_DATA);
    return INITIAL_CMS_DATA;
  }

  exportJson() {
    return JSON.stringify(this.data, null, 2);
  }

  importJson(jsonString) {
    try {
      const parsed = JSON.parse(jsonString);
      if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON structure');
      this.saveData(parsed);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  // --------------------------------------------------------------------------
  // Settings
  // --------------------------------------------------------------------------
  getSettings() {
    return this.data.settings;
  }

  saveSettings(updates) {
    const newSettings = { ...this.data.settings, ...updates };
    this.saveData({ ...this.data, settings: newSettings }, { patchKeys: ['settings'] });
    return newSettings;
  }

  // --------------------------------------------------------------------------
  // Programs CRUD
  // --------------------------------------------------------------------------
  getPrograms() {
    return mergeProgramsWithDefaults(this.data.programs, INITIAL_CMS_DATA.programs, this.data.deletedPrograms || []);
  }

  saveProgram(program) {
    if (!program || typeof program !== 'object') return this.getPrograms();

    const existing = mergeProgramsWithDefaults(this.data.programs, INITIAL_CMS_DATA.programs, this.data.deletedPrograms || []);

    const targetId = (program.id || program.originalId) ? String(program.id || program.originalId).trim() : null;
    const targetSlug = (program.slug || program.originalSlug) ? String(program.slug || program.originalSlug).trim() : null;

    const cleanTitle = (program.title || '').trim();
    const fallbackSlug = cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const progSlug = targetSlug || fallbackSlug || `program-${Date.now()}`;
    const progId = targetId || (progSlug ? `prog-${progSlug}` : `prog-${Date.now()}`);

    const hasExplicitImages = Array.isArray(program.images);
    const rawImages = hasExplicitImages ? program.images.filter(Boolean) : [];
    const explicitlyHidden = program.hideImage === true || (hasExplicitImages && rawImages.length === 0 && !program.heroImage && !program.image);
    const resolvedHero = explicitlyHidden
      ? ''
      : (rawImages.length > 0
          ? (program.heroImage && rawImages.includes(program.heroImage) ? program.heroImage : rawImages[0])
          : (program.heroImage || program.image || '/images/crc-building.jpg'));
    const syncedImages = explicitlyHidden
      ? []
      : (rawImages.length > 0
          ? [resolvedHero, ...rawImages.filter((u) => u !== resolvedHero)]
          : (resolvedHero ? [resolvedHero] : []));

    const normalizedProgram = {
      ...program,
      id: progId,
      slug: progSlug,
      title: cleanTitle || program.title || 'Untitled Program',
      tagline: program.tagline || '',
      chapter: program.chapter || `0${existing.length + 1}`,
      heroImage: resolvedHero,
      image: resolvedHero,
      images: syncedImages,
      hideImage: explicitlyHidden,
      imageFit: program.imageFit || 'contain',
      accent: program.accent || '#5A1E65',
      fontSize: program.fontSize || 'base',
      fontColor: program.fontColor || '#5A1E65',
      audience: program.audience || 'All LGBTQ+ community members and affirming allies',
      audienceColor: program.audienceColor || program.accent || '#7E22CE',
      schedule: program.schedule || 'Monday – Friday, 1:00 PM – 5:00 PM',
      location: program.location || '2471 Portola Road, Suite 100, Ventura, CA 93003',
      summary: program.summary || '',
      description: program.description || program.summary || '',
      amenities: Array.isArray(program.amenities) ? program.amenities : [],
      contactEmail: program.contactEmail || 'info@diversitycollective.org',
      contactPhone: program.contactPhone || '(805) 644-5428',
      ctaText: program.ctaText || 'Learn More',
      ctaLink: program.ctaLink || `/programs/${progSlug}`,
      active: program.active !== false
    };

    // STRICT matching: NEVER compare empty strings or undefined!
    const index = existing.findIndex(p => {
      if (targetId && p.id && String(p.id) === targetId) return true;
      if (targetSlug && p.slug && String(p.slug) === targetSlug) return true;
      if (cleanTitle && p.title && p.title.toLowerCase().trim() === cleanTitle.toLowerCase()) return true;
      if (progSlug && p.slug && String(p.slug) === progSlug) return true;
      return false;
    });

    if (index >= 0) {
      existing[index] = { ...existing[index], ...normalizedProgram };
    } else {
      existing.unshift(normalizedProgram);
    }

    // Propagate updated program images/framing to any matching duplicate/recurring program entries
    const matchTitle = (normalizedProgram.title || '').trim().toLowerCase();
    const updatedHero = normalizedProgram.heroImage;
    const updatedImages = Array.isArray(normalizedProgram.images) && normalizedProgram.images.length > 0
      ? normalizedProgram.images
      : (updatedHero ? [updatedHero] : []);
    const updatedFit = normalizedProgram.imageFit;
    for (let i = 0; i < existing.length; i++) {
      const p = existing[i];
      if (!p) continue;
      const sameTitle = matchTitle && p.title && p.title.trim().toLowerCase() === matchTitle;
      const sameSlug = progSlug && p.slug && String(p.slug) === progSlug;
      if (sameTitle || sameSlug) {
        existing[i] = {
          ...p,
          heroImage: updatedHero,
          image: updatedHero,
          images: updatedImages,
          ...(updatedFit ? { imageFit: updatedFit } : {})
        };
      }
    }

    const deleted = (this.data.deletedPrograms || []).filter(s => s !== normalizedProgram.slug && s !== normalizedProgram.id && s !== targetSlug && s !== targetId);
    let eventsChanged = false;
    const updatedEvents = Array.isArray(this.data.events)
      ? this.data.events.map((evt) => {
          const isAidsWalk = evt.id === 'historical-mini-aids-walk-2026' || evt.id === 'aids-walk-ventura' || evt.slug === 'mini-aids-walk-ventura-2026';
          if (isAidsWalk) return evt;
          const evtTitle = String(evt?.title || '').toLowerCase().trim();
          const evtSlug = String(evt?.slug || '').toLowerCase().trim();
          const evtEmail = String(evt?.contactEmail || '').toLowerCase().trim();
          const matchesProg =
            (matchTitle && (evtTitle === matchTitle || evtTitle.includes(matchTitle) || matchTitle.includes(evtTitle))) ||
            (progSlug && evtSlug.includes(progSlug)) ||
            (progSlug === 'diversity-shines' && (evtTitle.includes('hiv') || evtTitle.includes('sti') || evtEmail.includes('shines'))) ||
            (progSlug === 'transverse' && evtTitle.includes('transverse')) ||
            (progSlug === 'pflag-ventura' && evtTitle === 'pflag');
          if (matchesProg && updatedHero && isLegacyOrEmptyEventImage(evt.image)) {
            eventsChanged = true;
            return { ...evt, image: updatedHero, images: updatedImages };
          }
          return evt;
        })
      : this.data.events;
    this.saveData(
      { ...this.data, programs: existing, events: updatedEvents, deletedPrograms: deleted },
      { patchKeys: eventsChanged ? ['programs', 'events', 'deletedPrograms'] : ['programs', 'deletedPrograms'] }
    );
    return existing;
  }

  savePrograms(programs) {
    if (!Array.isArray(programs)) return this.data.programs;
    this.saveData({ ...this.data, programs }, { patchKeys: ['programs'] });
    return programs;
  }

  deleteProgram(slugOrId) {
    if (!slugOrId) return this.getPrograms();
    const cleanKey = String(slugOrId).trim();
    const currentList = this.getPrograms();
    const target = currentList.find(p => 
      (p.slug && p.slug === cleanKey) || 
      (p.id && String(p.id) === cleanKey) || 
      (p.title && p.title.toLowerCase().trim() === cleanKey.toLowerCase())
    );
    const targetSlug = target?.slug || cleanKey;
    const targetId = target?.id ? String(target.id) : cleanKey;
    const targetTitleSlug = target?.title ? target.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : null;

    const existing = currentList.filter(p => 
      p.slug !== cleanKey && 
      String(p.id) !== cleanKey && 
      (!target || (p.slug !== target.slug && String(p.id) !== String(target.id)))
    );
    const deleted = Array.from(new Set([
      ...(this.data.deletedPrograms || []), 
      cleanKey, 
      ...(targetSlug ? [targetSlug] : []), 
      ...(targetId ? [targetId] : []),
      ...(targetTitleSlug ? [targetTitleSlug] : [])
    ]));
    this.saveData(
      { ...this.data, programs: existing, deletedPrograms: deleted },
      { patchKeys: ['programs', 'deletedPrograms'] }
    );
    return existing;
  }

  // --------------------------------------------------------------------------
  // Weekly Recurring Schedule CRUD
  // --------------------------------------------------------------------------
  getWeeklySchedule() {
    if (Array.isArray(this.data?.weeklySchedule) && this.data.weeklySchedule.length > 0) {
      return this.data.weeklySchedule;
    }
    return DEFAULT_WEEKLY_SCHEDULE;
  }

  saveWeeklySchedule(schedule) {
    if (!Array.isArray(schedule)) return this.getWeeklySchedule();
    this.saveData({ ...this.data, weeklySchedule: schedule }, { patchKeys: ['weeklySchedule'] });
    return schedule;
  }

  saveWeeklyProgram(program) {
    if (!program || typeof program !== 'object') return this.getWeeklySchedule();
    const current = [...this.getWeeklySchedule()];
    const index = current.findIndex(p => p.id === program.id);
    if (index >= 0) {
      current[index] = { ...current[index], ...program };
    } else {
      current.push({ ...program, id: program.id || `ws-${Date.now()}` });
    }
    this.saveWeeklySchedule(current);
    return current;
  }

  deleteWeeklyProgram(id) {
    if (!id) return this.getWeeklySchedule();
    const current = this.getWeeklySchedule().filter(p => p.id !== id);
    this.saveWeeklySchedule(current);
    return current;
  }

  // --------------------------------------------------------------------------
  // Events CRUD
  // --------------------------------------------------------------------------
  getEvents({ includeUnpublished = false } = {}) {
    const merged = mergeEventsWithDefaults(this.data.events, INITIAL_CMS_DATA.events, this.data.deletedEvents || []);
    const programs = this.getPrograms();
    const communityGroups = this.getCommunityGroups();
    const sanitized = merged.map((evt) => {
      const isAidsWalk = evt.id === 'historical-mini-aids-walk-2026' || evt.id === 'aids-walk-ventura' || evt.slug === 'mini-aids-walk-ventura-2026';
      if (isAidsWalk && (evt.image === '/images/botanical-flyer.jpg' || evt.hideImage)) {
        const filteredImages = Array.isArray(evt.images)
          ? evt.images.filter((img) => img && !img.includes('botanical-flyer.jpg'))
          : [];
        return {
          ...evt,
          image: evt.image === '/images/botanical-flyer.jpg' ? '' : (evt.image || ''),
          images: filteredImages,
          hideImage: true
        };
      }
      const normalizedEvt = normalizeOxnardVenueEvent(evt);
      if (normalizedEvt.hideImage === true) {
        return { ...normalizedEvt, image: '', images: [], hideImage: true };
      }
      if (!isAidsWalk && isLegacyOrEmptyEventImage(normalizedEvt.image) && (!Array.isArray(normalizedEvt.images) || normalizedEvt.images.every(isLegacyOrEmptyEventImage))) {
        const synced = findMatchingProgramOrGroupImage(normalizedEvt, programs, communityGroups);
        if (synced) {
          return {
            ...normalizedEvt,
            image: synced.image,
            images: synced.images
          };
        }
      }
      return normalizedEvt;
    });
    if (includeUnpublished) return sanitized;
    return sanitized.filter((evt) => evt.status !== 'draft' && evt.published !== false);
  }

  generateUniqueEventSlug(titleOrSlug, excludeId = null) {
    const base = String(titleOrSlug || 'event')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'event';
    const existing = this.getEvents({ includeUnpublished: true });
    const sigFallbackSlugs = (annualSignatureEvents || []).map((s) => s.slug || s.id).filter(Boolean);
    const taken = new Set(
      [
        ...existing
          .filter((e) => !excludeId || (e.id !== excludeId && e.slug !== excludeId))
          .map((e) => (e.slug || '').toLowerCase().trim()),
        ...sigFallbackSlugs
          .filter((s) => !excludeId || s.toLowerCase().trim() !== String(excludeId).toLowerCase().trim())
          .map((s) => s.toLowerCase().trim())
      ].filter(Boolean)
    );
    if (!taken.has(base)) return base;
    let counter = 2;
    while (taken.has(`${base}-${counter}`)) {
      counter += 1;
    }
    return `${base}-${counter}`;
  }

  saveEvent(event) {
    if (!event || typeof event !== 'object') return this.getEvents();
    const existing = this.getEvents({ includeUnpublished: true });
    const targetId = event.originalId || event.id;
    const targetSlug = event.originalSlug || event.slug;
    const cleanTitle = (event.title || '').trim().toLowerCase();
    let index = -1;
    if (targetId) {
      index = existing.findIndex(e => e.id === targetId);
    }
    if (index < 0 && targetSlug) {
      index = existing.findIndex(e => e.slug === targetSlug);
    }
    if (index < 0 && !targetId && !targetSlug && cleanTitle) {
      index = existing.findIndex(e => e.title && e.title.toLowerCase().trim() === cleanTitle);
    }
    let savedEvent;
    if (index >= 0) {
      const { originalId, originalSlug, ...cleanEvent } = event;
      const current = existing[index];
      const nextStatus = cleanEvent.status || (cleanEvent.published === false ? 'draft' : current.status || 'published');
      const requestedSlug = (cleanEvent.slug || current.slug || cleanEvent.title || 'event').trim();
      const uniqueSlug = this.generateUniqueEventSlug(requestedSlug, current.id || current.slug);
      savedEvent = normalizeCmsEvent({
        ...current,
        ...cleanEvent,
        slug: uniqueSlug,
        status: nextStatus,
        published: nextStatus !== 'draft'
      });
      existing[index] = savedEvent;
    } else {
      const { originalId, originalSlug, ...cleanEvent } = event;
      const nextId = cleanEvent.id || `evt-${Date.now()}`;
      const nextStatus = cleanEvent.status || (cleanEvent.published === false ? 'draft' : 'published');
      const uniqueSlug = this.generateUniqueEventSlug(cleanEvent.slug || cleanEvent.title || 'event', nextId);
      savedEvent = normalizeCmsEvent({
        ...cleanEvent,
        id: nextId,
        slug: uniqueSlug,
        status: nextStatus,
        published: nextStatus !== 'draft'
      });
      existing.unshift(savedEvent);
    }

    const savedKeys = new Set(
      [savedEvent.id, savedEvent.slug]
        .filter(Boolean)
        .map(x => String(x).trim().toLowerCase())
    );
    const nextDeletedEvents = (this.data?.deletedEvents || []).filter(
      d => !savedKeys.has(String(d).trim().toLowerCase())
    );

    this.saveData(
      { ...this.data, events: existing, deletedEvents: nextDeletedEvents },
      { patchKeys: ['events', 'deletedEvents'] }
    );
    return existing;
  }

  saveEvents(events) {
    if (!Array.isArray(events)) return this.getEvents();
    const merged = mergeEventsWithDefaults(events, INITIAL_CMS_DATA.events, this.data.deletedEvents || []);
    this.saveData({ ...this.data, events: merged }, { patchKeys: ['events'] });
    return merged;
  }

  toggleEventCancellation(eventId, cancellationNotice = '') {
    const existing = this.getEvents({ includeUnpublished: true }).map(evt => {
      if (evt.id === eventId || evt.slug === eventId) {
        const nextCancelled = !evt.isCancelled;
        return {
          ...evt,
          isCancelled: nextCancelled,
          cancellationNotice: nextCancelled ? (cancellationNotice || 'This event has been rescheduled or cancelled. Please contact info@diversitycollective.org for assistance.') : ''
        };
      }
      return evt;
    });

    this.saveData({ ...this.data, events: existing }, { patchKeys: ['events'] });
    return existing;
  }

  getDeletedEvents() {
    return Array.isArray(this.data?.deletedEvents) ? this.data.deletedEvents : [];
  }

  getSignatureEvents({ includeUnpublished = false } = {}) {
    const deletedSet = new Set(this.getDeletedEvents().map(d => String(d).trim().toLowerCase()));
    const allCmsEvents = this.getEvents({ includeUnpublished }) || [];
    const cmsIds = new Set(allCmsEvents.map(e => (e.id || '').toLowerCase().trim()).filter(Boolean));
    const cmsSlugs = new Set(allCmsEvents.map(e => (e.slug || '').toLowerCase().trim()).filter(Boolean));
    const cmsTitles = new Set(allCmsEvents.map(e => (e.title || '').toLowerCase().trim()).filter(Boolean));

    const normalizeSignatureLink = (evt) => {
      const slug = evt.slug || evt.id || '';
      const rawLink = evt.signatureLink || evt.link || '';
      if (slug === 'diversity-gala' || evt.id === 'diversity-gala') {
        if (!rawLink || rawLink === '/sponsorships') return '/events/diversity-gala';
      }
      if (slug === 'world-aids-day' || evt.id === 'world-aids-day') {
        if (!rawLink || rawLink === '/programs/diversity-shines') return '/events/world-aids-day';
      }
      if (slug === 'pride-prom' || evt.id === 'pride-prom') {
        if (!rawLink || rawLink === '/programs/rainbow-umbrella') return '/events/pride-prom';
      }
      if (slug === 'ventura-county-pride' || evt.id === 'ventura-county-pride') {
        if (!rawLink || rawLink === '/events') return '/events/ventura-county-pride';
      }
      if (slug === 'mini-aids-walk-ventura-2026' || slug === 'aids-walk-ventura' || evt.id === 'aids-walk-ventura') {
        if (!rawLink || rawLink === '/events' || rawLink.startsWith('/events?')) return '/events/mini-aids-walk-ventura-2026';
      }
      return rawLink || (slug ? `/events/${slug}` : '/events');
    };

    const cmsSignatureEvents = allCmsEvents
      .filter((e) => e.featured === true || e.category === 'Signature Event')
      .map((e) => {
        const isAidsWalk = e.id === 'aids-walk-ventura' || e.id === 'historical-mini-aids-walk-2026' || e.slug === 'mini-aids-walk-ventura-2026';
        const cleanArr = Array.isArray(e.images) ? e.images.filter((img) => img && (!isAidsWalk || !img.includes('botanical-flyer.jpg'))) : [];
        const isHidden = e.hideImage === true || (isAidsWalk && cleanArr.length === 0 && (!e.image || e.image.includes('botanical-flyer.jpg')));
        const resolvedImage = isHidden
          ? ''
          : (cleanArr[0] || e.image || '/images/community-gathering.jpg');
        const resolvedImages = isHidden
          ? []
          : (cleanArr.length > 0 ? cleanArr : (resolvedImage ? [resolvedImage] : []));
        return {
          ...e,
          id: e.id || e.slug,
          slug: e.slug,
          title: e.title,
          tagline: e.tagline || e.location || e.category || 'Signature Event',
          schedule: e.schedule || e.date || (e.month && e.day ? `${e.month} ${e.day}, ${e.year || ''}` : 'Signature Event'),
          description: e.description,
          image: resolvedImage,
          images: resolvedImages,
          hideImage: isHidden,
          link: normalizeSignatureLink(e),
          status: e.status || (e.published === false ? 'draft' : 'published'),
          isFallbackSignature: false
        };
      });

    const fallbackSignatureEvents = (annualSignatureEvents || [])
      .filter((sig) => {
        const title = (sig.title || '').toLowerCase().trim();
        const id = (sig.id || '').toLowerCase().trim();
        const slug = (sig.slug || '').toLowerCase().trim();
        if ((id && cmsIds.has(id)) || (slug && cmsSlugs.has(slug)) || (title && cmsTitles.has(title))) return false;
        if ((id && deletedSet.has(id)) || (slug && deletedSet.has(slug)) || (title && deletedSet.has(title))) return false;
        return true;
      })
      .map((sig) => ({
        ...sig,
        slug: sig.slug || sig.id,
        category: 'Signature Event',
        featured: true,
        status: 'published',
        date: sig.schedule || 'Signature Event',
        images: sig.hideImage ? [] : (Array.isArray(sig.images) && sig.images.length > 0 ? sig.images : (sig.image ? [sig.image] : ['/images/community-gathering.jpg'])),
        isFallbackSignature: true
      }));

    return [...cmsSignatureEvents, ...fallbackSignatureEvents];
  }

  deleteEvent(eventId, extraIdentifiers = []) {
    if (!eventId) return this.getEvents();
    const current = this.getEvents({ includeUnpublished: true });
    const matched = current.filter(e => e.id === eventId || e.slug === eventId);
    const existing = current.filter(e => e.id !== eventId && e.slug !== eventId);
    const newDeleted = [
      eventId,
      ...extraIdentifiers,
      ...matched.flatMap(m => [m.id, m.slug])
    ].filter(Boolean);
    const deleted = Array.from(new Set([...(this.data.deletedEvents || []), ...newDeleted]));
    this.saveData(
      { ...this.data, events: existing, deletedEvents: deleted },
      { patchKeys: ['events', 'deletedEvents'] }
    );
    return existing;
  }

  // --------------------------------------------------------------------------
  // News / Blog Articles CRUD
  // --------------------------------------------------------------------------
  getNews() {
    return this.data.news;
  }

  saveNews(article) {
    if (!article) return this.data.news;
    const existing = [...this.data.news];
    const targetId = article.id || article.originalId;
    const targetSlug = article.slug || article.originalSlug;

    // Safely match without allowing undefined === undefined
    const index = existing.findIndex(n => {
      if (targetId && n.id && n.id === targetId) return true;
      if (targetSlug && n.slug && n.slug === targetSlug) return true;
      if (article.slug && n.slug && n.slug === article.slug) return true;
      if (article.title && n.title && n.title.toLowerCase().trim() === article.title.toLowerCase().trim()) return true;
      return false;
    });

    const fallbackDate = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    const effectiveDate = article.publishedAt || article.publishDate || article.date || (index >= 0 ? (existing[index].publishedAt || existing[index].publishDate || existing[index].date) : null) || fallbackDate;
    const effectiveReadTime = article.readingTime || article.readTime || (index >= 0 ? (existing[index].readingTime || existing[index].readTime) : null) || '3 min read';
    const effectiveCategory = article.category || (index >= 0 ? existing[index].category : null) || 'Community & Advocacy';
    const hasExplicitArticleImages = Array.isArray(article.images);
    const cleanArticleImages = hasExplicitArticleImages ? article.images.filter(Boolean) : [];
    const articleHiddenImg = article.hideImage === true || (hasExplicitArticleImages && cleanArticleImages.length === 0 && !article.image);
    const effectiveImage = articleHiddenImg
      ? ''
      : (cleanArticleImages[0] || article.image || (index >= 0 ? existing[index].image : null) || '/images/community-gathering.jpg');
    const effectiveImages = articleHiddenImg
      ? []
      : hasExplicitArticleImages
        ? cleanArticleImages
        : (article.image
            ? [article.image]
            : (index >= 0 && Array.isArray(existing[index].images) && existing[index].images.length > 0)
              ? existing[index].images
              : (effectiveImage ? [effectiveImage] : []));
    const effectiveBody = article.body || article.content || (index >= 0 ? (existing[index].body || existing[index].content) : '') || '';
    const effectiveStatus = article.status || (article.isDraft ? 'draft' : 'published') || (index >= 0 ? existing[index].status : 'published');

    const normalizedArticle = {
      ...(index >= 0 ? existing[index] : {}),
      ...article,
      id: article.id || (index >= 0 ? existing[index].id : null) || article.slug || `news-${Date.now()}`,
      slug: article.slug || (index >= 0 ? existing[index].slug : null) || (article.title || 'article').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
      title: article.title || (index >= 0 ? existing[index].title : 'Untitled Story'),
      category: effectiveCategory,
      publishedAt: effectiveDate,
      publishDate: effectiveDate,
      date: effectiveDate,
      readingTime: effectiveReadTime,
      readTime: effectiveReadTime,
      image: effectiveImage,
      images: effectiveImages,
      body: effectiveBody,
      content: effectiveBody,
      excerpt: article.excerpt || (effectiveBody ? effectiveBody.slice(0, 160) : '') || '',
      status: effectiveStatus,
      tags: Array.isArray(article.tags) ? article.tags : (typeof article.tags === 'string' ? article.tags.split(',').map(t => t.trim()).filter(Boolean) : (index >= 0 ? existing[index].tags : []))
    };

    if (index >= 0) {
      existing[index] = { ...existing[index], ...normalizedArticle };
    } else {
      existing.unshift(normalizedArticle);
    }
    this.saveData({ ...this.data, news: existing }, { patchKeys: ['news'] });
    return existing;
  }

  deleteNews(articleId) {
    if (!articleId) return this.data.news;
    const target = String(articleId).trim().toLowerCase();
    const item = (this.data.news || []).find(n => String(n.id || '').toLowerCase() === target || String(n.slug || '').toLowerCase() === target);
    const toDelete = [target];
    if (item?.id) toDelete.push(String(item.id).toLowerCase());
    if (item?.slug) toDelete.push(String(item.slug).toLowerCase());
    if (item?.title) toDelete.push(String(item.title).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-'));
    const deletedList = Array.from(new Set([...(this.data.deletedNews || []), ...toDelete]));
    const existing = (this.data.news || []).filter(n => {
      const id = String(n.id || '').toLowerCase();
      const slug = String(n.slug || '').toLowerCase();
      return id !== target && slug !== target && !deletedList.includes(id) && !deletedList.includes(slug);
    });
    this.saveData({ ...this.data, news: existing, deletedNews: deletedList }, { patchKeys: ['news', 'deletedNews'] });
    return existing;
  }

  deleteAllNews() {
    const allIds = (this.data.news || []).flatMap(n => [
      n.id ? String(n.id).toLowerCase() : null,
      n.slug ? String(n.slug).toLowerCase() : null
    ]).filter(Boolean);
    const initialSeedIds = (INITIAL_CMS_DATA.news || []).flatMap(n => [
      n.id ? String(n.id).toLowerCase() : null,
      n.slug ? String(n.slug).toLowerCase() : null
    ]).filter(Boolean);
    const deletedList = Array.from(new Set([...(this.data.deletedNews || []), ...allIds, ...initialSeedIds]));
    this.saveData({ ...this.data, news: [], deletedNews: deletedList }, { patchKeys: ['news', 'deletedNews'] });
    return [];
  }

  // --------------------------------------------------------------------------
  // Community Resources Directory CRUD
  // --------------------------------------------------------------------------
  getResources() {
    return normalizeResourcesDirectory(
      this.data.resources,
      INITIAL_CMS_DATA.resources,
      this.data.deletedResources || []
    );
  }

  saveResource(resource) {
    if (!resource || typeof resource !== 'object') return this.getResources();
    const cleanName = String(resource.name || resource.title || '').trim();
    if (!cleanName) return this.getResources();

    const groups = this.getResources().map((g) => ({
      category: g.category,
      items: [...(g.items || [])]
    }));

    const targetCategory = String(resource.category || 'Community Resources').trim() || 'Community Resources';
    const origId = resource.originalId ? String(resource.originalId).trim() : '';
    const origName = resource.originalName ? String(resource.originalName).trim().toLowerCase() : '';
    const incomingId = resource.id ? String(resource.id).trim() : '';
    const nameSlug = slugifyResourceKey(cleanName);
    const resolvedId = incomingId || origId || (nameSlug ? `res-${nameSlug}` : `res-${Date.now()}`);

    const url = normalizeResourceUrl(resource.website || resource.url || '');
    const notes =
      resource.notes !== undefined && resource.notes !== null && String(resource.notes).trim() !== ''
        ? String(resource.notes)
        : (resource.description ? String(resource.description) : '');
    const description =
      resource.description !== undefined && resource.description !== null && String(resource.description).trim() !== ''
        ? String(resource.description)
        : notes;

    let existingItem = null;
    let existingIndex = -1;
    let existingGroupIndex = -1;

    for (let gi = 0; gi < groups.length; gi++) {
      const items = groups[gi].items;
      const idx = items.findIndex((item) => {
        const itemId = item.id ? String(item.id).trim() : '';
        const itemName = item.name ? String(item.name).trim().toLowerCase() : '';
        if (incomingId && itemId === incomingId) return true;
        if (origId && itemId === origId) return true;
        if (origName && itemName === origName) return true;
        return false;
      });
      if (idx >= 0) {
        existingGroupIndex = gi;
        existingIndex = idx;
        existingItem = items[idx];
        break;
      }
    }

    const updatedItem = {
      ...(existingItem || {}),
      ...resource,
      id: resolvedId,
      name: cleanName,
      category: targetCategory,
      phone: resource.phone !== undefined ? (String(resource.phone || '').trim() || null) : (existingItem?.phone ?? null),
      url,
      website: url,
      notes,
      description,
      address: resource.address !== undefined ? String(resource.address || '') : (existingItem?.address || ''),
      city: resource.city !== undefined ? String(resource.city || '') : (existingItem?.city || ''),
      spanishAvailable: resource.spanishAvailable !== undefined ? Boolean(resource.spanishAvailable) : Boolean(existingItem?.spanishAvailable),
      isFreeOrSlidingScale: resource.isFreeOrSlidingScale !== undefined ? Boolean(resource.isFreeOrSlidingScale) : (existingItem?.isFreeOrSlidingScale !== false),
      verified: resource.verified !== undefined ? Boolean(resource.verified) : (existingItem?.verified !== false),
      urgent: resource.urgent !== undefined ? Boolean(resource.urgent) : Boolean(existingItem?.urgent),
      voicemailOnly: resource.voicemailOnly !== undefined ? Boolean(resource.voicemailOnly) : Boolean(existingItem?.voicemailOnly)
    };
    delete updatedItem.originalId;
    delete updatedItem.originalName;
    delete updatedItem.originalCategory;

    if (existingGroupIndex >= 0) {
      const oldGroup = groups[existingGroupIndex];
      if (oldGroup.category.toLowerCase() === targetCategory.toLowerCase()) {
        oldGroup.items[existingIndex] = updatedItem;
      } else {
        oldGroup.items.splice(existingIndex, 1);
        const destGroup = groups.find((g) => g.category.toLowerCase() === targetCategory.toLowerCase());
        if (destGroup) {
          destGroup.items.unshift(updatedItem);
        } else {
          groups.push({ category: targetCategory, items: [updatedItem] });
        }
      }
    } else {
      const destGroup = groups.find((g) => g.category.toLowerCase() === targetCategory.toLowerCase());
      if (destGroup) {
        destGroup.items.unshift(updatedItem);
      } else {
        groups.push({ category: targetCategory, items: [updatedItem] });
      }
    }

    const cleanIdLower = resolvedId.toLowerCase();
    const cleanNameLower = cleanName.toLowerCase();
    const cleanSlugLower = nameSlug ? `res-${nameSlug}` : '';
    const nextDeleted = (this.data.deletedResources || []).filter((d) => {
      const dl = String(d || '').trim().toLowerCase();
      return dl !== cleanIdLower && dl !== cleanNameLower && (!cleanSlugLower || dl !== cleanSlugLower) && dl !== nameSlug;
    });

    const normalized = normalizeResourcesDirectory(
      groups.filter((g) => g.items.length > 0),
      INITIAL_CMS_DATA.resources,
      nextDeleted
    );
    this.saveData(
      { ...this.data, resources: normalized, deletedResources: nextDeleted },
      { patchKeys: ['resources', 'deletedResources'] }
    );
    return normalized;
  }

  saveResources(resources) {
    if (!Array.isArray(resources)) return this.getResources();
    const normalized = normalizeResourcesDirectory(
      resources,
      INITIAL_CMS_DATA.resources,
      this.data.deletedResources || []
    );
    this.saveData({ ...this.data, resources: normalized }, { patchKeys: ['resources'] });
    return normalized;
  }

  deleteResource(resourceIdOrName) {
    if (!resourceIdOrName) return this.getResources();
    const target = String(resourceIdOrName).trim().toLowerCase();
    const targetSlug = slugifyResourceKey(target);
    const groups = this.getResources();
    const toDelete = new Set([target]);

    const nextGroups = groups
      .map((g) => ({
        category: g.category,
        items: (g.items || []).filter((item) => {
          const itemId = item.id ? String(item.id).trim().toLowerCase() : '';
          const itemName = item.name ? String(item.name).trim().toLowerCase() : '';
          const itemSlug = slugifyResourceKey(itemName);
          const matched =
            (itemId && itemId === target) ||
            (itemName && itemName === target) ||
            (targetSlug && itemSlug && (itemSlug === targetSlug || `res-${itemSlug}` === target));
          if (matched) {
            if (itemId) toDelete.add(itemId);
            if (itemName) toDelete.add(itemName);
            if (itemSlug) {
              toDelete.add(itemSlug);
              toDelete.add(`res-${itemSlug}`);
            }
          }
          return !matched;
        })
      }))
      .filter((g) => g.items.length > 0);

    const deletedList = Array.from(
      new Set([
        ...(this.data.deletedResources || []).map((d) => String(d).trim().toLowerCase()),
        ...toDelete
      ])
    );
    this.saveData(
      { ...this.data, resources: nextGroups, deletedResources: deletedList },
      { patchKeys: ['resources', 'deletedResources'] }
    );
    return nextGroups;
  }

  // --------------------------------------------------------------------------
  // Affirming Business Directory CRUD (Auto-Learned by Luna)
  // --------------------------------------------------------------------------
  getBusinesses() {
    return this.data.businesses || [];
  }

  saveBusiness(business) {
    const existing = [...(this.data.businesses || [])];
    const index = existing.findIndex(b => b.id === business.id || (b.slug && b.slug === business.slug));
    if (index >= 0) {
      existing[index] = { ...existing[index], ...business };
    } else {
      const newBiz = {
        ...business,
        id: business.id || `biz-${Date.now()}`,
        slug: business.slug || (business.name || 'new-business').toLowerCase().replace(/[^a-z0-9]+/g, '-')
      };
      existing.unshift(newBiz);
    }
    this.saveData({ ...this.data, businesses: existing }, { patchKeys: ['businesses'] });
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('dcvc_live_directory_businesses', JSON.stringify(existing));
      } catch {
        // fallback
      }
    }
    return existing;
  }

  saveBusinesses(businesses) {
    if (!Array.isArray(businesses)) return this.data.businesses || [];
    this.saveData({ ...this.data, businesses }, { patchKeys: ['businesses'] });
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('dcvc_live_directory_businesses', JSON.stringify(businesses));
      } catch {
        // fallback
      }
    }
    return businesses;
  }

  deleteBusiness(businessId) {
    const existing = (this.data.businesses || []).filter(b => b.id !== businessId && b.slug !== businessId);
    this.saveData({ ...this.data, businesses: existing }, { patchKeys: ['businesses'] });
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('dcvc_live_directory_businesses', JSON.stringify(existing));
      } catch {
        // fallback
      }
    }
    return existing;
  }

  // --------------------------------------------------------------------------
  // Custom Knowledge / FAQs CRUD (Auto-Learned by Luna)
  // --------------------------------------------------------------------------
  getCustomKnowledge() {
    return this.data.customKnowledge || [];
  }

  saveCustomKnowledge(item) {
    const existing = [...(this.data.customKnowledge || [])];
    const index = existing.findIndex(k => k.id === item.id);
    if (index >= 0) {
      existing[index] = { ...existing[index], ...item, updatedAt: new Date().toISOString() };
    } else {
      const newK = {
        ...item,
        id: item.id || `custom-${Date.now()}`,
        updatedAt: new Date().toISOString()
      };
      existing.unshift(newK);
    }
    this.saveData({ ...this.data, customKnowledge: existing }, { patchKeys: ['customKnowledge'] });
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('dcvc_luna_custom_knowledge', JSON.stringify(existing));
      } catch {
        // fallback
      }
    }
    return existing;
  }

  deleteCustomKnowledge(itemId) {
    const existing = (this.data.customKnowledge || []).filter(k => k.id !== itemId);
    this.saveData({ ...this.data, customKnowledge: existing }, { patchKeys: ['customKnowledge'] });
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('dcvc_luna_custom_knowledge', JSON.stringify(existing));
      } catch {
        // fallback
      }
    }
    return existing;
  }

  // --------------------------------------------------------------------------
  // Staff & Board Members CRUD
  // --------------------------------------------------------------------------
  getStaff() {
    return mergeStaffWithDefaults(this.data.staff, INITIAL_CMS_DATA.staff, this.data.deletedStaff || []);
  }

  saveStaff(memberOrList) {
    if (Array.isArray(memberOrList)) {
      const seen = new Set();
      const deduped = [];
      for (const m of memberOrList) {
        if (!m || typeof m !== 'object') continue;
        const norm = String(m.name || '').trim().toLowerCase();
        const idKey = m.id ? String(m.id).trim().toLowerCase() : '';
        const key = idKey || norm;
        if (key && !seen.has(key)) {
          seen.add(key);
          if (norm) seen.add(norm);
          const p = m.photo || m.image;
          if (p && m.name) {
            setStaffImageOverride(m.name, p);
            if (m.slug) setStaffImageOverride(m.slug, p);
            if (m.id) setStaffImageOverride(m.id, p);
          }
          deduped.push(m);
        }
      }
      this.saveData({ ...this.data, staff: deduped }, { patchKeys: ['staff'] });
      return deduped;
    }
    const existing = mergeStaffWithDefaults(this.data.staff, INITIAL_CMS_DATA.staff, this.data.deletedStaff || []);

    const targetId = memberOrList.id ? String(memberOrList.id).trim() : null;
    const cleanName = (memberOrList.name || '').trim();
    const normName = cleanName.toLowerCase();
    const targetCategory = memberOrList.category || 'staff';
    const memberSlug = (memberOrList.slug || cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-')).replace(/(^-|-$)/g, '');

    // Safety guard against approved board member identity hijacking:
    // If originalId belonged to an approved board member, but the new name is NOT that approved board member,
    // generate a separate ID so the approved board member is never accidentally wiped or overwritten.
    const originalNorm = String(memberOrList.originalName || '').trim().toLowerCase();
    const isApprovedOriginal = originalNorm && APPROVED_BOARD_SET.has(originalNorm);
    const isNameChangedAwayFromApproved = isApprovedOriginal && normName !== originalNorm;

    const resolvedMemberId = (isNameChangedAwayFromApproved || !targetId || targetId.startsWith('stf-') || targetId.startsWith('board-1'))
      ? `${targetCategory}-${memberSlug || Date.now()}`
      : targetId;

    const effectivePhoto = memberOrList.photo || memberOrList.image || '/images/volunteers.jpg';

    if (cleanName && effectivePhoto) {
      setStaffImageOverride(cleanName, effectivePhoto);
      if (memberSlug) setStaffImageOverride(memberSlug, effectivePhoto);
      if (resolvedMemberId) setStaffImageOverride(resolvedMemberId, effectivePhoto);
      if (targetId) setStaffImageOverride(targetId, effectivePhoto);
    }

    const cleanBio = (memberOrList.bio || '').trim();
    const explicitExtendedBio = Array.isArray(memberOrList.extendedBio)
      ? memberOrList.extendedBio.map(p => String(p || '').trim()).filter(Boolean)
      : (typeof memberOrList.extendedBio === 'string' && memberOrList.extendedBio.trim()
        ? memberOrList.extendedBio.split(/\n\s*\n|\r\n\r\n|\n/).map(p => p.trim()).filter(Boolean)
        : []);
    const bioParagraphs = explicitExtendedBio.length > 0
      ? explicitExtendedBio
      : (cleanBio ? cleanBio.split(/\n\s*\n|\r\n\r\n|\n/).map(p => p.trim()).filter(Boolean) : []);
    const cleanFocusAreas = Array.isArray(memberOrList.focusAreas)
      ? memberOrList.focusAreas.map(f => String(f || '').trim()).filter(Boolean)
      : undefined;

    const normalizedMember = {
      ...memberOrList,
      id: resolvedMemberId,
      slug: memberSlug,
      name: cleanName || 'Unnamed Member',
      pronouns: (memberOrList.pronouns || '').trim(),
      title: memberOrList.title || memberOrList.role || (targetCategory === 'board' ? 'Board Member' : 'Staff Member'),
      role: memberOrList.role || memberOrList.title || (targetCategory === 'board' ? 'Board Member' : 'Staff Member'),
      category: targetCategory,
      email: memberOrList.email || 'info@diversitycollective.org',
      city: typeof memberOrList.city === 'string' ? memberOrList.city.trim() : (memberOrList.city || ''),
      tenure: typeof memberOrList.tenure === 'string' ? memberOrList.tenure.trim() : (memberOrList.tenure || ''),
      committee: typeof memberOrList.committee === 'string' ? memberOrList.committee.trim() : (memberOrList.committee || ''),
      institution: typeof memberOrList.institution === 'string' ? memberOrList.institution.trim() : (memberOrList.institution || ''),
      quote: typeof memberOrList.quote === 'string' ? memberOrList.quote.trim() : (memberOrList.quote || ''),
      ...(cleanFocusAreas !== undefined ? { focusAreas: cleanFocusAreas } : {}),
      photo: effectivePhoto,
      image: effectivePhoto,
      bio: cleanBio,
      extendedBio: bioParagraphs
    };

    // Find existing: prioritize exact ID match (targetId / originalId) or originalName match
    const index = existing.findIndex(s => {
      if (!s) return false;
      const sNorm = String(s.name || '').trim().toLowerCase();
      const sSlug = String(s.slug || sNorm.replace(/[^a-z0-9]+/g, '-')).toLowerCase();
      const sId = String(s.id || '').trim();

      if (resolvedMemberId && sId === resolvedMemberId) return true;
      if (memberOrList.originalId && sId === String(memberOrList.originalId)) return true;
      if (originalNorm && sNorm === originalNorm) return true;
      if (cleanName && sNorm === normName) return true;
      if (memberSlug && sSlug === memberSlug) return true;
      return false;
    });

    if (index >= 0) {
      existing[index] = { ...existing[index], ...normalizedMember, id: resolvedMemberId, slug: memberSlug };
    } else {
      existing.push(normalizedMember);
    }

    let deleted = (this.data.deletedStaff || []).filter(d => {
      const ld = String(d).toLowerCase();
      return ld !== normalizedMember.id.toLowerCase() &&
             ld !== normalizedMember.name.toLowerCase() &&
             (!targetId || ld !== targetId.toLowerCase()) &&
             (!memberSlug || ld !== memberSlug.toLowerCase()) &&
             (!memberSlug || ld !== `board-${memberSlug.toLowerCase()}`) &&
             (!memberSlug || ld !== `staff-${memberSlug.toLowerCase()}`);
    });

    if (isNameChangedAwayFromApproved && originalNorm) {
      const origSlug = originalNorm.replace(/[^a-z0-9]+/g, '-');
      deleted = Array.from(new Set([
        ...deleted,
        originalNorm,
        origSlug,
        `board-${origSlug}`,
        `staff-${origSlug}`
      ]));
    }

    this.saveData({ ...this.data, staff: existing, deletedStaff: deleted }, { patchKeys: ['staff', 'deletedStaff'] });
    return existing;
  }

  deleteStaff(memberOrId) {
    if (!memberOrId) return this.getStaff();
    const query = typeof memberOrId === 'string'
      ? memberOrId.trim()
      : (typeof memberOrId === 'object' && memberOrId
          ? (memberOrId.id || memberOrId.slug || memberOrId.name || '')
          : '');
    if (!query) return this.getStaff();

    const normQuery = query.toLowerCase();
    const slugQuery = normQuery.replace(/^staff-|^board-/, '').replace(/[^a-z0-9]+/g, '-');

    const all = this.getStaff();
    const matched = all.find(s => {
      if (!s) return false;
      const sId = String(s.id || '').trim().toLowerCase();
      const sName = String(s.name || '').trim().toLowerCase();
      const sSlug = String(s.slug || sName.replace(/[^a-z0-9]+/g, '-')).trim().toLowerCase();
      return (
        sId === normQuery ||
        sName === normQuery ||
        sSlug === normQuery ||
        sSlug === slugQuery ||
        (slugQuery && sId.includes(slugQuery))
      );
    }) || (typeof memberOrId === 'object' ? memberOrId : null);

    const tombstones = new Set([normQuery, slugQuery]);
    if (matched) {
      if (matched.id) tombstones.add(String(matched.id).trim().toLowerCase());
      if (matched.name) {
        const n = String(matched.name).trim().toLowerCase();
        tombstones.add(n);
        tombstones.add(n.replace(/[^a-z0-9]+/g, '-'));
        tombstones.add(`staff-${n.replace(/[^a-z0-9]+/g, '-')}`);
        tombstones.add(`board-${n.replace(/[^a-z0-9]+/g, '-')}`);
      }
      if (matched.slug) {
        const sl = String(matched.slug).trim().toLowerCase();
        tombstones.add(sl);
        tombstones.add(`staff-${sl}`);
        tombstones.add(`board-${sl}`);
      }
    }

    const existing = all.filter(s => {
      if (!s) return false;
      const sId = String(s.id || '').trim().toLowerCase();
      const sName = String(s.name || '').trim().toLowerCase();
      const sSlug = String(s.slug || sName.replace(/[^a-z0-9]+/g, '-')).trim().toLowerCase();
      return !tombstones.has(sId) && !tombstones.has(sName) && !tombstones.has(sSlug);
    });

    // Remove any image overrides for deleted member
    try {
      if (typeof localStorage !== 'undefined') {
        const overrides = JSON.parse(localStorage.getItem(STAFF_IMAGE_OVERRIDES_KEY) || '{}');
        for (const t of tombstones) {
          delete overrides[t];
        }
        localStorage.setItem(STAFF_IMAGE_OVERRIDES_KEY, JSON.stringify(overrides));
      }
    } catch {}

    const deleted = Array.from(new Set([...(this.data.deletedStaff || []), ...tombstones]));
    this.saveData({ ...this.data, staff: existing, deletedStaff: deleted }, { patchKeys: ['staff', 'deletedStaff'] });
    return existing;
  }

  // --------------------------------------------------------------------------
  // Gallery Photos CRUD & Photo Gallery API Unification
  // --------------------------------------------------------------------------
  normalizeGalleryPhoto(photo) {
    if (!photo || typeof photo !== 'object') return null;
    const firstArr = Array.isArray(photo.images) ? photo.images.find(Boolean) : '';
    const localUrl = photo.image_url && String(photo.image_url).startsWith('/') ? photo.image_url : null;
    const primaryUrl = photo.image || firstArr || localUrl || photo.cdn_url || photo.image_url || '/images/community-gathering.jpg';
    const images = Array.isArray(photo.images) && photo.images.filter(Boolean).length > 0
      ? photo.images.filter(Boolean)
      : [primaryUrl];
    const fallback = (photo.image_url && photo.image_url !== primaryUrl)
      ? photo.image_url
      : (localUrl || '/images/community-gathering.jpg');
    return {
      ...photo,
      id: photo.id || `gal-${Date.now()}`,
      title: photo.title || 'Community Photo',
      category: photo.category || 'Festivals & Pride',
      year: photo.year || '2026',
      image: primaryUrl,
      images,
      description: photo.description || '',
      quote: photo.quote || '',
      fallbackImage: photo.fallbackImage || fallback
    };
  }

  getGallery() {
    const deletedSet = new Set(this.data.deletedGallery || []);
    return (this.data.gallery || [])
      .filter((g) => g && !deletedSet.has(g.id))
      .map((g) => this.normalizeGalleryPhoto(g))
      .filter(Boolean);
  }

  saveGalleryPhoto(photo) {
    const normalized = this.normalizeGalleryPhoto(photo);
    if (!normalized) return this.getGallery();
    const existing = [...(this.data.gallery || [])];
    const index = existing.findIndex(g => g.id === normalized.id);
    if (index >= 0) {
      existing[index] = { ...existing[index], ...normalized };
    } else {
      existing.unshift(normalized);
    }
    const deletedGallery = (this.data.deletedGallery || []).filter(id => id !== normalized.id);
    this.saveData({ ...this.data, gallery: existing, deletedGallery }, { patchKeys: ['gallery', 'deletedGallery'] });
    return this.getGallery();
  }

  deleteGalleryPhoto(photoId) {
    this.cachedApiGalleryPhotos = (this.cachedApiGalleryPhotos || []).filter(g => g.id !== photoId);
    const existing = (this.data.gallery || []).filter(g => g.id !== photoId);
    const deletedGallery = Array.from(new Set([...(this.data.deletedGallery || []), photoId].filter(Boolean)));
    this.saveData({ ...this.data, gallery: existing, deletedGallery }, { patchKeys: ['gallery', 'deletedGallery'] });
    return this.getGallery();
  }

  mergePhotoGalleryApiPhotos(apiPhotos = [], { broadcast = false } = {}) {
    if (!Array.isArray(apiPhotos) || apiPhotos.length === 0) return this.getGallery();
    const normalizedList = apiPhotos
      .map((raw) => this.normalizeGalleryPhoto(raw))
      .filter(Boolean);
    this.cachedApiGalleryPhotos = normalizedList;
    const deletedSet = new Set(this.data.deletedGallery || []);
    const existing = [...(this.data.gallery || [])];
    const existingIds = new Set(existing.map(g => g?.id).filter(Boolean));
    const additions = [];
    for (const normalized of normalizedList) {
      if (deletedSet.has(normalized.id) || existingIds.has(normalized.id)) continue;
      existingIds.add(normalized.id);
      additions.push(normalized);
    }
    if (additions.length === 0) return this.getGallery();
    const nextGallery = [...additions, ...existing];
    this.saveData({ ...this.data, gallery: nextGallery }, { broadcast, patchKeys: ['gallery'] });
    return this.getGallery();
  }

  async syncGalleryFromApi({ broadcast = false } = {}) {
    if (typeof fetch !== 'function') return this.getGallery();
    try {
      const apiBase = (typeof window !== 'undefined' && import.meta?.env?.VITE_API_URL)
        || (typeof window !== 'undefined' && import.meta?.env?.VITE_API_BASE_URL)
        || 'https://dcvc-api.diversity-collective-vc.workers.dev/api';
      const res = await fetch(`${apiBase}/gallery`);
      if (res.ok) {
        const data = await res.json();
        if (data?.success && Array.isArray(data.photos)) {
          return this.mergePhotoGalleryApiPhotos(data.photos, { broadcast });
        }
      }
    } catch (err) {
      console.warn('[CMS Store] Gallery API sync notice:', err);
    }
    return this.getGallery();
  }

  // --------------------------------------------------------------------------
  // Memory Lane Milestones CRUD
  // --------------------------------------------------------------------------
  getMemoryLane() {
    return this.data.memoryLane;
  }

  saveMilestone(milestone) {
    const existing = [...this.data.memoryLane];
    const index = existing.findIndex(m => m.year === milestone.year);
    if (index >= 0) {
      existing[index] = { ...existing[index], ...milestone };
    } else {
      existing.push(milestone);
      existing.sort((a, b) => parseInt(a.year, 10) - parseInt(b.year, 10));
    }
    this.saveData({ ...this.data, memoryLane: existing }, { patchKeys: ['memoryLane'] });
    return existing;
  }

  saveMemoryLane(milestones) {
    if (!Array.isArray(milestones)) return this.data.memoryLane;
    this.saveData({ ...this.data, memoryLane: milestones }, { patchKeys: ['memoryLane'] });
    return milestones;
  }

  deleteMilestone(year) {
    const existing = this.data.memoryLane.filter(m => m.year !== year);
    this.saveData({ ...this.data, memoryLane: existing }, { patchKeys: ['memoryLane'] });
    return existing;
  }

  // --------------------------------------------------------------------------
  // Sponsors & Partnerships CRUD
  // --------------------------------------------------------------------------
  saveSponsor(sponsor) {
    const existing = [...(this.data.sponsors || sponsorsList || [])];
    const targetId = sponsor.id || sponsor.name;
    const index = existing.findIndex(
      (s) => (s.id && s.id === sponsor.id) || (s.name && s.name === targetId)
    );
    if (index >= 0) {
      existing[index] = { ...existing[index], ...sponsor };
    } else {
      existing.unshift({
        ...sponsor,
        id: sponsor.id || `sp-${Date.now()}`
      });
    }
    this.saveData({ ...this.data, sponsors: existing }, { patchKeys: ['sponsors'] });
    return existing;
  }

  saveSponsors(sponsors) {
    if (!Array.isArray(sponsors)) return this.getSponsors();
    this.saveData({ ...this.data, sponsors }, { patchKeys: ['sponsors'] });
    return sponsors;
  }

  deleteSponsor(idOrName) {
    const existing = (this.data.sponsors || sponsorsList || []).filter(
      (s) => s.id !== idOrName && s.name !== idOrName
    );
    this.saveData({ ...this.data, sponsors: existing }, { patchKeys: ['sponsors'] });
    return existing;
  }

  // --------------------------------------------------------------------------
  // P.R.I.D.E. Trainings CRUD
  // --------------------------------------------------------------------------
  saveTraining(training) {
    const existing = [...(this.data.trainings || trainingCourses || [])];
    const slug =
      training.slug ||
      (training.title || 'training').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const index = existing.findIndex(
      (t) => (t.id && t.id === training.id) || t.slug === slug
    );
    if (index >= 0) {
      existing[index] = { ...existing[index], ...training, slug };
    } else {
      existing.unshift({
        ...training,
        id: training.id || `trn-${Date.now()}`,
        slug,
        learningObjectives: Array.isArray(training.learningObjectives)
          ? training.learningObjectives
          : [],
        materials: Array.isArray(training.materials) ? training.materials : []
      });
    }
    this.saveData({ ...this.data, trainings: existing }, { patchKeys: ['trainings'] });
    return existing;
  }

  saveTrainings(trainings) {
    if (!Array.isArray(trainings)) return this.getTrainings();
    this.saveData({ ...this.data, trainings }, { patchKeys: ['trainings'] });
    return trainings;
  }

  deleteTraining(slugOrId) {
    const existing = (this.data.trainings || trainingCourses || []).filter(
      (t) => t.slug !== slugOrId && t.id !== slugOrId
    );
    this.saveData({ ...this.data, trainings: existing }, { patchKeys: ['trainings'] });
    return existing;
  }

  getTrainingPageContent() {
    return {
      ...DEFAULT_TRAINING_PAGE_CONTENT,
      ...(this.data?.trainingPageContent || {})
    };
  }

  saveTrainingPageContent(updates) {
    const current = this.getTrainingPageContent();
    const updated = {
      ...current,
      ...updates
    };
    this.saveData({ ...this.data, trainingPageContent: updated }, { patchKeys: ['trainingPageContent'] });
    return updated;
  }

  // --------------------------------------------------------------------------
  // Community Peer Groups CRUD
  // --------------------------------------------------------------------------
  getCommunityGroups() {
    const list = this.data.communityGroups || communityGroups || [];
    return list.map((g, idx) => {
      const defaultMatch = (communityGroups || []).find(
        (cg) => cg.name === g.name || (cg.slug && cg.slug === g.slug)
      );
      const name = g.name || g.title || defaultMatch?.name || `Community Circle ${idx + 1}`;
      const slug = g.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const id = g.id || `cg-${slug}`;
      const image = g.image || (Array.isArray(g.images) && g.images[0]) || defaultMatch?.image || '/images/community-gathering.jpg';
      const hasExplicitExternal = Object.prototype.hasOwnProperty.call(g, 'externalLink');
      const resolvedExternalLink = g.showExternalLink === false
        ? ''
        : (hasExplicitExternal ? (g.externalLink || '') : (defaultMatch?.externalLink || ''));
      const resolvedShowExternal = g.showExternalLink !== undefined
        ? Boolean(g.showExternalLink && resolvedExternalLink)
        : Boolean(resolvedExternalLink);
      return {
        ...defaultMatch,
        ...g,
        id,
        slug,
        name,
        image,
        images: Array.isArray(g.images) && g.images.length > 0 ? g.images : [image],
        externalLink: resolvedExternalLink,
        externalLinkLabel: g.externalLinkLabel || defaultMatch?.externalLinkLabel || 'Info',
        showExternalLink: resolvedShowExternal
      };
    });
  }

  saveCommunityGroup(group) {
    const existing = [...this.getCommunityGroups()];
    const name = (group.name || group.title || 'Community Circle').trim();
    const slug =
      (group.slug || '').trim() ||
      name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const id = group.id || `cg-${slug}`;
    const image = group.image || (Array.isArray(group.images) && group.images[0]) || '/images/community-gathering.jpg';
    const cleanExternalLink = group.showExternalLink === false ? '' : String(group.externalLink || '').trim();
    const payload = {
      ...group,
      id,
      slug,
      name,
      image,
      images: Array.isArray(group.images) && group.images.length > 0 ? group.images : [image],
      externalLink: cleanExternalLink,
      externalLinkLabel: String(group.externalLinkLabel || 'Info').trim() || 'Info',
      showExternalLink: group.showExternalLink !== undefined ? Boolean(group.showExternalLink && cleanExternalLink) : Boolean(cleanExternalLink)
    };

    const index = existing.findIndex(
      (g) => (g.id && g.id === id) || (g.slug && g.slug === slug) || (g.name && g.name.toLowerCase() === name.toLowerCase())
    );
    if (index >= 0) {
      existing[index] = { ...existing[index], ...payload };
    } else {
      existing.unshift(payload);
    }
    const groupLower = name.toLowerCase();
    let eventsChanged = false;
    const updatedEvents = Array.isArray(this.data.events)
      ? this.data.events.map((evt) => {
          const isAidsWalk = evt.id === 'historical-mini-aids-walk-2026' || evt.id === 'aids-walk-ventura' || evt.slug === 'mini-aids-walk-ventura-2026';
          if (isAidsWalk) return evt;
          const evtTitle = String(evt?.title || '').toLowerCase().trim();
          const evtSlug = String(evt?.slug || '').toLowerCase().trim();
          const matchesGroup =
            (groupLower && (evtTitle === groupLower || evtTitle.includes(groupLower) || groupLower.includes(evtTitle))) ||
            (slug && evtSlug.includes(slug)) ||
            (slug.includes('transverse') && evtTitle.includes('transverse')) ||
            (slug.includes('pflag') && evtTitle === 'pflag');
          if (matchesGroup && payload.image && isLegacyOrEmptyEventImage(evt.image)) {
            eventsChanged = true;
            return { ...evt, image: payload.image, images: payload.images };
          }
          return evt;
        })
      : this.data.events;
    this.saveData(
      { ...this.data, communityGroups: existing, events: updatedEvents },
      { patchKeys: eventsChanged ? ['communityGroups', 'events'] : ['communityGroups'] }
    );
    return existing;
  }

  // --------------------------------------------------------------------------
  // Special Engagements (Amplify Arts & Hosted Collectives) CRUD
  // --------------------------------------------------------------------------
  getSpecialEngagements() {
    const deletedSet = new Set(
      (Array.isArray(this.data.deletedSpecialEngagements) ? this.data.deletedSpecialEngagements : [])
        .map((k) => String(k || '').toLowerCase().trim())
        .filter(Boolean)
    );
    const saved = Array.isArray(this.data.specialEngagements)
      ? this.data.specialEngagements
      : (specialEngagements || []);
    return saved
      .filter((item) => {
        const idKey = String(item?.id || '').toLowerCase().trim();
        const slugKey = String(item?.slug || '').toLowerCase().trim();
        return !deletedSet.has(idKey) && !deletedSet.has(slugKey);
      })
      .map((item, idx) => {
        const seedMatch = (specialEngagements || []).find(
          (s) => (s.id && s.id === item.id) || (s.slug && s.slug === item.slug)
        );
        const title = item.title || seedMatch?.title || `Special Engagement ${idx + 1}`;
        const slug = item.slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
        const id = item.id || seedMatch?.id || slug;
        const hasExplicitSeImages = Array.isArray(item.images);
        const cleanSeArr = hasExplicitSeImages ? item.images.filter(Boolean) : [];
        const seHidden = item.hideImage === true || (hasExplicitSeImages && cleanSeArr.length === 0 && !item.image);
        const rawSePrimary = cleanSeArr[0] || item.image || '';
        const isLegacyFakeStock = rawSePrimary === '/images/youth-umbrella.jpg' || rawSePrimary === '/images/community-gathering.jpg';
        const image = seHidden
          ? ''
          : ((rawSePrimary && !isLegacyFakeStock ? rawSePrimary : '') || seedMatch?.image || '/images/media/1dcvc-mx7zuanv.webp');
        const resolvedSeImages = seHidden
          ? []
          : (cleanSeArr.length > 0 && !isLegacyFakeStock ? cleanSeArr : (image ? [image] : []));
        const defaultLink = `/special-engagements/${slug}`;
        const rawLink = (item.link || '').trim();
        const resolvedLink = !rawLink || rawLink === '/programs' || rawLink === '/community'
          ? (seedMatch?.link && !['/programs', '/community'].includes(seedMatch.link) ? seedMatch.link : defaultLink)
          : rawLink;
        return {
          ...(seedMatch || {}),
          ...item,
          id,
          slug,
          title,
          image,
          images: resolvedSeImages,
          hideImage: seHidden,
          ctaText: item.ctaText || 'Learn More',
          link: resolvedLink
        };
      });
  }

  saveSpecialEngagement(item) {
    if (!item || typeof item !== 'object') return this.getSpecialEngagements();
    const existing = [...this.getSpecialEngagements()];
    const title = (item.title || 'Special Engagement').trim();
    const slug = (item.slug || '').trim() || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const id = item.id || item.originalId || slug;
    const hasExplicitSeImages = Array.isArray(item.images);
    const rawSeImages = hasExplicitSeImages ? item.images.filter(Boolean) : [];
    const seHidden = item.hideImage === true || (hasExplicitSeImages && rawSeImages.length === 0 && !item.image);
    const image = seHidden
      ? ''
      : (rawSeImages.length > 0
          ? (item.image && rawSeImages.includes(item.image) ? item.image : rawSeImages[0])
          : (item.image || '/images/youth-umbrella.jpg'));
    const syncedSeImages = seHidden
      ? []
      : (rawSeImages.length > 0
          ? [image, ...rawSeImages.filter((u) => u !== image)]
          : (image ? [image] : []));
    const rawLink = (item.link || '').trim();
    const payload = {
      ...item,
      id,
      slug,
      title,
      image,
      images: syncedSeImages,
      hideImage: seHidden,
      ctaText: item.ctaText || 'Learn More',
      link: !rawLink || rawLink === '/programs' || rawLink === '/community' ? `/special-engagements/${slug}` : rawLink
    };

    const index = existing.findIndex(
      (se) =>
        (item.originalId && se.id === item.originalId) ||
        (item.originalSlug && se.slug === item.originalSlug) ||
        (se.id && se.id === id) ||
        (se.slug && se.slug === slug)
    );
    if (index >= 0) {
      existing[index] = { ...existing[index], ...payload };
    } else {
      existing.unshift(payload);
    }

    const restoreTargets = new Set(
      [id, slug, item.originalId, item.originalSlug]
        .filter(Boolean)
        .map((k) => String(k).toLowerCase().trim())
    );
    const deleted = (this.data.deletedSpecialEngagements || []).filter(
      (k) => !restoreTargets.has(String(k || '').toLowerCase().trim())
    );
    this.saveData(
      { ...this.data, specialEngagements: existing, deletedSpecialEngagements: deleted },
      { patchKeys: ['specialEngagements', 'deletedSpecialEngagements'] }
    );
    return existing;
  }

  deleteSpecialEngagement(idOrSlug) {
    if (!idOrSlug) return this.getSpecialEngagements();
    const target = String(idOrSlug).toLowerCase().trim();
    const existing = this.getSpecialEngagements().filter(
      (se) =>
        String(se.id || '').toLowerCase().trim() !== target &&
        String(se.slug || '').toLowerCase().trim() !== target &&
        String(se.title || '').toLowerCase().trim() !== target
    );
    const deleted = Array.from(new Set([...(this.data.deletedSpecialEngagements || []), target]));
    this.saveData(
      { ...this.data, specialEngagements: existing, deletedSpecialEngagements: deleted },
      { patchKeys: ['specialEngagements', 'deletedSpecialEngagements'] }
    );
    return existing;
  }

  deleteCommunityGroup(slugOrId) {
    if (!slugOrId) return this.getCommunityGroups();
    const target = String(slugOrId || '').toLowerCase().trim();
    const item = this.getCommunityGroups().find(
      (g) => String(g.slug || '').toLowerCase() === target ||
             String(g.id || '').toLowerCase() === target ||
             String(g.name || '').toLowerCase() === target
    );
    const toDelete = [target];
    if (item?.id) toDelete.push(String(item.id).toLowerCase().trim());
    if (item?.slug) toDelete.push(String(item.slug).toLowerCase().trim());
    const deletedList = Array.from(new Set([...(this.data?.deletedCommunityGroups || []), ...toDelete]));
    const existing = this.getCommunityGroups().filter(
      (g) => String(g.slug || '').toLowerCase() !== target &&
             String(g.id || '').toLowerCase() !== target &&
             String(g.name || '').toLowerCase() !== target
    );
    this.saveData(
      { ...this.data, communityGroups: existing, deletedCommunityGroups: deletedList },
      { patchKeys: ['communityGroups', 'deletedCommunityGroups'] }
    );
    return existing;
  }

  // --------------------------------------------------------------------------
  // Podcasts & Media CRUD
  // --------------------------------------------------------------------------
  getPodcasts() {
    return mergePodcastsWithDefaults(this.data.podcasts, INITIAL_CMS_DATA.podcasts, this.data.deletedPodcasts || []);
  }

  savePodcast(podcast) {
    const slug = podcast.slug || (podcast.title || 'new-episode').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const deleted = (this.data.deletedPodcasts || []).filter(s => String(s).toLowerCase() !== String(podcast.id).toLowerCase() && String(s).toLowerCase() !== slug.toLowerCase());
    const existing = [...this.getPodcasts()];
    const index = existing.findIndex(p => p.id === podcast.id || p.slug === slug);
    if (index >= 0) {
      existing[index] = { ...existing[index], ...podcast, slug };
    } else {
      existing.unshift({
        ...podcast,
        id: podcast.id || `pod-${Date.now()}`,
        slug,
        episodeNumber: podcast.episodeNumber || (existing.length + 1)
      });
    }
    this.saveData(
      { ...this.data, podcasts: existing, deletedPodcasts: deleted },
      { patchKeys: ['podcasts', 'deletedPodcasts'] }
    );
    return existing;
  }

  savePodcasts(podcasts) {
    if (!Array.isArray(podcasts)) return this.getPodcasts();
    this.saveData({ ...this.data, podcasts }, { patchKeys: ['podcasts'] });
    return podcasts;
  }

  deletePodcast(slugOrId) {
    if (!slugOrId) return this.getPodcasts();
    const target = String(slugOrId).toLowerCase().trim();
    const item = this.getPodcasts().find(p => String(p.id || '').toLowerCase() === target || String(p.slug || '').toLowerCase() === target);
    const toDelete = [target];
    if (item?.id) toDelete.push(String(item.id).toLowerCase().trim());
    if (item?.slug) toDelete.push(String(item.slug).toLowerCase().trim());
    const deletedList = Array.from(new Set([...(this.data.deletedPodcasts || []), ...toDelete]));
    const existing = this.getPodcasts().filter(p => String(p.slug || '').toLowerCase() !== target && String(p.id || '').toLowerCase() !== target);
    this.saveData(
      { ...this.data, podcasts: existing, deletedPodcasts: deletedList },
      { patchKeys: ['podcasts', 'deletedPodcasts'] }
    );
    return existing;
  }

  deleteAllPodcasts() {
    const allIds = [
      ...(this.getPodcasts() || []).map(p => p.id),
      ...(this.getPodcasts() || []).map(p => p.slug),
      ...(INITIAL_CMS_DATA.podcasts || []).map(p => p.id),
      ...(INITIAL_CMS_DATA.podcasts || []).map(p => p.slug)
    ].filter(Boolean).map(s => String(s).toLowerCase().trim());
    const deletedList = Array.from(new Set([...(this.data.deletedPodcasts || []), ...allIds]));
    this.saveData(
      { ...this.data, podcasts: [], deletedPodcasts: deletedList },
      { patchKeys: ['podcasts', 'deletedPodcasts'] }
    );
    return [];
  }

  // --------------------------------------------------------------------------
  // Media & Podcast Content Suggestions CRUD
  // --------------------------------------------------------------------------
  getMediaSuggestions() {
    return this.data.mediaSuggestions || [];
  }

  saveMediaSuggestion(suggestion) {
    const existing = [...this.getMediaSuggestions()];
    const newSuggestion = {
      ...suggestion,
      id: suggestion.id || `sug-${Date.now()}`,
      status: suggestion.status || 'new',
      createdAt: suggestion.createdAt || new Date().toISOString()
    };
    existing.unshift(newSuggestion);
    this.saveData({ ...this.data, mediaSuggestions: existing }, { patchKeys: ['mediaSuggestions'] });
    return newSuggestion;
  }

  updateMediaSuggestion(id, patch) {
    const existing = [...this.getMediaSuggestions()];
    const index = existing.findIndex(s => s.id === id);
    if (index >= 0) {
      existing[index] = { ...existing[index], ...patch, updatedAt: new Date().toISOString() };
      this.saveData({ ...this.data, mediaSuggestions: existing }, { patchKeys: ['mediaSuggestions'] });
    }
    return existing;
  }

  deleteMediaSuggestion(id) {
    const existing = this.getMediaSuggestions().filter(s => s.id !== id);
    this.saveData({ ...this.data, mediaSuggestions: existing }, { patchKeys: ['mediaSuggestions'] });
    return existing;
  }

  // --------------------------------------------------------------------------
  // Sponsorship Document Library & Page Content CRUD
  // --------------------------------------------------------------------------
  getSponsorshipDocuments(includeDrafts = true) {
    const docs = mergeSponsorshipDocumentsWithDefaults(
      this.data?.sponsorshipDocuments,
      INITIAL_CMS_DATA.sponsorshipDocuments,
      this.data?.deletedSponsorshipDocuments || []
    );
    if (!includeDrafts) {
      return docs.filter(d => d.status === 'published');
    }
    return docs;
  }

  getPublishedSponsorshipDocuments() {
    return this.getSponsorshipDocuments(false);
  }

  saveSponsorshipDocument(doc) {
    if (!doc || typeof doc !== 'object') return this.getSponsorshipDocuments(true);
    const existing = [...this.getSponsorshipDocuments(true)];
    const id = doc.id || `doc-${Date.now()}`;
    const cleanDoc = {
      ...doc,
      id,
      title: doc.title?.trim() || 'Untitled Sponsorship Document',
      description: doc.description?.trim() || '',
      category: doc.category || 'Other',
      year: doc.year ? String(doc.year).trim() : '2027',
      fileUrl: doc.fileUrl || '',
      fileName: doc.fileName || 'document.pdf',
      fileSize: doc.fileSize || 'PDF',
      status: doc.status === 'draft' ? 'draft' : 'published',
      displayOrder: typeof doc.displayOrder === 'number' ? doc.displayOrder : (existing.length + 1),
      updatedAt: new Date().toISOString()
    };
    if (!cleanDoc.createdAt) {
      cleanDoc.createdAt = new Date().toISOString();
    }

    const idx = existing.findIndex(d => String(d.id).toLowerCase() === String(id).toLowerCase());
    if (idx >= 0) {
      existing[idx] = cleanDoc;
    } else {
      existing.push(cleanDoc);
    }

    // Sort by displayOrder
    existing.sort((a, b) => (Number(a.displayOrder) || 0) - (Number(b.displayOrder) || 0));

    // Remove from deleted list if it was previously marked deleted
    const deletedList = (this.data?.deletedSponsorshipDocuments || []).filter(
      d => String(d).toLowerCase() !== String(id).toLowerCase()
    );

    this.saveData(
      {
        ...this.data,
        sponsorshipDocuments: existing,
        deletedSponsorshipDocuments: deletedList
      },
      { patchKeys: ['sponsorshipDocuments', 'deletedSponsorshipDocuments'] }
    );
    return existing;
  }

  deleteSponsorshipDocument(id) {
    const deletedId = String(id).trim();
    const deletedList = Array.from(new Set([...(this.data?.deletedSponsorshipDocuments || []), deletedId]));
    const existing = this.getSponsorshipDocuments(true).filter(d => String(d.id).toLowerCase() !== deletedId.toLowerCase());
    this.saveData(
      {
        ...this.data,
        sponsorshipDocuments: existing,
        deletedSponsorshipDocuments: deletedList
      },
      { patchKeys: ['sponsorshipDocuments', 'deletedSponsorshipDocuments'] }
    );
    return existing;
  }

  reorderSponsorshipDocuments(orderedIds) {
    if (!Array.isArray(orderedIds)) return this.getSponsorshipDocuments(true);
    const idOrderMap = new Map(orderedIds.map((id, index) => [String(id).toLowerCase(), index + 1]));
    const existing = this.getSponsorshipDocuments(true).map(doc => {
      const newOrder = idOrderMap.get(String(doc.id).toLowerCase());
      return {
        ...doc,
        displayOrder: newOrder !== undefined ? newOrder : doc.displayOrder
      };
    });
    existing.sort((a, b) => (Number(a.displayOrder) || 0) - (Number(b.displayOrder) || 0));
    this.saveData({ ...this.data, sponsorshipDocuments: existing }, { patchKeys: ['sponsorshipDocuments'] });
    return existing;
  }

  getSponsorshipPageContent() {
    const saved = this.data?.sponsorshipPageContent || {};
    const defaultCollage = DEFAULT_SPONSORSHIP_PAGE_CONTENT.heroCollage;
    const savedCollage = Array.isArray(saved.heroCollage) && saved.heroCollage.length > 0
      ? saved.heroCollage.map((item, idx) => {
          const merged = { ...(defaultCollage[idx] || {}), ...item };
          if (merged.image === '/images/pride-prom.jpeg') {
            merged.image = '/images/media/20240504-195308-mx5mubky.webp';
          }
          return merged;
        })
      : defaultCollage;
    const savedTiers = Array.isArray(saved.tiers)
      ? saved.tiers.map((tier, idx) => ({
          ...(DEFAULT_SPONSORSHIP_PAGE_CONTENT.tiers[idx] ? { image: DEFAULT_SPONSORSHIP_PAGE_CONTENT.tiers[idx].image } : {}),
          ...tier
        }))
      : DEFAULT_SPONSORSHIP_PAGE_CONTENT.tiers;
    const savedPathways = Array.isArray(saved.activationPathways)
      ? saved.activationPathways.map((p, idx) => ({
          ...(DEFAULT_SPONSORSHIP_PAGE_CONTENT.activationPathways[idx] ? { image: DEFAULT_SPONSORSHIP_PAGE_CONTENT.activationPathways[idx].image } : {}),
          ...p
        }))
      : DEFAULT_SPONSORSHIP_PAGE_CONTENT.activationPathways;

    return {
      ...DEFAULT_SPONSORSHIP_PAGE_CONTENT,
      ...saved,
      heroCollage: savedCollage,
      pillars: Array.isArray(saved.pillars) ? saved.pillars : DEFAULT_SPONSORSHIP_PAGE_CONTENT.pillars,
      tiers: savedTiers,
      comparisonRows: Array.isArray(saved.comparisonRows) ? saved.comparisonRows : DEFAULT_SPONSORSHIP_PAGE_CONTENT.comparisonRows,
      impactMetrics: Array.isArray(saved.impactMetrics) ? saved.impactMetrics : DEFAULT_SPONSORSHIP_PAGE_CONTENT.impactMetrics,
      activationPathways: savedPathways
    };
  }

  saveSponsorshipPageContent(updates) {
    const current = this.getSponsorshipPageContent();
    const updated = {
      ...current,
      ...updates
    };
    this.saveData({ ...this.data, sponsorshipPageContent: updated }, { patchKeys: ['sponsorshipPageContent'] });
    return updated;
  }
}

export const cmsStore = new CmsStoreEngine();

