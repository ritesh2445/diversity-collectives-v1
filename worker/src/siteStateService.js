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
    } else if (typeof val === 'string' && SAFE_COLOR_RE.test(val.trim())) {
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
  'deletedCommunityGroups'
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

async function ensureSiteStateTable(db) {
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
}

async function ensureSiteStateHistoryTable(db) {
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
}

async function recordSiteStateSnapshot(db, { prevState, prevVersion, newVersion, actionLabel, changedKeys, actorEmail }) {
  if (!db || !prevState || typeof prevState !== 'object') return;
  try {
    await ensureSiteStateHistoryTable(db);
    await db.execute({
      sql: `INSERT INTO site_state_history (id, prev_payload_json, prev_version, new_version, action_label, changed_keys, actor_email, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        crypto.randomUUID(),
        JSON.stringify(prevState),
        Number(prevVersion || 0),
        Number(newVersion || 1),
        actionLabel || 'Updated site state',
        JSON.stringify(Array.isArray(changedKeys) ? changedKeys : []),
        actorEmail || 'admin@diversitycollective.org',
        new Date().toISOString()
      ]
    });
    // Prune older snapshots so the undo queue is strictly capped at 5 steps
    await db.execute({
      sql: `DELETE FROM site_state_history
            WHERE undone_at IS NULL
              AND id NOT IN (
                SELECT id FROM site_state_history
                WHERE undone_at IS NULL
                ORDER BY new_version DESC, created_at DESC
                LIMIT 5
              )`,
      args: []
    });
  } catch (err) {
    console.warn('[SiteState] Failed to record snapshot:', err.message);
  }
}

export async function readSiteState(db) {
  if (!db) {
    return { version: 0, updatedAt: null, updatedBy: null, state: {} };
  }
  try {
    await ensureSiteStateTable(db);
    const res = await db.execute({
      sql: `SELECT payload_json, version, updated_by, updated_at FROM site_state WHERE state_key = 'live' LIMIT 1`,
      args: []
    });
    if (!res.rows || res.rows.length === 0) {
      return { version: 0, updatedAt: null, updatedBy: null, state: {} };
    }
    const row = res.rows[0];
    let parsed = {};
    try {
      parsed = JSON.parse(row.payload_json || '{}');
    } catch {
      parsed = {};
    }
    // Strip any fake seed podcast episodes that may have survived previous deploys
    const hadFakes = purgeFakePodcasts(parsed);
    // Strip any fake seed sponsorship documents that may have survived previous deploys
    const hadFakeSponsors = purgeFakeSponsorshipDocs(parsed);
    // Strip any fake seed news articles that may have survived previous deploys
    const hadFakeNews = purgeFakeNews(parsed);
    // Fix stale "Gatherings" CTA text saved before the rename
    const hadStaleText = fixStaleCtaText(parsed);
    if (hadFakes || hadFakeSponsors || hadFakeNews || hadStaleText) {
      // Persist the cleansed state back so the row is clean for future reads
      try {
        await db.execute({
          sql: `UPDATE site_state SET payload_json = ?, updated_at = datetime('now') WHERE state_key = 'live'`,
          args: [JSON.stringify(parsed)]
        });
        console.info('[SiteState] Purged fake placeholder podcasts from Turso state.');
      } catch (writeErr) {
        console.warn('[SiteState] Could not persist podcast purge:', writeErr.message);
      }
    }
    return {
      version: Number(row.version || 1),
      updatedAt: row.updated_at || null,
      updatedBy: row.updated_by || null,
      state: parsed
    };
  } catch (err) {
    console.warn('[SiteState] Read failed:', err.message);
    return { version: 0, updatedAt: null, updatedBy: null, state: {} };
  }
}

export async function writeSiteStatePatch(db, patch, actorEmail = 'admin@diversitycollective.org') {
  if (!db) {
    throw new Error('Database connection not available');
  }
  await ensureSiteStateTable(db);
  const current = await readSiteState(db);
  const nextState = sanitizeSiteStatePatch(patch, current.state);
  // Always strip fake seed podcasts from whatever is about to be persisted
  purgeFakePodcasts(nextState);
  // Always strip fake seed sponsorship documents from whatever is about to be persisted
  purgeFakeSponsorshipDocs(nextState);
  // Always strip fake seed news articles from whatever is about to be persisted
  purgeFakeNews(nextState);
  // Fix stale "Gatherings" CTA text
  fixStaleCtaText(nextState);
  const nextVersion = Number(current.version || 0) + 1;
  const nowIso = new Date().toISOString();
  const changedKeys = Object.keys(patch || {}).filter((k) =>
    ['heroTheme', 'layoutBlocks', 'siteTheme', 'cmsData', 'cardThemes', 'siteStatus', 'siteFeatures'].includes(k)
  );

  if (Number(current.version || 0) > 0) {
    await recordSiteStateSnapshot(db, {
      prevState: current.state,
      prevVersion: current.version,
      newVersion: nextVersion,
      actionLabel: `Updated ${changedKeys.join(', ') || 'site state'}`,
      changedKeys,
      actorEmail
    });
  }

  await db.execute({
    sql: `INSERT INTO site_state (state_key, payload_json, version, updated_by, updated_at)
          VALUES ('live', ?, ?, ?, ?)
          ON CONFLICT(state_key) DO UPDATE SET
            payload_json = excluded.payload_json,
            version = excluded.version,
            updated_by = excluded.updated_by,
            updated_at = excluded.updated_at`,
    args: [JSON.stringify(nextState), nextVersion, actorEmail, nowIso]
  });

  return {
    version: nextVersion,
    updatedAt: nowIso,
    updatedBy: actorEmail,
    state: nextState
  };
}

export async function resetSiteState(db, scope = 'all', actorEmail = 'admin@diversitycollective.org') {
  if (!db) {
    throw new Error('Database connection not available');
  }
  await ensureSiteStateTable(db);
  const current = await readSiteState(db);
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

  if (Number(current.version || 0) > 0) {
    await recordSiteStateSnapshot(db, {
      prevState: current.state,
      prevVersion: current.version,
      newVersion: nextVersion,
      actionLabel: `Reset ${scope} state`,
      changedKeys: [scope],
      actorEmail
    });
  }

  await db.execute({
    sql: `INSERT INTO site_state (state_key, payload_json, version, updated_by, updated_at)
          VALUES ('live', ?, ?, ?, ?)
          ON CONFLICT(state_key) DO UPDATE SET
            payload_json = excluded.payload_json,
            version = excluded.version,
            updated_by = excluded.updated_by,
            updated_at = excluded.updated_at`,
    args: [JSON.stringify(nextState), nextVersion, actorEmail, nowIso]
  });

  return {
    version: nextVersion,
    updatedAt: nowIso,
    updatedBy: actorEmail,
    state: nextState
  };
}

export async function getUndoHistory(db, limit = 5) {
  if (!db) return [];
  try {
    await ensureSiteStateHistoryTable(db);
    const res = await db.execute({
      sql: `SELECT id, prev_version, new_version, action_label, changed_keys, actor_email, created_at
            FROM site_state_history
            WHERE undone_at IS NULL
            ORDER BY new_version DESC, created_at DESC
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
      return {
        id: r.id,
        prevVersion: Number(r.prev_version || 0),
        newVersion: Number(r.new_version || 0),
        actionLabel: r.action_label || 'Updated site state',
        changedKeys: Array.isArray(keys) ? keys : [],
        actorEmail: r.actor_email || 'admin',
        createdAt: r.created_at
      };
    });
  } catch (err) {
    console.warn('[SiteState] getUndoHistory failed:', err.message);
    return [];
  }
}

export async function undoLastSiteStateChange(db, actorEmail = 'admin@diversitycollective.org') {
  if (!db) {
    throw new Error('Database connection not available');
  }
  await ensureSiteStateTable(db);
  await ensureSiteStateHistoryTable(db);

  // Cap active un-undone queue to 5 most recent entries before popping the latest one
  await db.execute({
    sql: `DELETE FROM site_state_history
          WHERE undone_at IS NULL
            AND id NOT IN (
              SELECT id FROM site_state_history
              WHERE undone_at IS NULL
              ORDER BY new_version DESC, created_at DESC
              LIMIT 5
            )`,
    args: []
  });

  // Only allow undoing within the 5 most recent un-undone changes
  const histRes = await db.execute({
    sql: `SELECT id, prev_payload_json, prev_version, new_version, action_label, changed_keys, actor_email, created_at
          FROM site_state_history
          WHERE undone_at IS NULL
          ORDER BY new_version DESC, created_at DESC
          LIMIT 5`,
    args: []
  });

  if (!histRes.rows || histRes.rows.length === 0) {
    throw new Error('No recent changes available to undo.');
  }

  const target = histRes.rows[0];
  let prevState = {};
  try {
    prevState = JSON.parse(target.prev_payload_json || '{}');
  } catch {
    prevState = {};
  }

  const current = await readSiteState(db);
  const nextVersion = Number(current.version || 0) + 1;
  const nowIso = new Date().toISOString();

  await db.execute({
    sql: `INSERT INTO site_state (state_key, payload_json, version, updated_by, updated_at)
          VALUES ('live', ?, ?, ?, ?)
          ON CONFLICT(state_key) DO UPDATE SET
            payload_json = excluded.payload_json,
            version = excluded.version,
            updated_by = excluded.updated_by,
            updated_at = excluded.updated_at`,
    args: [JSON.stringify(prevState), nextVersion, actorEmail, nowIso]
  });

  await db.execute({
    sql: `UPDATE site_state_history SET undone_at = ?, undone_by = ? WHERE id = ?`,
    args: [nowIso, actorEmail, target.id]
  });

  const remaining = await getUndoHistory(db, 5);

  return {
    version: nextVersion,
    updatedAt: nowIso,
    updatedBy: actorEmail,
    state: prevState,
    revertedEntry: {
      id: target.id,
      actionLabel: target.action_label || 'Updated site state',
      actorEmail: target.actor_email || 'admin',
      prevVersion: Number(target.prev_version || 0),
      newVersion: Number(target.new_version || 0),
      createdAt: target.created_at
    },
    undoHistory: remaining
  };
}

