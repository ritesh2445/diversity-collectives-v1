/**
 * Diversity Collective Ventura County — Authoritative Live Site State Service
 * Persists Hero design, Homepage layout blocks, Global Site Theme, and CMS overrides
 * in Turso with strict sanitization, URL allowlisting, and atomic version increments.
 */

const SAFE_URL_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);
const SAFE_DATA_IMAGE_RE = /^data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=\s_-]+$/i;
const SAFE_HERO_ID_RE = /^[a-z0-9-]{1,64}$/i;
const SAFE_BLOCK_TYPE_RE = /^[a-z0-9_]{1,64}$/i;
const SAFE_FONT_NAME_RE = /^[A-Za-z0-9 _-]{1,64}$/;
const SAFE_COLOR_RE = /^(#[0-9a-f]{3,8}|rgba?\([^;{}<>]+\)|linear-gradient\([^;{}<>]+\))$/i;
const SAFE_UNIT_RE = /^\d+(?:\.\d+)?(px|rem|em|%)?$/i;

/**
 * Fake placeholder podcast IDs/slugs that were seeded during development.
 * Any episode matching these identifiers must be stripped from the live state
 * regardless of how they entered the database — they must never return after
 * an admin deletes them.
 */
const FAKE_PODCAST_IDS = new Set([
  'pod-1', 'pod-2', 'pod-3', 'pod-4',
  'decade-of-resilience-founding-story',
  'rainbow-umbrella-youth-voices',
  'diversity-shines-healthcare-equity',
  'affirming-business-network-allies-in-action'
]);

/**
 * Fake placeholder sponsorship document IDs that were seeded during development.
 * Strip these from the live state so admin-uploaded real PDFs are never replaced.
 */
const FAKE_SPONSORSHIP_DOC_IDS = new Set([
  'doc-2027-cover-letter',
  'doc-2027-opportunities-packet',
  'doc-2027-strategic-proposal'
]);

/**
 * Fake placeholder news article slugs/IDs that were seeded during development.
 * Strip these from live state so deleted fake/seed articles can never return.
 */
const FAKE_NEWS_IDS = new Set([
  'ventura-county-pride-2026-announcement',
  'diversity-shines-mobile-testing-expansion',
  'youth-voices-reflections-on-affirming-spaces',
  'your-rights-in-california',
  'transgender-day-of-remembrance-tdor',
  'have-a-sexual-health-emergency',
  'cdc-declares-mpox-a-public-health-emergency',
  'gsa-leadership-summit',
  'pride-prom-2026',
  'botanical-gardens-2026',
  'surviving-the-holidays-tips-and-resources'
]);

/**
 * Fix stale CMS text that was saved with incorrect wording.
 * Replaces "Gatherings" with "Events" in any page block CTA text.
 */
function fixStaleCtaText(state) {
  if (!state || !Array.isArray(state.pageBlocks)) return false;
  let changed = false;
  for (const block of state.pageBlocks) {
    if (block && typeof block.ctaText === 'string' && block.ctaText.includes('Gatherings')) {
      block.ctaText = block.ctaText.replace(/Gatherings/g, 'Events');
      changed = true;
    }
    if (block && typeof block.description === 'string' && block.description.includes('community gatherings')) {
      block.description = block.description.replace(/community gatherings/g, 'community events');
      changed = true;
    }
  }
  return changed;
}

/**
 * Strip fake seed podcasts from a parsed state object (mutates state.cmsData.podcasts in-place).
 * Returns true when at least one fake episode was removed (caller may want to re-persist).
 */
function purgeFakePodcasts(state) {
  if (!state || !state.cmsData || !Array.isArray(state.cmsData.podcasts)) return false;
  const before = state.cmsData.podcasts.length;
  state.cmsData.podcasts = state.cmsData.podcasts.filter(ep => {
    if (!ep || typeof ep !== 'object') return false;
    return !FAKE_PODCAST_IDS.has(ep.id) && !FAKE_PODCAST_IDS.has(ep.slug);
  });
  return state.cmsData.podcasts.length < before;
}

/**
 * Strip fake seed sponsorship documents from a parsed state object.
 * Returns true when at least one fake document was removed.
 */
function purgeFakeSponsorshipDocs(state) {
  if (!state || !state.cmsData || !Array.isArray(state.cmsData.sponsorshipDocuments)) return false;
  const before = state.cmsData.sponsorshipDocuments.length;
  state.cmsData.sponsorshipDocuments = state.cmsData.sponsorshipDocuments.filter(doc => {
    if (!doc || typeof doc !== 'object') return false;
    return !FAKE_SPONSORSHIP_DOC_IDS.has(doc.id);
  });
  return state.cmsData.sponsorshipDocuments.length < before;
}

/**
 * Strip fake seed news articles from a parsed state object and record them in deletedNews.
 * Returns true when at least one fake article was removed.
 */
function purgeFakeNews(state) {
  if (!state || !state.cmsData || !Array.isArray(state.cmsData.news)) return false;
  const before = state.cmsData.news.length;
  const purgedIds = [];
  state.cmsData.news = state.cmsData.news.filter(art => {
    if (!art || typeof art !== 'object') return false;
    const id = String(art.id || '').trim().toLowerCase();
    const slug = String(art.slug || '').trim().toLowerCase();
    if (FAKE_NEWS_IDS.has(id) || FAKE_NEWS_IDS.has(slug)) {
      if (id) purgedIds.push(id);
      if (slug) purgedIds.push(slug);
      return false;
    }
    return true;
  });
  if (purgedIds.length > 0) {
    state.cmsData.deletedNews = Array.from(new Set([
      ...(Array.isArray(state.cmsData.deletedNews) ? state.cmsData.deletedNews : []),
      ...purgedIds
    ]));
  }
  return state.cmsData.news.length < before;
}

const MAX_STATE_BYTES = 5 * 1024 * 1024; // 5 MB cap on serialized live state

export function sanitizePublicUrl(value, fallback = '') {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  if (trimmed.startsWith('#')) {
    return trimmed;
  }
  if (SAFE_DATA_IMAGE_RE.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (SAFE_URL_PROTOCOLS.has(parsed.protocol)) {
      return trimmed;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

const URL_LIKE_KEY_RE = /(url|link|href|image|photo|src|logo|cover|avatar|website|spotlightImage|heroImage)$/i;

function sanitizeGenericValue(val, keyName = '', depth = 0) {
  if (depth > 6) return undefined;
  if (val === null || val === undefined) return val;
  if (typeof val === 'boolean' || typeof val === 'number') {
    return Number.isNaN(val) ? undefined : val;
  }
  if (typeof val === 'string') {
    if (URL_LIKE_KEY_RE.test(keyName)) {
      return sanitizePublicUrl(val, '');
    }
    return val;
  }
  if (Array.isArray(val)) {
    return val
      .slice(0, 250)
      .map((item) => sanitizeGenericValue(item, '', depth + 1))
      .filter((item) => item !== undefined);
  }
  if (typeof val === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(val)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      const sanitized = sanitizeGenericValue(v, k, depth + 1);
      if (sanitized !== undefined) {
        clean[k] = sanitized;
      }
    }
    return clean;
  }
  return undefined;
}

export function sanitizeSiteTheme(rawTheme) {
  if (!rawTheme || typeof rawTheme !== 'object' || Array.isArray(rawTheme)) {
    return null;
  }
  const clean = {};
  for (const [key, val] of Object.entries(rawTheme)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    if (key === 'headingFont' || key === 'bodyFont') {
      if (typeof val === 'string' && SAFE_FONT_NAME_RE.test(val.trim())) {
        clean[key] = val.trim();
      }
    } else if (key === 'fontScale') {
      const num = Number(val);
      if (Number.isFinite(num) && num >= 0.7 && num <= 1.5) {
        clean[key] = num;
      }
    } else if (key === 'fontSizeScale') {
      const num = Number(val);
      if (Number.isFinite(num) && num >= 75 && num <= 140) {
        clean[key] = num;
      }
    } else if (key === 'cardElevation') {
      if (['subtle', 'standard', 'pronounced'].includes(val)) {
        clean[key] = val;
      }
    } else if (/radius/i.test(key)) {
      if (typeof val === 'string' && SAFE_UNIT_RE.test(val.trim())) {
        clean[key] = val.trim();
      }
    } else if (
      typeof val === 'string' &&
      (SAFE_COLOR_RE.test(val.trim()) || val.trim().toLowerCase() === 'transparent')
    ) {
      clean[key] = val.trim();
    }
  }
  return Object.keys(clean).length > 0 ? clean : null;
}

export function sanitizeCardThemes(rawThemes) {
  if (!rawThemes || typeof rawThemes !== 'object' || Array.isArray(rawThemes)) {
    return null;
  }
  const clean = { resources: {}, community: {} };
  const processGroup = (groupObj, target) => {
    if (!groupObj || typeof groupObj !== 'object') return;
    for (const [catName, themeObj] of Object.entries(groupObj)) {
      if (catName === '__proto__' || catName === 'constructor' || catName === 'prototype') continue;
      if (!themeObj || typeof themeObj !== 'object') continue;
      const cleanTheme = {};
      for (const [prop, val] of Object.entries(themeObj)) {
        if (typeof val === 'string') {
          cleanTheme[prop] = val.trim().slice(0, 120);
        }
      }
      if (Object.keys(cleanTheme).length > 0) {
        target[catName.slice(0, 100)] = cleanTheme;
      }
    }
  };
  processGroup(rawThemes.resources, clean.resources);
  processGroup(rawThemes.community, clean.community);
  return (Object.keys(clean.resources).length > 0 || Object.keys(clean.community).length > 0) ? clean : null;
}

export function sanitizeLayoutBlocks(rawBlocks) {
  if (!Array.isArray(rawBlocks)) return null;
  const blocks = [];
  for (let i = 0; i < Math.min(rawBlocks.length, 30); i++) {
    const raw = rawBlocks[i];
    if (!raw || typeof raw !== 'object' || typeof raw.type !== 'string') continue;
    const blockType = raw.type.trim();
    if (!SAFE_BLOCK_TYPE_RE.test(blockType)) continue;
    blocks.push({
      id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 80) : `block-${blockType}`,
      type: blockType,
      title: typeof raw.title === 'string' ? raw.title.slice(0, 140) : blockType,
      enabled: raw.enabled !== false,
      props: sanitizeGenericValue(raw.props && typeof raw.props === 'object' ? raw.props : {}, '', 1) || {}
    });
  }
  return blocks.length > 0 ? blocks : null;
}

const CMS_ALLOWED_KEYS = new Set([
  'programs',
  'specialEngagements',
  'events',
  'news',
  'resources',
  'staff',
  'gallery',
  'deletedGallery',
  'memoryLane',
  'settings',
  'trainings',
  'testimonials',
  'lastUpdated',
  'deletedPrograms',
  'deletedSpecialEngagements',
  'deletedEvents',
  'deletedStaff',
  'staffImageOverrides',
  'imageOverrides',
  'communityGroups',
  'podcasts',
  'businesses',
  'sponsors',
  'sponsorshipDocuments',
  'sponsorshipPageContent',
  'trainingPageContent',
  'weeklySchedule',
  'customKnowledge',
  'mediaSuggestions',
  'deletedBusinesses',
  'deletedResources',
  'deletedNews',
  'deletedSponsorshipDocuments',
  'deletedPodcasts',
  'deletedCommunityGroups',
  'deletedSpecialEngagements'
]);

const SAFE_STATUS_TYPE_RE = /^(live|launch_timer|maintenance|custom)$/i;
const SAFE_STATUS_ID_RE = /^[a-z0-9_-]{1,64}$/i;

function sanitizeSiteStatus(rawStatus) {
  if (!rawStatus || typeof rawStatus !== 'object' || Array.isArray(rawStatus)) return null;
  const clean = {};
  for (const [key, val] of Object.entries(rawStatus)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    if (key === 'id') {
      if (typeof val === 'string' && SAFE_STATUS_ID_RE.test(val.trim())) clean.id = val.trim();
    } else if (key === 'name') {
      if (typeof val === 'string') clean.name = val.trim().slice(0, 120);
    } else if (key === 'type') {
      if (typeof val === 'string' && SAFE_STATUS_TYPE_RE.test(val.trim())) clean.type = val.trim().toLowerCase();
    } else if (key === 'isActive') {
      clean.isActive = Boolean(val);
    } else if (key === 'isPredefined') {
      clean.isPredefined = Boolean(val);
    } else if (key === 'message') {
      if (typeof val === 'string') clean.message = val.trim().slice(0, 500);
    } else if (key === 'timerEnd') {
      if (typeof val === 'string' || val === null) clean.timerEnd = val;
    } else if (key === 'quotes') {
      if (Array.isArray(val)) {
        clean.quotes = val.filter(q => typeof q === 'string').map(q => q.trim().slice(0, 300)).slice(0, 50);
      }
    } else if (key === 'gradientColors') {
      if (Array.isArray(val)) {
        clean.gradientColors = val.filter(c => typeof c === 'string' && SAFE_COLOR_RE.test(c.trim())).slice(0, 20);
      }
    } else if (key === 'fontFamily') {
      if (typeof val === 'string') clean.fontFamily = val.trim().slice(0, 100);
    } else if (key === 'createdAt' || key === 'updatedAt') {
      if (typeof val === 'string') clean[key] = val;
    }
  }
  return Object.keys(clean).length > 0 ? clean : null;
}

export function sanitizeCmsData(rawCms) {
  if (!rawCms || typeof rawCms !== 'object' || Array.isArray(rawCms)) return null;
  const clean = {};
  for (const [key, val] of Object.entries(rawCms)) {
    if (!CMS_ALLOWED_KEYS.has(key)) continue;
    clean[key] = sanitizeGenericValue(val, key, 1);
  }
  return Object.keys(clean).length > 0 ? clean : null;
}

export function sanitizeSiteStatePatch(patch, existingState = {}) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    throw new Error('Site state payload must be a JSON object.');
  }

  const next = { ...(existingState && typeof existingState === 'object' ? existingState : {}) };

  if (Object.prototype.hasOwnProperty.call(patch, 'heroTheme')) {
    const heroId = typeof patch.heroTheme === 'string' ? patch.heroTheme.trim() : '';
    if (!SAFE_HERO_ID_RE.test(heroId)) {
      throw new Error('Invalid heroTheme identifier.');
    }
    next.heroTheme = heroId;
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'layoutBlocks')) {
    const cleanBlocks = sanitizeLayoutBlocks(patch.layoutBlocks);
    if (!cleanBlocks) {
      throw new Error('layoutBlocks must be a non-empty array of valid sections.');
    }
    next.layoutBlocks = cleanBlocks;
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'siteTheme')) {
    const cleanTheme = sanitizeSiteTheme(patch.siteTheme);
    if (!cleanTheme) {
      throw new Error('siteTheme must contain valid color, font, or spacing tokens.');
    }
    next.siteTheme = {
      ...(next.siteTheme && typeof next.siteTheme === 'object' ? next.siteTheme : {}),
      ...cleanTheme
    };
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'cmsData')) {
    const cleanCms = sanitizeCmsData(patch.cmsData);
    if (!cleanCms) {
      throw new Error('cmsData must be a valid CMS collections object.');
    }
    next.cmsData = {
      ...(next.cmsData && typeof next.cmsData === 'object' ? next.cmsData : {}),
      ...cleanCms,
      lastUpdated: new Date().toISOString()
    };
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'siteStatus')) {
    const cleanStatus = sanitizeSiteStatus(patch.siteStatus);
    if (!cleanStatus) {
      throw new Error('siteStatus must contain valid status configuration.');
    }
    next.siteStatus = cleanStatus;
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'siteFeatures')) {
    const cleanFeatures = sanitizeGenericValue(patch.siteFeatures, '', 1);
    if (cleanFeatures && typeof cleanFeatures === 'object') {
      next.siteFeatures = cleanFeatures;
    }
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'cardThemes')) {
    if (patch.cardThemes === null) {
      delete next.cardThemes;
    } else {
      const cleanThemes = sanitizeCardThemes(patch.cardThemes);
      if (cleanThemes) {
        next.cardThemes = cleanThemes;
      }
    }
  }

  const serialized = JSON.stringify(next);
  if (serialized.length > MAX_STATE_BYTES) {
    throw new Error('Site state payload exceeds maximum allowed size.');
  }

  return next;
}

let siteStateTableEnsured = false;
let siteStatePartsTableEnsured = false;
let siteStateHistoryTableEnsured = false;
let cachedLiveSiteState = null;
let cachedLiveSiteStateAt = 0;
let cachedSiteStateMeta = null;
let cachedSiteStateMetaAt = 0;
let inFlightReadSiteState = null;
const SITE_STATE_CACHE_TTL_MS = 15000;
const SITE_STATE_META_TTL_MS = 5000;
const PART_CHUNK_SIZE = 32000;
const LEGACY_SLICE_SIZE = 60000;
const INLINE_THRESHOLD_BYTES = 80000;

const TOP_PART_KEYS = ['heroTheme', 'layoutBlocks', 'siteTheme', 'siteStatus', 'siteFeatures', 'cardThemes'];
const CMS_DEDICATED_PART_KEYS = new Set([
  'programs',
  'specialEngagements',
  'events',
  'news',
  'resources',
  'staff',
  'staffImageOverrides',
  'gallery',
  'communityGroups',
  'businesses',
  'sponsors',
  'sponsorshipDocuments',
  'sponsorshipPageContent',
  'trainingPageContent',
  'weeklySchedule',
  'trainings',
  'memoryLane',
  'mediaSuggestions',
  'podcasts',
  'imageOverrides'
]);

function isManifestPayload(obj) {
  return Boolean(obj && typeof obj === 'object' && obj.__manifest === 1 && obj.parts && typeof obj.parts === 'object');
}

function invalidateSiteStateCache(nextEntry = null) {
  if (nextEntry) {
    cachedLiveSiteState = nextEntry;
    cachedLiveSiteStateAt = Date.now();
  } else {
    cachedLiveSiteState = null;
    cachedLiveSiteStateAt = 0;
  }
  cachedSiteStateMeta = null;
  cachedSiteStateMetaAt = 0;
}

async function ensureSiteStateTable(db) {
  if (!db || siteStateTableEnsured) return;
  await db.execute({
    sql: `CREATE TABLE IF NOT EXISTS site_state (
      state_key TEXT PRIMARY KEY,
      payload_json TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1,
      updated_by TEXT,
      updated_at TEXT DEFAULT (datetime('now'))
    )`,
    args: []
  });
  siteStateTableEnsured = true;
}

async function ensureSiteStatePartsTable(db) {
  if (!db || siteStatePartsTableEnsured) return;
  await db.execute({
    sql: `CREATE TABLE IF NOT EXISTS site_state_parts (
      part_key TEXT PRIMARY KEY,
      part_json TEXT NOT NULL,
      updated_at TEXT DEFAULT (datetime('now'))
    )`,
    args: []
  });
  siteStatePartsTableEnsured = true;
}

async function ensureSiteStateHistoryTable(db) {
  if (!db || siteStateHistoryTableEnsured) return;
  await db.execute({
    sql: `CREATE TABLE IF NOT EXISTS site_state_history (
      id TEXT PRIMARY KEY,
      prev_payload_json TEXT NOT NULL,
      prev_version INTEGER NOT NULL,
      new_version INTEGER NOT NULL,
      action_label TEXT NOT NULL,
      changed_keys TEXT,
      actor_email TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      undone_at TEXT,
      undone_by TEXT
    )`,
    args: []
  });
  siteStateHistoryTableEnsured = true;
}

function splitStateIntoLogicalParts(state) {
  const parts = new Map();
  if (!state || typeof state !== 'object') return parts;
  const extra = {};

  for (const [k, v] of Object.entries(state)) {
    if (v === undefined) continue;
    if (k === 'cmsData' && v && typeof v === 'object' && !Array.isArray(v)) {
      const cmsOther = {};
      for (const [ck, cv] of Object.entries(v)) {
        if (cv === undefined) continue;
        if (CMS_DEDICATED_PART_KEYS.has(ck)) {
          parts.set(`cms:${ck}`, JSON.stringify(cv));
        } else {
          cmsOther[ck] = cv;
        }
      }
      if (Object.keys(cmsOther).length > 0) {
        parts.set('cms:_other', JSON.stringify(cmsOther));
      }
    } else if (TOP_PART_KEYS.includes(k)) {
      parts.set(k, JSON.stringify(v));
    } else if (!k.startsWith('__')) {
      extra[k] = v;
    }
  }
  if (Object.keys(extra).length > 0) {
    parts.set('_extra', JSON.stringify(extra));
  }
  return parts;
}

function assembleStateFromLogicalParts(parsedMap) {
  const state = {};
  let cmsData = null;

  const ensureCms = () => {
    if (!cmsData) cmsData = {};
    return cmsData;
  };

  for (const [logicalKey, val] of parsedMap.entries()) {
    if (logicalKey === '_extra' && val && typeof val === 'object') {
      Object.assign(state, val);
    } else if (logicalKey === 'cms:_other' && val && typeof val === 'object') {
      Object.assign(ensureCms(), val);
    } else if (logicalKey.startsWith('cms:')) {
      const subKey = logicalKey.slice(4);
      ensureCms()[subKey] = val;
    } else {
      state[logicalKey] = val;
    }
  }
  if (cmsData) {
    state.cmsData = cmsData;
  }
  return state;
}

function getTouchedLogicalKeys(patch) {
  const keys = new Set();
  if (!patch || typeof patch !== 'object') return keys;
  for (const topKey of TOP_PART_KEYS) {
    if (Object.prototype.hasOwnProperty.call(patch, topKey)) {
      keys.add(topKey);
    }
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'cmsData') && patch.cmsData && typeof patch.cmsData === 'object') {
    keys.add('cms:_other');
    for (const ck of Object.keys(patch.cmsData)) {
      if (CMS_DEDICATED_PART_KEYS.has(ck)) {
        keys.add(`cms:${ck}`);
      }
    }
  }
  return keys;
}

function computeManifestBreakdown(manifest) {
  const parts = manifest?.parts || {};
  const topBreakdownMap = {};
  const cmsBreakdown = [];
  let totalBytes = 0;

  for (const [logicalKey, entry] of Object.entries(parts)) {
    const bytes = Number(entry?.bytes || 0);
    totalBytes += bytes;
    if (logicalKey.startsWith('cms:')) {
      topBreakdownMap.cmsData = (topBreakdownMap.cmsData || 0) + bytes;
      const sub = logicalKey.slice(4);
      if (sub !== '_other') {
        cmsBreakdown.push({ key: sub, bytes });
      } else {
        cmsBreakdown.push({ key: 'settings_and_scalars', bytes });
      }
    } else {
      topBreakdownMap[logicalKey] = bytes;
    }
  }

  const topBreakdown = Object.entries(topBreakdownMap).map(([key, bytes]) => ({ key, bytes }));
  return {
    payloadBytes: Number(manifest?.totalBytes || totalBytes),
    topBreakdown,
    cmsBreakdown
  };
}

export async function tursoPipelineExecute(httpCfg, statements, stepLabel = 'query', { timeoutMs = 10000, maxAttempts = 2 } = {}) {
  const toArg = (val) => {
    if (val === null || val === undefined) return { type: 'null' };
    if (typeof val === 'number' && Number.isInteger(val)) return { type: 'integer', value: String(val) };
    if (typeof val === 'number') return { type: 'float', value: val };
    return { type: 'text', value: String(val) };
  };
  const body = JSON.stringify({
    requests: [
      ...statements.map((s) => ({
        type: 'execute',
        stmt: { sql: s.sql, args: (s.args || []).map(toArg) }
      })),
      { type: 'close' }
    ]
  });
  let data = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(`${httpCfg.url}/v2/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${httpCfg.authToken}`,
          'Content-Type': 'application/json'
        },
        body,
        signal: AbortSignal.timeout(timeoutMs)
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        const statusErr = new Error(`Turso HTTP ${res.status} at ${stepLabel}: ${errText.slice(0, 100)}`);
        if (![429, 502, 503, 520, 522, 524].includes(res.status) || attempt === maxAttempts) {
          throw statusErr;
        }
        await new Promise((r) => setTimeout(r, attempt * 300));
        continue;
      }
      data = await res.json();
      break;
    } catch (fetchErr) {
      const msg = fetchErr?.name === 'TimeoutError'
        ? `Turso timeout at ${stepLabel}`
        : `Turso error at ${stepLabel}: ${fetchErr?.message || fetchErr}`;
      if (attempt === maxAttempts) throw new Error(msg);
      await new Promise((r) => setTimeout(r, attempt * 250));
    }
  }
  const out = [];
  for (let i = 0; i < statements.length; i++) {
    const item = data?.results?.[i];
    if (!item || item.type !== 'ok') {
      throw new Error(item?.error?.message || `Turso pipeline step ${i} failed`);
    }
    const cols = item.response?.result?.cols || [];
    const rows = (item.response?.result?.rows || []).map((r) => {
      const obj = {};
      for (let c = 0; c < cols.length; c++) {
        const name = cols[c]?.name || `col${c}`;
        obj[name] = r[c]?.value ?? null;
      }
      return obj;
    });
    out.push({ rows });
  }
  return out;
}

function decodeSqliteJsonEachValue(value, type) {
  if (type === 'null') return null;
  if (type === 'true') return true;
  if (type === 'false') return false;
  if (type === 'integer' || type === 'real') return Number(value);
  if (type === 'array' || type === 'object') {
    return typeof value === 'string' ? JSON.parse(value) : value;
  }
  return value === null || value === undefined ? '' : String(value);
}

async function readLegacySiteStateByKeys(db) {
  const httpCfg = db._tursoHttp;
  const [topRes, cmsMetaRes] = await tursoPipelineExecute(httpCfg, [
    {
      sql: `SELECT json_remove(payload_json, '$.cmsData') AS top_json FROM site_state WHERE state_key = 'live' LIMIT 1`,
      args: []
    },
    {
      sql: `SELECT key, type, LENGTH(value) AS bytes FROM json_each((SELECT json_extract(payload_json, '$.cmsData') FROM site_state WHERE state_key = 'live' LIMIT 1))`,
      args: []
    }
  ]);
  const topJsonStr = topRes?.rows?.[0]?.top_json;
  const state = topJsonStr ? JSON.parse(String(topJsonStr)) : {};

  const cmsEntries = cmsMetaRes?.rows || [];
  if (cmsEntries.length === 0) {
    return state;
  }

  const cmsData = {};
  const smallBatches = [];
  let curBatch = [];
  let curBytes = 0;
  const largeKeys = [];

  for (const row of cmsEntries) {
    const k = String(row.key || '');
    if (!/^[a-zA-Z0-9_]+$/.test(k)) continue;
    const b = Number(row.bytes || 0);
    if (b > 30000 && (row.type === 'array' || row.type === 'object')) {
      largeKeys.push({ key: k, type: row.type });
    } else {
      if (curBatch.length >= 8 || (curBatch.length > 0 && curBytes + b > 30000)) {
        smallBatches.push(curBatch);
        curBatch = [];
        curBytes = 0;
      }
      curBatch.push(k);
      curBytes += b;
    }
  }
  if (curBatch.length > 0) smallBatches.push(curBatch);

  for (let i = 0; i < smallBatches.length; i += 2) {
    const wave = smallBatches.slice(i, i + 2);
    const waveResults = await Promise.all(
      wave.map((keys) => {
        const placeholders = keys.map(() => '?').join(', ');
        return tursoPipelineExecute(httpCfg, [
          {
            sql: `SELECT key, value, type FROM json_each((SELECT json_extract(payload_json, '$.cmsData') FROM site_state WHERE state_key = 'live' LIMIT 1)) WHERE key IN (${placeholders})`,
            args: keys
          }
        ]);
      })
    );
    for (const resArr of waveResults) {
      for (const r of resArr?.[0]?.rows || []) {
        cmsData[r.key] = decodeSqliteJsonEachValue(r.value, r.type);
      }
    }
  }

  if (largeKeys.length > 0) {
    await ensureSiteStatePartsTable(db);
    const [existingRes] = await tursoPipelineExecute(httpCfg, [
      {
        sql: `SELECT part_key FROM site_state_parts WHERE part_key LIKE 'vlegacy4:%' ORDER BY LENGTH(part_key), part_key`,
        args: []
      }
    ]);
    let allPartKeys = (existingRes?.rows || []).map((r) => String(r.part_key));

    let splitAny = false;
    for (const lk of largeKeys) {
      const partPrefix = `vlegacy4:${lk.key}#`;
      if (allPartKeys.some((k) => k.startsWith(partPrefix))) {
        continue;
      }
      splitAny = true;
      await tursoPipelineExecute(httpCfg, [
        {
          sql: `WITH RECURSIVE
                  src(txt, total) AS (
                    SELECT val, LENGTH(val)
                    FROM (SELECT json_extract(payload_json, '$.cmsData.${lk.key}') AS val FROM site_state WHERE state_key = 'live' LIMIT 1)
                    WHERE val IS NOT NULL
                  ),
                  chunks(idx, off) AS (
                    SELECT 0, 1 FROM src WHERE total > 0
                    UNION ALL
                    SELECT idx + 1, off + 32000 FROM chunks, src WHERE off + 32000 <= src.total
                  )
                INSERT OR REPLACE INTO site_state_parts (part_key, part_json, updated_at)
                SELECT ? || chunks.idx, SUBSTR(src.txt, chunks.off, 32000), datetime('now')
                FROM chunks, src`,
          args: [partPrefix]
        }
      ], `split:${lk.key}`, { timeoutMs: 20000, maxAttempts: 1 });
    }

    if (splitAny) {
      const [refreshedRes] = await tursoPipelineExecute(httpCfg, [
        {
          sql: `SELECT part_key FROM site_state_parts WHERE part_key LIKE 'vlegacy4:%' ORDER BY LENGTH(part_key), part_key`,
          args: []
        }
      ], 'refresh-part-keys');
      allPartKeys = (refreshedRes?.rows || []).map((r) => String(r.part_key));
    }

    const partValues = new Map();
    const pairs = [];
    for (let i = 0; i < allPartKeys.length; i += 2) {
      pairs.push(allPartKeys.slice(i, i + 2));
    }
    for (let i = 0; i < pairs.length; i += 3) {
      const wave = pairs.slice(i, i + 3);
      const waveRes = await Promise.all(
        wave.map((pair) => {
          const placeholders = pair.map(() => '?').join(', ');
          return tursoPipelineExecute(httpCfg, [
            {
              sql: `SELECT part_key, part_json FROM site_state_parts WHERE part_key IN (${placeholders})`,
              args: pair
            }
          ], `read-parts:${pair[0]}`);
        })
      );
      for (const resArr of waveRes) {
        for (const row of resArr?.[0]?.rows || []) {
          if (row?.part_key) {
            partValues.set(String(row.part_key), String(row.part_json ?? ''));
          }
        }
      }
    }

    for (const lk of largeKeys) {
      const prefix = `vlegacy4:${lk.key}#`;
      const matchingKeys = allPartKeys
        .filter((k) => k.startsWith(prefix))
        .sort((a, b) => Number(a.slice(prefix.length)) - Number(b.slice(prefix.length)));
      const joined = matchingKeys.map((k) => partValues.get(k) || '').join('');
      if (joined) {
        cmsData[lk.key] = JSON.parse(joined);
      }
    }
  }

  state.cmsData = cmsData;
  return state;
}

async function readChunkedColumnText(db, { table, column, whereSql, whereArgs = [], totalLength }) {
  if (db?._tursoHttp) {
    const sliceLen = 32000;
    const ranges = [];
    for (let offset = 1; offset <= totalLength; offset += sliceLen) {
      ranges.push({ offset, len: Math.min(sliceLen, totalLength - offset + 1) });
    }
    const slices = new Array(ranges.length);
    for (let i = 0; i < ranges.length; i += 4) {
      const wave = ranges.slice(i, i + 4);
      const results = await Promise.all(
        wave.map((r) =>
          tursoPipelineExecute(db._tursoHttp, [
            {
              sql: `SELECT SUBSTR(${column}, ?, ?) AS slice FROM ${table} WHERE ${whereSql} LIMIT 1`,
              args: [r.offset, r.len, ...whereArgs]
            }
          ])
        )
      );
      for (let j = 0; j < results.length; j++) {
        slices[i + j] = String(results[j]?.[0]?.rows?.[0]?.slice ?? '');
      }
    }
    const joined = slices.join('');
    if (!joined || joined.length < totalLength * 0.9) {
      throw new Error(`Incomplete pipeline chunked read from ${table}.${column} (got ${joined.length}/${totalLength} chars)`);
    }
    return joined;
  }

  if (typeof db.batch === 'function') {
    const lenRes = await db.execute({
      sql: `SELECT LENGTH(CAST(${column} AS BLOB)) AS byte_len FROM ${table} WHERE ${whereSql} LIMIT 1`,
      args: whereArgs
    });
    const totalBytes = Number(lenRes?.rows?.[0]?.byte_len || totalLength);
    const sliceBytes = 50000;
    const ranges = [];
    for (let offset = 1; offset <= totalBytes; offset += sliceBytes) {
      ranges.push({ offset, len: Math.min(sliceBytes, totalBytes - offset + 1) });
    }
    const byteChunks = new Array(ranges.length);
    let receivedBytes = 0;
    for (let i = 0; i < ranges.length; i += 3) {
      const batch = ranges.slice(i, i + 3);
      const results = await db.batch(
        batch.map((r) => ({
          sql: `SELECT SUBSTR(CAST(${column} AS BLOB), ?, ?) AS slice FROM ${table} WHERE ${whereSql} LIMIT 1`,
          args: [r.offset, r.len, ...whereArgs]
        })),
        'read'
      );
      for (let j = 0; j < results.length; j++) {
        const raw = results[j]?.rows?.[0]?.slice;
        const u8 =
          raw instanceof Uint8Array
            ? raw
            : raw instanceof ArrayBuffer
              ? new Uint8Array(raw)
              : typeof raw === 'string'
                ? new TextEncoder().encode(raw)
                : new Uint8Array(raw || 0);
        byteChunks[i + j] = u8;
        receivedBytes += u8.byteLength;
      }
    }
    if (receivedBytes < totalBytes * 0.9) {
      throw new Error(`Incomplete BLOB chunked read from ${table}.${column} (got ${receivedBytes}/${totalBytes} bytes)`);
    }
    const combined = new Uint8Array(receivedBytes);
    let pos = 0;
    for (const chunk of byteChunks) {
      combined.set(chunk, pos);
      pos += chunk.byteLength;
    }
    return new TextDecoder('utf-8').decode(combined);
  }

  const ranges = [];
  for (let offset = 1; offset <= totalLength; offset += LEGACY_SLICE_SIZE) {
    ranges.push({ offset, len: Math.min(LEGACY_SLICE_SIZE, totalLength - offset + 1) });
  }
  const slices = new Array(ranges.length);
  for (let i = 0; i < ranges.length; i++) {
    const r = ranges[i];
    const res = await db.execute({
      sql: `SELECT SUBSTR(${column}, ?, ?) AS slice FROM ${table} WHERE ${whereSql} LIMIT 1`,
      args: [r.offset, r.len, ...whereArgs]
    });
    slices[i] = String(res?.rows?.[0]?.slice ?? '');
  }
  const joined = slices.join('');
  if (!joined || joined.length < totalLength * 0.9) {
    throw new Error(`Incomplete chunked read from ${table}.${column} (got ${joined.length}/${totalLength} chars)`);
  }
  return joined;
}

async function readPartsFromManifest(db, manifest, onlyLogicalKeys = null) {
  await ensureSiteStatePartsTable(db);
  const partsSpec = manifest?.parts || {};
  const targetKeys = onlyLogicalKeys
    ? Array.from(onlyLogicalKeys).filter((k) => Boolean(partsSpec[k]))
    : Object.keys(partsSpec);

  if (targetKeys.length === 0) {
    return new Map();
  }

  const chunkMeta = [];
  for (const logicalKey of targetKeys) {
    const entry = partsSpec[logicalKey];
    const v = Number(entry?.v || 1);
    const chunks = Math.max(1, Number(entry?.chunks || 1));
    const approxPerChunk = Math.ceil(Number(entry?.bytes || PART_CHUNK_SIZE) / chunks);
    for (let idx = 0; idx < chunks; idx++) {
      chunkMeta.push({
        logicalKey,
        chunkIdx: idx,
        partKey: `v${v}:${logicalKey}#${idx}`,
        approxBytes: approxPerChunk
      });
    }
  }

  // Group chunk keys into <= 64 KB batches (4 waves for programs at 2x concurrency)
  const effectiveBatchBytes = 64000;
  const queryBatches = [];
  let currentBatch = [];
  let currentBytes = 0;
  for (const item of chunkMeta) {
    if (
      currentBatch.length >= 16 ||
      (currentBatch.length > 0 && currentBytes + item.approxBytes > effectiveBatchBytes)
    ) {
      queryBatches.push(currentBatch);
      currentBatch = [];
      currentBytes = 0;
    }
    currentBatch.push(item);
    currentBytes += item.approxBytes;
  }
  if (currentBatch.length > 0) {
    queryBatches.push(currentBatch);
  }

  const fetchedByPartKey = new Map();
  if (db?._tursoHttp) {
    // Bundle up to 2 query batches per Turso pipeline HTTP request (<= 128 KB response) to stay well under Worker subrequest limits
    for (let i = 0; i < queryBatches.length; i += 2) {
      const wave = queryBatches.slice(i, i + 2);
      const statements = wave.map((batch) => ({
        sql: `SELECT part_key, part_json FROM site_state_parts WHERE part_key IN (${batch.map(() => '?').join(', ')})`,
        args: batch.map((b) => b.partKey)
      }));
      const results = await tursoPipelineExecute(
        db._tursoHttp,
        statements,
        `manifest-parts-${i}`,
        { timeoutMs: 10000, maxAttempts: 3 }
      );
      for (const res of results) {
        for (const row of res?.rows || []) {
          fetchedByPartKey.set(row.part_key, String(row.part_json ?? ''));
        }
      }
    }
  } else {
    for (let i = 0; i < queryBatches.length; i += 2) {
      const wave = queryBatches.slice(i, i + 2);
      const results = await Promise.all(
        wave.map(async (batch) => {
          const placeholders = batch.map(() => '?').join(', ');
          const sql = `SELECT part_key, part_json FROM site_state_parts WHERE part_key IN (${placeholders})`;
          const args = batch.map((b) => b.partKey);
          return db.execute({ sql, args });
        })
      );
      for (const res of results) {
        for (const row of res?.rows || []) {
          fetchedByPartKey.set(row.part_key, String(row.part_json ?? ''));
        }
      }
    }
  }

  const parsedMap = new Map();
  for (const logicalKey of targetKeys) {
    const entry = partsSpec[logicalKey];
    const v = Number(entry?.v || 1);
    const chunks = Math.max(1, Number(entry?.chunks || 1));
    let combined = '';
    let missing = false;
    for (let idx = 0; idx < chunks; idx++) {
      const partKey = `v${v}:${logicalKey}#${idx}`;
      if (!fetchedByPartKey.has(partKey)) {
        // Fallback: recover the newest prior version of this chunk if a concurrent prune removed it
        let recovered = null;
        try {
          const fbRes = await db.execute({
            sql: `SELECT part_key, part_json FROM site_state_parts WHERE part_key LIKE ?`,
            args: [`%:${logicalKey}#${idx}`]
          });
          const rows = (fbRes?.rows || []).sort((a, b) => {
            const va = Number((/^v(\d+):/.exec(String(a.part_key)) || [])[1] || 0);
            const vb = Number((/^v(\d+):/.exec(String(b.part_key)) || [])[1] || 0);
            return vb - va;
          });
          if (rows[0]?.part_json !== undefined) {
            recovered = String(rows[0].part_json);
          }
        } catch {}
        if (recovered !== null) {
          combined += recovered;
        } else {
          missing = true;
          break;
        }
      } else {
        combined += fetchedByPartKey.get(partKey);
      }
    }
    if (!missing && combined) {
      try {
        parsedMap.set(logicalKey, JSON.parse(combined));
      } catch {}
    }
  }

  return parsedMap;
}

async function writePartsForVersion(db, version, logicalStringMap) {
  await ensureSiteStatePartsTable(db);
  const nowIso = new Date().toISOString();
  const rowsToWrite = [];
  const manifestEntries = {};

  for (const [logicalKey, serialized] of logicalStringMap.entries()) {
    const len = serialized.length;
    const chunks = Math.max(1, Math.ceil(len / PART_CHUNK_SIZE));
    manifestEntries[logicalKey] = { v: version, chunks, bytes: len };
    for (let idx = 0; idx < chunks; idx++) {
      rowsToWrite.push({
        partKey: `v${version}:${logicalKey}#${idx}`,
        partJson: serialized.slice(idx * PART_CHUNK_SIZE, (idx + 1) * PART_CHUNK_SIZE)
      });
    }
  }

  for (let i = 0; i < rowsToWrite.length; i += 6) {
    const batch = rowsToWrite.slice(i, i + 6);
    if (db?._tursoHttp) {
      await tursoPipelineExecute(
        db._tursoHttp,
        batch.map((r) => ({
          sql: `INSERT OR REPLACE INTO site_state_parts (part_key, part_json, updated_at) VALUES (?, ?, ?)`,
          args: [r.partKey, r.partJson, nowIso]
        })),
        `write-parts-${i}`,
        { timeoutMs: 12000, maxAttempts: 3 }
      );
    } else {
      await Promise.all(
        batch.map((r) =>
          db.execute({
            sql: `INSERT OR REPLACE INTO site_state_parts (part_key, part_json, updated_at) VALUES (?, ?, ?)`,
            args: [r.partKey, r.partJson, nowIso]
          })
        )
      );
    }
  }

  return manifestEntries;
}

async function pruneUnusedSiteStateParts(db) {
  if (!db) return;
  try {
    await ensureSiteStateTable(db);
    await ensureSiteStatePartsTable(db);
    await ensureSiteStateHistoryTable(db);

    const activePartKeys = new Set();
    const collectManifest = (obj) => {
      if (!isManifestPayload(obj)) return;
      for (const [logicalKey, entry] of Object.entries(obj.parts || {})) {
        const v = Number(entry?.v || 1);
        const chunks = Math.max(1, Number(entry?.chunks || 1));
        for (let idx = 0; idx < chunks; idx++) {
          activePartKeys.add(`v${v}:${logicalKey}#${idx}`);
        }
      }
    };

    const liveRes = await db.execute({
      sql: `SELECT payload_json FROM site_state WHERE state_key = 'live' AND LENGTH(payload_json) <= 8192 LIMIT 1`,
      args: []
    });
    if (liveRes.rows?.[0]?.payload_json) {
      try { collectManifest(JSON.parse(liveRes.rows[0].payload_json)); } catch {}
    }

    const histRes = await db.execute({
      sql: `SELECT prev_payload_json FROM site_state_history WHERE undone_at IS NULL AND LENGTH(prev_payload_json) <= 8192`,
      args: []
    });
    for (const row of histRes.rows || []) {
      try { collectManifest(JSON.parse(row.prev_payload_json || '{}')); } catch {}
    }

    // Never prune if no active manifest keys were resolved
    if (activePartKeys.size === 0) return;

    const allRes = await db.execute({
      sql: `SELECT part_key FROM site_state_parts`,
      args: []
    });
    // Never prune any recent version (within 10 versions of current highest active version) so concurrent writes can never race with pruning
    let maxActiveVersion = 0;
    for (const k of activePartKeys) {
      const m = /^v(\d+):/.exec(String(k));
      if (m) maxActiveVersion = Math.max(maxActiveVersion, Number(m[1]));
    }
    const staleKeys = (allRes.rows || [])
      .map((r) => r.part_key)
      .filter((k) => {
        if (!k || activePartKeys.has(k)) return false;
        const m = /^v(\d+):/.exec(String(k));
        if (m && maxActiveVersion > 0 && Number(m[1]) >= maxActiveVersion - 10) {
          return false;
        }
        return true;
      });

    for (let i = 0; i < staleKeys.length; i += 40) {
      const batch = staleKeys.slice(i, i + 40);
      const placeholders = batch.map(() => '?').join(', ');
      await db.execute({
        sql: `DELETE FROM site_state_parts WHERE part_key IN (${placeholders})`,
        args: batch
      });
    }
  } catch (err) {
    console.warn('[SiteState] Failed pruning stale parts:', err.message);
  }
}

async function recordSiteStateSnapshot(db, { prevState, prevVersion, newVersion, actionLabel, changedKeys, actorEmail }) {
  if (!db || !prevState || typeof prevState !== 'object') return;
  try {
    await ensureSiteStateHistoryTable(db);
    let storedPayload = prevState;
    if (!isManifestPayload(prevState)) {
      const serialized = JSON.stringify(prevState);
      if (serialized.length > INLINE_THRESHOLD_BYTES) {
        const prevVerNum = Number(prevVersion || 1);
        const partsMap = splitStateIntoLogicalParts(prevState);
        const manifestEntries = await writePartsForVersion(db, prevVerNum, partsMap);
        storedPayload = { __manifest: 1, totalBytes: serialized.length, parts: manifestEntries };
      }
    }

    await db.execute({
      sql: `INSERT INTO site_state_history (id, prev_payload_json, prev_version, new_version, action_label, changed_keys, actor_email, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        crypto.randomUUID(),
        JSON.stringify(storedPayload),
        Number(prevVersion || 0),
        Number(newVersion || 1),
        actionLabel || 'Updated site state',
        JSON.stringify(Array.isArray(changedKeys) ? changedKeys : []),
        actorEmail || 'admin@diversitycollective.org',
        new Date().toISOString()
      ]
    });
    // Keep up to 5 snapshots
    await db.execute({
      sql: `DELETE FROM site_state_history
            WHERE undone_at IS NULL
              AND id NOT IN (
                SELECT id FROM site_state_history
                WHERE undone_at IS NULL
                ORDER BY created_at DESC, new_version DESC
                LIMIT 5
              )`,
      args: []
    });
  } catch (err) {
    console.warn('[SiteState] Failed to record snapshot:', err.message);
  }
}

export async function migrateLegacySiteStateStep(db, step = 'status') {
  if (!db) throw new Error('Database not available');
  await ensureSiteStateTable(db);
  await ensureSiteStatePartsTable(db);

  if (step === 'migrate-voicemails') {
    await db.execute({
      sql: `CREATE TABLE IF NOT EXISTS voicemail_parts (
        part_key TEXT PRIMARY KEY,
        voicemail_id TEXT NOT NULL,
        part_idx INTEGER NOT NULL,
        part_data TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now'))
      )`,
      args: []
    });
    await db.execute({
      sql: `CREATE INDEX IF NOT EXISTS idx_voicemail_parts_vm ON voicemail_parts(voicemail_id, part_idx)`,
      args: []
    });
    const pendingRes = await db.execute({
      sql: `SELECT v.id, LENGTH(v.audio_data) AS audio_len
            FROM voicemails v
            WHERE v.audio_data IS NOT NULL
              AND LENGTH(v.audio_data) > 65536
              AND NOT EXISTS (SELECT 1 FROM voicemail_parts vp WHERE vp.voicemail_id = v.id)
            ORDER BY v.created_at DESC
            LIMIT 20`,
      args: []
    });
    const migrated = [];
    for (const row of pendingRes?.rows || []) {
      const vmId = String(row.id || '');
      if (!vmId) continue;
      await db.execute({
        sql: `WITH RECURSIVE
                src(txt, total) AS (
                  SELECT audio_data, LENGTH(audio_data) FROM voicemails WHERE id = ? LIMIT 1
                ),
                chunks(idx, off) AS (
                  SELECT 0, 1 FROM src WHERE total > 0
                  UNION ALL
                  SELECT idx + 1, off + 65536 FROM chunks, src WHERE off + 65536 <= src.total
                )
              INSERT OR REPLACE INTO voicemail_parts (part_key, voicemail_id, part_idx, part_data, created_at)
              SELECT ? || '#' || chunks.idx, ?, chunks.idx, SUBSTR(src.txt, chunks.off, 65536), datetime('now')
              FROM chunks, src`,
        args: [vmId, vmId, vmId]
      });
      const statRes = await db.execute({
        sql: `SELECT COUNT(*) AS parts FROM voicemail_parts WHERE voicemail_id = ?`,
        args: [vmId]
      });
      migrated.push({ id: vmId, audioLen: Number(row.audio_len || 0), parts: Number(statRes?.rows?.[0]?.parts || 0) });
    }
    return { step, migratedCount: migrated.length, migrated };
  }

  if (step === 'inspect-hero' || step === 'restore-hero') {
    const FAKE_SANITY_HERO_RE = /cdn\.sanity\.io\/images\/6abul0sq\/production\/ed0c2b37e815c37ac76709667f68329a0ffbe600/i;
    const DEFAULT_STOCK_HERO_RE = /^\/images\/(volunteers\.jpg|community-gathering\.jpg)$/i;
    const FALLBACK_AUTHENTIC_HERO_URL =
      'https://cdn.jsdelivr.net/gh/ritesh2445/diversity-collectives-v1@main/public/images/hero/elp-diversitycollective-main-copy-mwwj7zuw.webp';

    const coreRes = await readSiteStateStaged(db, { part: 'core' });
    const coreState = coreRes?.state || {};
    const blocks = Array.isArray(coreState.layoutBlocks) ? coreState.layoutBlocks : [];
    const heroIdx = blocks.findIndex((b) => b && (b.id === 'block-hero' || b.type === 'hero_banner'));
    const heroBlock = heroIdx >= 0 ? blocks[heroIdx] : null;
    const currentPhotoUrl = String(heroBlock?.props?.photoUrl || '');
    const currentSpotlight = String(heroBlock?.props?.spotlightImage || '');

    const metaRes = await db.execute({
      sql: `SELECT id, filename, folder, cdn_url, created_at
            FROM media_metadata
            WHERE folder = 'hero'
            ORDER BY created_at DESC
            LIMIT 5`,
      args: []
    }).catch(() => ({ rows: [] }));

    const assetsRes = await db.execute({
      sql: `SELECT id, filename, folder, created_at
            FROM media_assets
            WHERE folder = 'hero'
            ORDER BY created_at DESC
            LIMIT 5`,
      args: []
    }).catch(() => ({ rows: [] }));

    const isFakeOrStock = (u) => !u || FAKE_SANITY_HERO_RE.test(u) || DEFAULT_STOCK_HERO_RE.test(u);
    let candidateUrl = null;
    for (const r of metaRes?.rows || []) {
      const u = String(r.cdn_url || '').trim();
      if (u && !isFakeOrStock(u)) {
        candidateUrl = u;
        break;
      }
    }
    if (!candidateUrl && (assetsRes?.rows?.length || 0) > 0) {
      const latestAsset = assetsRes.rows[0];
      if (latestAsset?.id) {
        candidateUrl = `https://dcvc-api.diversity-collective-vc.workers.dev/api/media/${encodeURIComponent(String(latestAsset.id))}`;
      }
    }
    const resolvedHeroUrl = candidateUrl || FALLBACK_AUTHENTIC_HERO_URL;

    if (step === 'inspect-hero') {
      return {
        step,
        version: coreRes?.version || 0,
        heroTheme: coreState.heroTheme || null,
        currentPhotoUrl,
        currentSpotlight,
        resolvedHeroUrl,
        mediaMetadataHero: metaRes?.rows || [],
        mediaAssetsHero: assetsRes?.rows || []
      };
    }

    if (heroIdx < 0) {
      return { step, restored: false, reason: 'hero_banner block not found', version: coreRes?.version || 0 };
    }
    if (!isFakeOrStock(currentPhotoUrl) && !isFakeOrStock(currentSpotlight)) {
      return {
        step,
        restored: false,
        reason: 'Hero banner already points to a non-placeholder image',
        version: coreRes?.version || 0,
        currentPhotoUrl,
        currentSpotlight
      };
    }

    const updatedBlocks = blocks.map((b, idx) =>
      idx === heroIdx
        ? {
            ...b,
            props: {
              ...(b.props || {}),
              photoUrl: resolvedHeroUrl,
              spotlightImage: resolvedHeroUrl
            }
          }
        : b
    );
    const writeOut = await writeSiteStatePatch(
      db,
      { layoutBlocks: updatedBlocks },
      'system-hero-restore@diversitycollective.org'
    );
    return {
      step,
      restored: true,
      prevVersion: coreRes?.version || 0,
      newVersion: writeOut?.version || null,
      resolvedHeroUrl,
      prevPhotoUrl: currentPhotoUrl
    };
  }

  const headRes = await db.execute({
    sql: `SELECT version, LENGTH(payload_json) AS payload_bytes,
                 CASE WHEN LENGTH(payload_json) <= 8192 THEN payload_json ELSE NULL END AS small_payload_json
          FROM site_state WHERE state_key = 'live' LIMIT 1`,
    args: []
  });
  const row = headRes?.rows?.[0];
  if (!row) return { alreadyMigrated: true, version: 0 };
  const currentVersion = Number(row.version || 0);
  if (row.small_payload_json) {
    try {
      const parsed = JSON.parse(row.small_payload_json);
      if (isManifestPayload(parsed)) {
        return { alreadyMigrated: true, version: currentVersion };
      }
    } catch {}
  }
  if (Number(row.payload_bytes || 0) <= INLINE_THRESHOLD_BYTES) {
    return { alreadyMigrated: true, version: currentVersion };
  }

  const nextVersion = currentVersion + 1;
  const splitKey = async (cmsKey) => {
    const partPrefix = `v${nextVersion}:cms:${cmsKey}#`;
    await db.execute({
      sql: `DELETE FROM site_state_parts WHERE part_key LIKE ?`,
      args: [`${partPrefix}%`]
    });
    await db.execute({
      sql: `WITH RECURSIVE
              src(txt, total) AS (
                SELECT val, LENGTH(val)
                FROM (SELECT json_extract(payload_json, '$.cmsData.${cmsKey}') AS val FROM site_state WHERE state_key = 'live' LIMIT 1)
                WHERE val IS NOT NULL
              ),
              chunks(idx, off) AS (
                SELECT 0, 1 FROM src WHERE total > 0
                UNION ALL
                SELECT idx + 1, off + ${PART_CHUNK_SIZE} FROM chunks, src WHERE off + ${PART_CHUNK_SIZE} <= src.total
              )
            INSERT OR REPLACE INTO site_state_parts (part_key, part_json, updated_at)
            SELECT ? || chunks.idx, SUBSTR(src.txt, chunks.off, ${PART_CHUNK_SIZE}), datetime('now')
            FROM chunks, src`,
      args: [partPrefix]
    });
    const statRes = await db.execute({
      sql: `SELECT COUNT(*) AS chunks, COALESCE(SUM(LENGTH(part_json)), 0) AS bytes
            FROM site_state_parts WHERE part_key LIKE ?`,
      args: [`${partPrefix}%`]
    });
    return {
      cmsKey,
      chunks: Number(statRes?.rows?.[0]?.chunks || 0),
      bytes: Number(statRes?.rows?.[0]?.bytes || 0)
    };
  };

  if (step === 'split_programs') return { step, ...(await splitKey('programs')) };
  if (step === 'split_overrides') return { step, ...(await splitKey('staffImageOverrides')) };
  if (step === 'split_staff') return { step, ...(await splitKey('staff')) };

  if (step === 'finalize') {
    const httpCfg = db._tursoHttp;
    const [topRes, cmsMetaRes] = await tursoPipelineExecute(httpCfg, [
      {
        sql: `SELECT json_remove(payload_json, '$.cmsData') AS top_json FROM site_state WHERE state_key = 'live' LIMIT 1`,
        args: []
      },
      {
        sql: `SELECT key, type, LENGTH(value) AS bytes FROM json_each((SELECT json_extract(payload_json, '$.cmsData') FROM site_state WHERE state_key = 'live' LIMIT 1))`,
        args: []
      }
    ], 'finalize-meta', { timeoutMs: 15000, maxAttempts: 1 });

    const state = topRes?.rows?.[0]?.top_json ? JSON.parse(String(topRes.rows[0].top_json)) : {};
    const cmsData = {};
    const smallKeys = [];
    for (const r of cmsMetaRes?.rows || []) {
      const k = String(r.key || '');
      if (!/^[a-zA-Z0-9_]+$/.test(k)) continue;
      if (['programs', 'staffImageOverrides', 'staff'].includes(k)) continue;
      smallKeys.push(k);
    }

    for (let i = 0; i < smallKeys.length; i += 8) {
      const batch = smallKeys.slice(i, i + 8);
      const placeholders = batch.map(() => '?').join(', ');
      const [res] = await tursoPipelineExecute(httpCfg, [
        {
          sql: `SELECT key, value, type FROM json_each((SELECT json_extract(payload_json, '$.cmsData') FROM site_state WHERE state_key = 'live' LIMIT 1)) WHERE key IN (${placeholders})`,
          args: batch
        }
      ], `finalize-small-${i}`, { timeoutMs: 15000, maxAttempts: 1 });
      for (const r of res?.rows || []) {
        cmsData[r.key] = decodeSqliteJsonEachValue(r.value, r.type);
      }
    }
    state.cmsData = cmsData;

    const smallLogicalMap = splitStateIntoLogicalParts(state);
    const manifestEntries = await writePartsForVersion(db, nextVersion, smallLogicalMap);

    let totalBytes = 0;
    for (const e of Object.values(manifestEntries)) totalBytes += Number(e.bytes || 0);

    for (const bigKey of ['programs', 'staffImageOverrides', 'staff']) {
      const prefix = `v${nextVersion}:cms:${bigKey}#`;
      const statRes = await db.execute({
        sql: `SELECT COUNT(*) AS chunks, COALESCE(SUM(LENGTH(part_json)), 0) AS bytes
              FROM site_state_parts WHERE part_key LIKE ?`,
        args: [`${prefix}%`]
      });
      const chunks = Number(statRes?.rows?.[0]?.chunks || 0);
      const bytes = Number(statRes?.rows?.[0]?.bytes || 0);
      if (chunks > 0) {
        manifestEntries[`cms:${bigKey}`] = { v: nextVersion, chunks, bytes };
        totalBytes += bytes;
      }
    }

    const manifest = { __manifest: 1, totalBytes, parts: manifestEntries };
    const nowIso = new Date().toISOString();
    await persistLiveStateRow(db, {
      currentVersion,
      payloadObj: manifest,
      nextVersion,
      actorEmail: 'system-migration@diversitycollective.org',
      nowIso
    });
    invalidateSiteStateCache(null);
    return { step, migrated: true, prevVersion: currentVersion, newVersion: nextVersion, totalBytes, partsCount: Object.keys(manifestEntries).length };
  }

  return { step, currentVersion, payloadBytes: Number(row.payload_bytes || 0) };
}

export async function readSiteStateMeta(db, { includeBreakdown = false, throwOnError = false, bypassCache = false } = {}) {
  if (!db) {
    return { version: 0, updatedAt: null, updatedBy: null, payloadBytes: 0 };
  }
  if (!includeBreakdown && !throwOnError && !bypassCache && cachedSiteStateMeta && Date.now() - cachedSiteStateMetaAt < SITE_STATE_META_TTL_MS) {
    return cachedSiteStateMeta;
  }
  try {
    await ensureSiteStateTable(db);
    const res = await db.execute({
      sql: `SELECT version, updated_by, updated_at, LENGTH(payload_json) AS payload_bytes,
                   CASE WHEN LENGTH(payload_json) <= 8192 THEN payload_json ELSE NULL END AS small_payload_json
            FROM site_state WHERE state_key = 'live' LIMIT 1`,
      args: []
    });
    if (!res.rows || res.rows.length === 0) {
      return { version: 0, updatedAt: null, updatedBy: null, payloadBytes: 0 };
    }
    const row = res.rows[0];
    let manifest = null;
    if (row.small_payload_json) {
      try {
        const parsed = JSON.parse(row.small_payload_json);
        if (isManifestPayload(parsed)) manifest = parsed;
      } catch {}
    }

    if (manifest) {
      const bd = computeManifestBreakdown(manifest);
      const meta = {
        version: Number(row.version || 1),
        updatedAt: row.updated_at || null,
        updatedBy: row.updated_by || null,
        payloadBytes: bd.payloadBytes
      };
      if (!includeBreakdown) {
        cachedSiteStateMeta = meta;
        cachedSiteStateMetaAt = Date.now();
      } else {
        meta.topBreakdown = bd.topBreakdown;
        meta.cmsBreakdown = bd.cmsBreakdown;
      }
      if (!includeBreakdown) {
      cachedSiteStateMeta = meta;
      cachedSiteStateMetaAt = Date.now();
    }
    return meta;
    }

    const meta = {
      version: Number(row.version || 1),
      updatedAt: row.updated_at || null,
      updatedBy: row.updated_by || null,
      payloadBytes: Number(row.payload_bytes || 0)
    };
    if (includeBreakdown) {
      try {
        const topRes = await db.execute({
          sql: `SELECT key, LENGTH(value) AS bytes FROM json_each((SELECT payload_json FROM site_state WHERE state_key = 'live' LIMIT 1))`,
          args: []
        });
        const cmsRes = await db.execute({
          sql: `SELECT key, LENGTH(value) AS bytes FROM json_each((SELECT json_extract(payload_json, '$.cmsData') FROM site_state WHERE state_key = 'live' LIMIT 1))`,
          args: []
        });
        meta.topBreakdown = (topRes.rows || []).map((r) => ({ key: r.key, bytes: Number(r.bytes || 0) }));
        meta.cmsBreakdown = (cmsRes.rows || []).map((r) => ({ key: r.key, bytes: Number(r.bytes || 0) }));
      } catch (bdErr) {
        meta.breakdownError = bdErr.message;
      }
    }
    if (!includeBreakdown) {
      cachedSiteStateMeta = meta;
      cachedSiteStateMetaAt = Date.now();
    }
    return meta;
  } catch (err) {
    if (/no such table/i.test(String(err?.message || ''))) {
      siteStateTableEnsured = false;
    }
    console.warn('[SiteState] Meta read failed:', err.message);
    if (throwOnError) throw err;
    return null;
  }
}

export async function readSiteStateStaged(db, { part = 'core' } = {}) {
  if (!db) {
    return { version: 0, updatedAt: null, updatedBy: null, state: {}, pendingParts: [] };
  }
  try {
    await ensureSiteStateTable(db);
    const headRes = await db.execute({
      sql: `SELECT version, updated_by, updated_at, LENGTH(payload_json) AS payload_bytes,
                   CASE WHEN LENGTH(payload_json) <= 8192 THEN payload_json ELSE NULL END AS small_payload_json
            FROM site_state WHERE state_key = 'live' LIMIT 1`,
      args: []
    });
    const row = headRes?.rows?.[0];
    if (!row) {
      return { version: 0, updatedAt: null, updatedBy: null, state: {}, pendingParts: [] };
    }
    const version = Number(row.version || 1);
    let manifest = null;
    if (row.small_payload_json) {
      try {
        const parsedHead = JSON.parse(row.small_payload_json);
        if (isManifestPayload(parsedHead)) manifest = parsedHead;
      } catch {}
    }

    if (!manifest) {
      const full = await readSiteState(db);
      return { ...full, pendingParts: [] };
    }

    const partsSpec = manifest.parts || {};
    const allKeys = Object.keys(partsSpec);
    const largeKeys = allKeys.filter((k) => Number(partsSpec[k]?.bytes || 0) > 150000);
    const coreKeys = allKeys.filter((k) => Number(partsSpec[k]?.bytes || 0) <= 150000);

    if (part === 'core') {
      const parsedParts = await readPartsFromManifest(db, manifest, new Set(coreKeys));
      const state = assembleStateFromLogicalParts(parsedParts);
      purgeFakePodcasts(state);
      purgeFakeSponsorshipDocs(state);
      purgeFakeNews(state);
      fixStaleCtaText(state);
      return {
        version,
        updatedAt: row.updated_at || null,
        updatedBy: row.updated_by || null,
        state,
        pendingParts: largeKeys
      };
    }

    if (!partsSpec[part]) {
      return {
        version,
        updatedAt: row.updated_at || null,
        updatedBy: row.updated_by || null,
        state: {},
        part
      };
    }

    const parsedParts = await readPartsFromManifest(db, manifest, new Set([part]));
    const state = assembleStateFromLogicalParts(parsedParts);
    purgeFakePodcasts(state);
    purgeFakeSponsorshipDocs(state);
    purgeFakeNews(state);
    fixStaleCtaText(state);
    return {
      version,
      updatedAt: row.updated_at || null,
      updatedBy: row.updated_by || null,
      state,
      part
    };
  } catch (err) {
    console.warn('[SiteState] Staged read failed:', err?.message);
    return {
      version: 0,
      updatedAt: null,
      updatedBy: null,
      state: {},
      pendingParts: [],
      _readError: err?.message || 'Staged read error'
    };
  }
}

export async function readSiteState(db, { bypassCache = false, throwOnError = false } = {}) {
  if (!db) {
    return { version: 0, updatedAt: null, updatedBy: null, state: {} };
  }
  if (!bypassCache && cachedLiveSiteState && Date.now() - cachedLiveSiteStateAt < SITE_STATE_CACHE_TTL_MS) {
    return cachedLiveSiteState;
  }
  if (!bypassCache && inFlightReadSiteState) {
    return inFlightReadSiteState;
  }

  const runRead = async () => {
    let lastErr = null;
    const maxAttempts = throwOnError ? 2 : 1;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        await ensureSiteStateTable(db);
        const headRes = await db.execute({
          sql: `SELECT version, updated_by, updated_at, LENGTH(payload_json) AS payload_bytes,
                       CASE WHEN LENGTH(payload_json) <= 8192 THEN payload_json ELSE NULL END AS small_payload_json
                FROM site_state WHERE state_key = 'live' LIMIT 1`,
          args: []
        });

        let row = headRes?.rows?.[0] || null;
        let rawPayloadStr = null;

        let parsed = {};
        if (row && row.small_payload_json) {
          rawPayloadStr = row.small_payload_json;
        } else if (row && Number(row.payload_bytes || 0) > LEGACY_SLICE_SIZE && db?._tursoHttp) {
          parsed = await readLegacySiteStateByKeys(db);
        } else if (row && Number(row.payload_bytes || 0) > LEGACY_SLICE_SIZE) {
          // Legacy monolithic (> 60 KB) row in unit tests / non-http DB: read in SUBSTR slices
          rawPayloadStr = await readChunkedColumnText(db, {
            table: 'site_state',
            column: 'payload_json',
            whereSql: "state_key = 'live'",
            totalLength: Number(row.payload_bytes)
          });
        } else {
          // Small inline row (8 KB..60 KB) or mock DB that handles full SELECT payload_json directly
          const res = await db.execute({
            sql: `SELECT payload_json, version, updated_by, updated_at FROM site_state WHERE state_key = 'live' LIMIT 1`,
            args: []
          });
          if (!res.rows || res.rows.length === 0) {
            const emptyResult = { version: 0, updatedAt: null, updatedBy: null, state: {} };
            invalidateSiteStateCache(emptyResult);
            return emptyResult;
          }
          row = res.rows[0];
          rawPayloadStr = row.payload_json || '{}';
        }

        if (rawPayloadStr !== null) {
          try {
            parsed = JSON.parse(rawPayloadStr || '{}');
          } catch (parseErr) {
            if (throwOnError) {
              throw new Error(`Corrupt site_state JSON payload: ${parseErr.message}`);
            }
            parsed = {};
          }
        }

        if (isManifestPayload(parsed)) {
          const parsedParts = await readPartsFromManifest(db, parsed, null);
          parsed = assembleStateFromLogicalParts(parsedParts);
        }

        // Clean legacy fake seed items in-memory on read (persisted naturally on next write)
        purgeFakePodcasts(parsed);
        purgeFakeSponsorshipDocs(parsed);
        purgeFakeNews(parsed);
        fixStaleCtaText(parsed);
        const result = {
          version: Number(row.version || 1),
          updatedAt: row.updated_at || null,
          updatedBy: row.updated_by || null,
          state: parsed
        };
        invalidateSiteStateCache(result);
        return result;
      } catch (err) {
        lastErr = err;
        if (/no such table/i.test(String(err?.message || ''))) {
          siteStateTableEnsured = false;
          siteStatePartsTableEnsured = false;
        }
        if (attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 200));
        }
      } finally {
        if (!bypassCache) {
          inFlightReadSiteState = null;
        }
      }
    }
    console.warn('[SiteState] Read failed:', lastErr?.message);
    if (throwOnError) {
      throw new Error(`Failed to read current live site state: ${lastErr?.message || 'Database error'}`);
    }
    return { version: 0, updatedAt: null, updatedBy: null, state: {}, _readError: lastErr?.message || 'Unknown error' };
  };

  if (bypassCache) {
    return runRead();
  }
  inFlightReadSiteState = runRead();
  return inFlightReadSiteState;
}

async function persistLiveStateRow(db, { currentVersion, payloadObj, nextVersion, actorEmail, nowIso }) {
  const payloadStr = JSON.stringify(payloadObj);
  if (Number(currentVersion || 0) === 0) {
    // Double-check that no existing 'live' row exists before inserting version 1
    const meta = await readSiteStateMeta(db, { throwOnError: true });
    if (meta && Number(meta.version || 0) > 0) {
      throw new Error(`Refusing to overwrite existing live site state (v${meta.version}) from empty read.`);
    }
    await db.execute({
      sql: `INSERT INTO site_state (state_key, payload_json, version, updated_by, updated_at)
            VALUES ('live', ?, ?, ?, ?)`,
      args: [payloadStr, nextVersion, actorEmail, nowIso]
    });
    return;
  }

  const updateRes = await db.execute({
    sql: `UPDATE site_state
          SET payload_json = ?, version = ?, updated_by = ?, updated_at = ?
          WHERE state_key = 'live' AND version = ?`,
    args: [payloadStr, nextVersion, actorEmail, nowIso, Number(currentVersion)]
  });
  if (Number(updateRes?.rowsAffected || 0) === 0) {
    throw new Error('Site state was updated concurrently by another request. Please retry.');
  }
}

async function persistLogicalStateObject(db, { currentVersion, stateObj, nextVersion, actorEmail, nowIso }) {
  const cleanState = stateObj && typeof stateObj === 'object' ? stateObj : {};
  const serialized = JSON.stringify(cleanState);

  if (serialized.length <= INLINE_THRESHOLD_BYTES) {
    await persistLiveStateRow(db, {
      currentVersion,
      payloadObj: cleanState,
      nextVersion,
      actorEmail,
      nowIso
    });
    return { storedPayload: cleanState, usedManifest: false };
  }

  const logicalMap = splitStateIntoLogicalParts(cleanState);
  const manifestEntries = await writePartsForVersion(db, nextVersion, logicalMap);
  const manifest = {
    __manifest: 1,
    totalBytes: serialized.length,
    parts: manifestEntries
  };
  await persistLiveStateRow(db, {
    currentVersion,
    payloadObj: manifest,
    nextVersion,
    actorEmail,
    nowIso
  });
  return { storedPayload: manifest, usedManifest: true };
}

export async function writeSiteStatePatch(db, patch, actorEmail = 'admin@diversitycollective.org', { waitUntil = null } = {}) {
  if (!db) {
    throw new Error('Database connection not available');
  }
  await ensureSiteStateTable(db);

  for (let attempt = 1; attempt <= 3; attempt++) {
    let manifestRow = null;
    try {
      const headRes = await db.execute({
        sql: `SELECT version, updated_by, updated_at, LENGTH(payload_json) AS payload_bytes,
                     CASE WHEN LENGTH(payload_json) <= 8192 THEN payload_json ELSE NULL END AS small_payload_json
              FROM site_state WHERE state_key = 'live' LIMIT 1`,
        args: []
      });
      const r = headRes?.rows?.[0];
      if (r && r.small_payload_json) {
        const parsedHead = JSON.parse(r.small_payload_json);
        if (isManifestPayload(parsedHead)) {
          manifestRow = { version: Number(r.version || 1), manifest: parsedHead };
        }
      }
    } catch (err) {
      throw new Error(`Failed to read current live site state: ${err?.message || 'Database error'}`);
    }

    const changedKeys = Object.keys(patch || {}).filter((k) =>
      ['heroTheme', 'layoutBlocks', 'siteTheme', 'cmsData', 'cardThemes', 'siteStatus', 'siteFeatures'].includes(k)
    );
    const nowIso = new Date().toISOString();

    if (manifestRow) {
      // Fast partial update path: read & write ONLY the logical sections modified by this patch
      const currentVersion = manifestRow.version;
      const currentManifest = manifestRow.manifest;
      const touchedKeys = getTouchedLogicalKeys(patch);
      const currentPartialMap = await readPartsFromManifest(db, currentManifest, touchedKeys);
      const currentPartialState = assembleStateFromLogicalParts(currentPartialMap);

      const nextPartialState = sanitizeSiteStatePatch(patch, currentPartialState);
      purgeFakePodcasts(nextPartialState);
      purgeFakeSponsorshipDocs(nextPartialState);
      purgeFakeNews(nextPartialState);
      fixStaleCtaText(nextPartialState);

      const nextVersion = currentVersion + 1;
      const updatedLogicalMap = splitStateIntoLogicalParts(nextPartialState);
      const updatedEntries = await writePartsForVersion(db, nextVersion, updatedLogicalMap);

      const mergedParts = { ...(currentManifest.parts || {}), ...updatedEntries };
      let totalBytes = 0;
      for (const entry of Object.values(mergedParts)) {
        totalBytes += Number(entry?.bytes || 0);
      }
      const nextManifest = { __manifest: 1, totalBytes, parts: mergedParts };

      try {
        await persistLiveStateRow(db, {
          currentVersion,
          payloadObj: nextManifest,
          nextVersion,
          actorEmail,
          nowIso
        });
      } catch (err) {
        if (attempt < 3 && /concurrently/i.test(String(err?.message || ''))) {
          await new Promise((r) => setTimeout(r, 80 * attempt));
          continue;
        }
        throw err;
      }

      if (cachedLiveSiteState && Number(cachedLiveSiteState.version) === currentVersion && cachedLiveSiteState.state) {
        const nextCachedFull = { ...cachedLiveSiteState.state };
        for (const topKey of TOP_PART_KEYS) {
          if (Object.prototype.hasOwnProperty.call(nextPartialState, topKey)) {
            nextCachedFull[topKey] = nextPartialState[topKey];
          }
        }
        if (nextPartialState.cmsData) {
          nextCachedFull.cmsData = { ...(nextCachedFull.cmsData || {}), ...nextPartialState.cmsData };
        }
        invalidateSiteStateCache({
          version: nextVersion,
          updatedAt: nowIso,
          updatedBy: actorEmail,
          state: nextCachedFull
        });
      } else {
        invalidateSiteStateCache(null);
      }

      await recordSiteStateSnapshot(db, {
        prevState: currentManifest,
        prevVersion: currentVersion,
        newVersion: nextVersion,
        actionLabel: `Updated ${changedKeys.join(', ') || 'site state'}`,
        changedKeys,
        actorEmail
      });

      const bgTask = pruneUnusedSiteStateParts(db);
      if (typeof waitUntil === 'function') waitUntil(bgTask);
      else await bgTask;

      return {
        version: nextVersion,
        updatedAt: nowIso,
        updatedBy: actorEmail,
        state: nextPartialState,
        partialState: true
      };
    }

    // Legacy / inline / fresh DB path
    let current = null;
    if (cachedLiveSiteState && Number(cachedLiveSiteState.version || 0) > 0 && cachedLiveSiteState.state && Object.keys(cachedLiveSiteState.state).length > 0) {
      const meta = await readSiteStateMeta(db, { throwOnError: true });
      if (meta && Number(meta.version || 0) === Number(cachedLiveSiteState.version)) {
        current = cachedLiveSiteState;
      }
    }
    if (!current) {
      current = await readSiteState(db, { bypassCache: true, throwOnError: true });
    }
    const nextState = sanitizeSiteStatePatch(patch, current.state);
    purgeFakePodcasts(nextState);
    purgeFakeSponsorshipDocs(nextState);
    purgeFakeNews(nextState);
    fixStaleCtaText(nextState);
    const nextVersion = Number(current.version || 0) + 1;

    try {
      const persisted = await persistLogicalStateObject(db, {
        currentVersion: current.version,
        stateObj: nextState,
        nextVersion,
        actorEmail,
        nowIso
      });

      const updatedResult = {
        version: nextVersion,
        updatedAt: nowIso,
        updatedBy: actorEmail,
        state: nextState
      };
      invalidateSiteStateCache(updatedResult);

      if (Number(current.version || 0) > 0) {
        await recordSiteStateSnapshot(db, {
          prevState: current.state,
          prevVersion: current.version,
          newVersion: nextVersion,
          actionLabel: `Updated ${changedKeys.join(', ') || 'site state'}`,
          changedKeys,
          actorEmail
        });
        if (persisted.usedManifest) {
          const bgTask = pruneUnusedSiteStateParts(db);
          if (typeof waitUntil === 'function') waitUntil(bgTask);
          else await bgTask;
        }
      }

      return updatedResult;
    } catch (err) {
      if (attempt === 1 && /concurrently/i.test(String(err?.message || ''))) {
        continue;
      }
      throw err;
    }
  }
}

export async function resetSiteState(db, scope = 'all', actorEmail = 'admin@diversitycollective.org', { waitUntil = null } = {}) {
  if (!db) {
    throw new Error('Database connection not available');
  }
  await ensureSiteStateTable(db);
  const current = await readSiteState(db, { bypassCache: true, throwOnError: true });
  let nextState = {};

  if (scope !== 'all' && current.state && typeof current.state === 'object') {
    nextState = { ...current.state };
    if (scope === 'layout') delete nextState.layoutBlocks;
    else if (scope === 'hero') delete nextState.heroTheme;
    else if (scope === 'theme') delete nextState.siteTheme;
    else if (scope === 'cms') delete nextState.cmsData;
  }

  const nextVersion = Number(current.version || 0) + 1;
  const nowIso = new Date().toISOString();

  await persistLogicalStateObject(db, {
    currentVersion: current.version,
    stateObj: nextState,
    nextVersion,
    actorEmail,
    nowIso
  });

  const updatedResult = {
    version: nextVersion,
    updatedAt: nowIso,
    updatedBy: actorEmail,
    state: nextState
  };
  invalidateSiteStateCache(updatedResult);

  if (Number(current.version || 0) > 0) {
    await recordSiteStateSnapshot(db, {
      prevState: current.state,
      prevVersion: current.version,
      newVersion: nextVersion,
      actionLabel: `Reset ${scope} state`,
      changedKeys: [scope],
      actorEmail
    });
    const bgTask = pruneUnusedSiteStateParts(db);
    if (typeof waitUntil === 'function') {
      waitUntil(bgTask);
    } else {
      await bgTask;
    }
  }

  return updatedResult;
}

export async function getUndoHistory(db, limit = 5) {
  if (!db) return [];
  try {
    await ensureSiteStateHistoryTable(db);
    const res = await db.execute({
      sql: `SELECT id, prev_version, new_version, action_label, changed_keys, actor_email, created_at,
                   LENGTH(prev_payload_json) AS payload_bytes,
                   CASE WHEN LENGTH(prev_payload_json) <= 8192 THEN prev_payload_json ELSE NULL END AS small_payload_json
            FROM site_state_history
            WHERE undone_at IS NULL
            ORDER BY created_at DESC, new_version DESC
            LIMIT ?`,
      args: [Math.min(Math.max(1, Number(limit) || 5), 5)]
    });
    return (res.rows || []).map((r) => {
      let keys = [];
      try {
        keys = JSON.parse(r.changed_keys || '[]');
      } catch {
        keys = [];
      }
      let payloadBytes = Number(r.payload_bytes || 0);
      if (r.small_payload_json) {
        try {
          const parsedSmall = JSON.parse(r.small_payload_json);
          if (isManifestPayload(parsedSmall)) {
            payloadBytes = computeManifestBreakdown(parsedSmall).payloadBytes;
          }
        } catch {}
      }
      return {
        id: r.id,
        prevVersion: Number(r.prev_version || 0),
        newVersion: Number(r.new_version || 0),
        actionLabel: r.action_label || 'Updated site state',
        changedKeys: Array.isArray(keys) ? keys : [],
        actorEmail: r.actor_email || 'admin',
        createdAt: r.created_at,
        payloadBytes
      };
    });
  } catch (err) {
    console.warn('[SiteState] getUndoHistory failed:', err.message);
    return [];
  }
}

export async function undoLastSiteStateChange(db, actorEmail = 'admin@diversitycollective.org', { snapshotId = null } = {}) {
  if (!db) {
    throw new Error('Database connection not available');
  }
  await ensureSiteStateTable(db);
  await ensureSiteStateHistoryTable(db);

  const histHeadRes = snapshotId
    ? await db.execute({
        sql: `SELECT id, prev_version, new_version, action_label, changed_keys, actor_email, created_at,
                     LENGTH(prev_payload_json) AS payload_bytes
              FROM site_state_history
              WHERE id = ? AND undone_at IS NULL
              LIMIT 1`,
        args: [String(snapshotId).trim()]
      })
    : await db.execute({
        sql: `SELECT id, prev_version, new_version, action_label, changed_keys, actor_email, created_at,
                     LENGTH(prev_payload_json) AS payload_bytes
              FROM site_state_history
              WHERE undone_at IS NULL
              ORDER BY created_at DESC, new_version DESC
              LIMIT 5`,
        args: []
      });

  if (!histHeadRes.rows || histHeadRes.rows.length === 0) {
    throw new Error('No recent changes available to undo.');
  }

  const targetHead = histHeadRes.rows[0];
  let rawPrevJson = '';
  if (Number(targetHead.payload_bytes || 0) > LEGACY_SLICE_SIZE) {
    rawPrevJson = await readChunkedColumnText(db, {
      table: 'site_state_history',
      column: 'prev_payload_json',
      whereSql: 'id = ?',
      whereArgs: [targetHead.id],
      totalLength: Number(targetHead.payload_bytes)
    });
  } else {
    const fullRowRes = await db.execute({
      sql: `SELECT prev_payload_json FROM site_state_history WHERE id = ? LIMIT 1`,
      args: [targetHead.id]
    });
    rawPrevJson = fullRowRes?.rows?.[0]?.prev_payload_json || '{}';
  }

  let prevState = {};
  try {
    prevState = JSON.parse(rawPrevJson || '{}');
  } catch {
    prevState = {};
  }

  if (isManifestPayload(prevState)) {
    const partsMap = await readPartsFromManifest(db, prevState, null);
    prevState = assembleStateFromLogicalParts(partsMap);
  }

  const currentMeta = await readSiteStateMeta(db, { throwOnError: true });
  const currentVersion = Number(currentMeta?.version || 0);
  const nextVersion = Math.max(currentVersion + 1, Number(targetHead.prev_version || 0) + 1);
  const nowIso = new Date().toISOString();

  await persistLogicalStateObject(db, {
    currentVersion,
    stateObj: prevState,
    nextVersion,
    actorEmail,
    nowIso
  });

  invalidateSiteStateCache({
    version: nextVersion,
    updatedAt: nowIso,
    updatedBy: actorEmail,
    state: prevState
  });

  await db.execute({
    sql: `UPDATE site_state_history SET undone_at = ?, undone_by = ? WHERE id = ?`,
    args: [nowIso, actorEmail, targetHead.id]
  });

  const remaining = await getUndoHistory(db, 10);

  return {
    version: nextVersion,
    updatedAt: nowIso,
    updatedBy: actorEmail,
    state: prevState,
    revertedEntry: {
      id: targetHead.id,
      actionLabel: targetHead.action_label || 'Updated site state',
      actorEmail: targetHead.actor_email || 'admin',
      prevVersion: Number(targetHead.prev_version || 0),
      newVersion: Number(targetHead.new_version || 0),
      createdAt: targetHead.created_at
    },
    undoHistory: remaining
  };
}

