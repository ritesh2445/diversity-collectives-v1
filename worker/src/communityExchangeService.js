/**
 * Diversity Collective Ventura County — Independent Community Exchange Service
 *
 * Self-contained Turso database service for the Community Exchange notice & support board.
 * Strictly independent of Community Groups (`communityGroups` / `community_group_joins`).
 * Enforces moderation approval before public visibility and prevents exposing private contact info.
 */

export const EXCHANGE_POST_TYPES = new Set(['need_help', 'can_help', 'notice']);
export const EXCHANGE_STATUSES = new Set(['pending', 'approved', 'rejected', 'archived']);
export const EXCHANGE_CONTACT_METHODS = new Set([
  'email_relay',
  'phone_relay',
  'in_person_center',
  'either_relay'
]);

export const DEFAULT_EXCHANGE_CATEGORIES = [
  'Housing & Roommates',
  'Jobs & Career Opportunities',
  'Mutual Aid & Basic Needs',
  'Services & Skill Shares',
  'Recommendations & Advice',
  'Local Events & Volunteering',
  'Community Announcements',
  'Other'
];

const POST_TYPE_LABELS = {
  need_help: 'I Need Help',
  can_help: 'I Can Help',
  notice: 'Community Notice'
};

const CONTACT_METHOD_LABELS = {
  email_relay: 'Private Email Relay (Recommended)',
  phone_relay: 'Phone Call / Text Relay (Private)',
  in_person_center: 'Coordinate Through DCVC Resource Center',
  either_relay: 'Email or Phone Relay (Private)'
};

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif'
]);

const ensuredExchangeSchemaUrls = new WeakSet();
const ensuredExchangeEndpoints = new Set();

export async function ensureCommunityExchangeSchema(db) {
  if (!db) return;
  const endpointKey = db?._tursoHttp?.url || '';
  if (endpointKey && ensuredExchangeEndpoints.has(endpointKey)) return;
  if (!endpointKey && ensuredExchangeSchemaUrls.has(db)) return;

  const statements = [
    `CREATE TABLE IF NOT EXISTS community_exchange_posts (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      post_type TEXT NOT NULL CHECK(post_type IN ('need_help', 'can_help', 'notice')),
      location TEXT,
      image_url TEXT,
      preferred_contact_method TEXT NOT NULL DEFAULT 'email_relay',
      contact_notes TEXT,
      author_name TEXT NOT NULL,
      contact_email TEXT NOT NULL,
      contact_phone TEXT,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected', 'archived')),
      admin_notes TEXT,
      response_count INTEGER DEFAULT 0,
      reviewed_by TEXT,
      reviewed_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE INDEX IF NOT EXISTS idx_exchange_posts_status_created ON community_exchange_posts (status, created_at DESC)`,
    `CREATE INDEX IF NOT EXISTS idx_exchange_posts_slug ON community_exchange_posts (slug)`,
    `CREATE INDEX IF NOT EXISTS idx_exchange_posts_category_type ON community_exchange_posts (status, category, post_type)`,
    `CREATE TABLE IF NOT EXISTS community_exchange_responses (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL,
      responder_name TEXT NOT NULL,
      responder_email TEXT NOT NULL,
      responder_phone TEXT,
      message TEXT NOT NULL,
      email_sent INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY(post_id) REFERENCES community_exchange_posts(id) ON DELETE CASCADE
    )`,
    `CREATE INDEX IF NOT EXISTS idx_exchange_responses_post ON community_exchange_responses (post_id, created_at DESC)`
  ];

  for (const sql of statements) {
    try {
      await db.execute({ sql, args: [] });
    } catch {
      // Table/index already exists
    }
  }

  if (endpointKey) ensuredExchangeEndpoints.add(endpointKey);
  else ensuredExchangeSchemaUrls.add(db);
}

export function getPostTypeLabel(postType) {
  return POST_TYPE_LABELS[postType] || 'Community Notice';
}

export function getContactMethodLabel(method) {
  return CONTACT_METHOD_LABELS[method] || 'Private Email Relay (via Response Form)';
}

export function isValidEmail(email) {
  const s = String(email || '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) && s.length <= 254;
}

export function normalizePostType(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  if (EXCHANGE_POST_TYPES.has(clean)) return clean;
  if (clean === 'i need help' || clean === 'need help') return 'need_help';
  if (clean === 'i can help' || clean === 'can help') return 'can_help';
  if (clean === 'community notice') return 'notice';
  return '';
}

export function normalizeContactMethod(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  if (EXCHANGE_CONTACT_METHODS.has(clean)) return clean;
  if (clean === 'email' || clean === 'private email') return 'email_relay';
  if (clean === 'phone' || clean === 'sms' || clean === 'text') return 'phone_relay';
  if (clean === 'in_person' || clean === 'center') return 'in_person_center';
  return 'email_relay';
}

export function sanitizePublicImageUrl(rawUrl) {
  const val = String(rawUrl || '').trim();
  if (!val) return '';
  if (val.startsWith('/api/media/') || val.startsWith('/images/')) return val;
  if (/^https?:\/\//i.test(val)) return val;
  return '';
}

export async function storeExchangeImageAsset(db, imageInput) {
  const raw = String(imageInput || '').trim();
  if (!raw) return { url: '' };

  const safeStatic = sanitizePublicImageUrl(raw);
  if (safeStatic) return { url: safeStatic };

  const match = raw.match(/^data:(image\/[a-z0-9.+-]+);base64,([a-z0-9+/=\s]+)$/i);
  if (!match) {
    return { error: 'Invalid image format. Allowed: JPEG, PNG, WebP, or GIF.' };
  }

  let mimeType = match[1].toLowerCase().trim();
  if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
    return { error: 'Unsupported image type. Allowed: JPEG, PNG, WebP, or GIF.' };
  }
  if (mimeType === 'image/jpg') mimeType = 'image/jpeg';

  const cleanBase64 = match[2].replace(/\s+/g, '');
  const sizeBytes = Math.floor((cleanBase64.length * 3) / 4);
  if (sizeBytes <= 0 || sizeBytes > 2 * 1024 * 1024) {
    return { error: 'Uploaded image exceeds the 2 MB limit after optimization. Please choose a smaller image.' };
  }

  const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : mimeType === 'image/gif' ? 'gif' : 'jpg';
  const mediaId = `exchange-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;

  if (db) {
    await db.execute({
      sql: `CREATE TABLE IF NOT EXISTS media_assets (
        id TEXT PRIMARY KEY,
        filename TEXT,
        mime_type TEXT NOT NULL DEFAULT 'image/jpeg',
        file_data_base64 TEXT NOT NULL,
        file_size_bytes INTEGER DEFAULT 0,
        folder TEXT,
        created_at TEXT DEFAULT (datetime('now'))
      )`,
      args: []
    });

    await db.execute({
      sql: `INSERT OR REPLACE INTO media_assets (id, filename, mime_type, file_data_base64, file_size_bytes, folder)
            VALUES (?, ?, ?, ?, ?, 'community-exchange')`,
      args: [mediaId, `${mediaId}.${ext}`, mimeType, cleanBase64, sizeBytes]
    });
  }

  return { url: `/api/media/${encodeURIComponent(mediaId)}` };
}

export async function cleanupExchangeImageAsset(db, imageUrl) {
  if (!db || !imageUrl) return;
  const str = String(imageUrl).trim();
  const match = str.match(/^\/api\/media\/(exchange-[a-z0-9-]+)$/i);
  if (!match) return;
  const mediaId = decodeURIComponent(match[1]);
  try {
    await db.execute({ sql: `DELETE FROM media_assets WHERE id = ?`, args: [mediaId] });
  } catch {
    // Non-fatal cleanup failure
  }
}

/**
 * Strictly sanitize row for public consumption: NEVER exposes contact_email, contact_phone,
 * admin_notes, reviewed_by, or response metrics.
 */
export function toPublicExchangePost(row) {
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    category: row.category,
    postType: row.post_type,
    postTypeLabel: getPostTypeLabel(row.post_type),
    location: row.location || '',
    imageUrl: sanitizePublicImageUrl(row.image_url),
    preferredContactMethod: row.preferred_contact_method || 'email_relay',
    preferredContactLabel: getContactMethodLabel(row.preferred_contact_method || 'email_relay'),
    contactNotes: row.contact_notes || '',
    authorName: row.author_name || 'Community Member',
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function toAdminExchangePost(row) {
  if (!row) return null;
  return {
    ...toPublicExchangePost(row),
    contactEmail: row.contact_email || '',
    contactPhone: row.contact_phone || '',
    adminNotes: row.admin_notes || '',
    responseCount: Number(row.response_count || 0),
    reviewedBy: row.reviewed_by || '',
    reviewedAt: row.reviewed_at || ''
  };
}

export function buildSlugFromTitle(title, idSuffix) {
  const base = String(title || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
  const shortId = String(idSuffix || crypto.randomUUID()).replace(/[^a-z0-9]/gi, '').slice(0, 6) || 'post';
  return `${base || 'community-post'}-${shortId}`;
}

export async function listPublicExchangePosts(
  db,
  { category = '', postType = '', q = '', page = 1, limit = 18 } = {}
) {
  if (!db) {
    return {
      posts: [],
      categories: DEFAULT_EXCHANGE_CATEGORIES,
      total: 0,
      page: 1,
      limit: 18,
      totalPages: 1
    };
  }
  await ensureCommunityExchangeSchema(db);

  const safeLimit = Math.min(Math.max(1, Number(limit) || 18), 50);
  const safePage = Math.max(1, Number(page) || 1);
  const offset = (safePage - 1) * safeLimit;

  const where = [`status = 'approved'`];
  const args = [];

  const cleanType = normalizePostType(postType);
  if (cleanType) {
    where.push(`post_type = ?`);
    args.push(cleanType);
  }

  const cleanCategory = String(category || '').trim();
  if (cleanCategory && cleanCategory.toLowerCase() !== 'all') {
    where.push(`LOWER(TRIM(category)) = LOWER(TRIM(?))`);
    args.push(cleanCategory);
  }

  const cleanSearch = String(q || '').trim().toLowerCase();
  if (cleanSearch) {
    where.push(`(LOWER(title) LIKE ? OR LOWER(description) LIKE ? OR LOWER(COALESCE(location, '')) LIKE ? OR LOWER(category) LIKE ? OR LOWER(author_name) LIKE ?)`);
    const like = `%${cleanSearch}%`;
    args.push(like, like, like, like, like);
  }

  const whereSql = `WHERE ${where.join(' AND ')}`;

  const countRes = await db.execute({
    sql: `SELECT COUNT(*) AS cnt FROM community_exchange_posts ${whereSql}`,
    args
  });
  const total = Number(countRes.rows?.[0]?.cnt || 0);

  const listRes = await db.execute({
    sql: `SELECT id, slug, title, description, category, post_type, location, image_url,
                 preferred_contact_method, contact_notes, author_name, status, created_at, updated_at
          FROM community_exchange_posts
          ${whereSql}
          ORDER BY created_at DESC, id DESC
          LIMIT ? OFFSET ?`,
    args: [...args, safeLimit, offset]
  });

  const catRes = await db.execute({
    sql: `SELECT DISTINCT category FROM community_exchange_posts WHERE status = 'approved'`,
    args: []
  });
  const catMap = new Map(DEFAULT_EXCHANGE_CATEGORIES.map((c) => [c.toLowerCase(), c]));
  for (const r of catRes.rows || []) {
    const clean = String(r.category || '').replace(/\s+/g, ' ').trim();
    if (clean && !catMap.has(clean.toLowerCase())) {
      catMap.set(clean.toLowerCase(), clean);
    }
  }

  return {
    posts: (listRes.rows || []).map(toPublicExchangePost),
    categories: Array.from(catMap.values()),
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.max(1, Math.ceil(total / safeLimit))
  };
}

export async function getPublicExchangePost(db, idOrSlug) {
  if (!db || !idOrSlug) return null;
  await ensureCommunityExchangeSchema(db);
  const res = await db.execute({
    sql: `SELECT id, slug, title, description, category, post_type, location, image_url,
                 preferred_contact_method, contact_notes, author_name, status, created_at, updated_at
          FROM community_exchange_posts
          WHERE (slug = ? OR id = ?) AND status = 'approved'
          LIMIT 1`,
    args: [idOrSlug, idOrSlug]
  });
  return res.rows?.[0] ? toPublicExchangePost(res.rows[0]) : null;
}

export async function getExchangePostForRelay(db, idOrSlug) {
  if (!db || !idOrSlug) return null;
  await ensureCommunityExchangeSchema(db);
  const res = await db.execute({
    sql: `SELECT * FROM community_exchange_posts WHERE (slug = ? OR id = ?) AND status = 'approved' LIMIT 1`,
    args: [idOrSlug, idOrSlug]
  });
  return res.rows?.[0] || null;
}

export async function createExchangePost(db, payload, { status = 'pending', reviewedBy = null } = {}) {
  await ensureCommunityExchangeSchema(db);

  const title = String(payload.title || '').trim();
  const description = String(payload.description || '').trim();
  const category = String(payload.category || '').replace(/\s+/g, ' ').trim();
  const postType = normalizePostType(payload.postType || payload.post_type);
  const location = String(payload.location || '').trim().slice(0, 160);
  const preferredContactMethod = normalizeContactMethod(
    payload.preferredContactMethod || payload.preferred_contact_method || 'email_relay'
  );
  const contactNotes = String(payload.contactNotes || payload.contact_notes || '').trim().slice(0, 300);
  const authorName = String(payload.authorName || payload.author_name || '').trim().slice(0, 120);
  const contactEmail = String(payload.contactEmail || payload.contact_email || '').trim().toLowerCase();
  const contactPhone = String(payload.contactPhone || payload.contact_phone || '').trim().slice(0, 40);
  const finalStatus = EXCHANGE_STATUSES.has(status) ? status : 'pending';

  if (title.length < 3 || title.length > 160) {
    return { error: 'Please enter a clear title (between 3 and 160 characters).' };
  }
  if (description.length < 15 || description.length > 5000) {
    return { error: 'Please provide a helpful description (at least 15 characters).' };
  }
  if (!category || category.length > 80) {
    return { error: 'Please select or enter a valid category.' };
  }
  if (!postType) {
    return { error: 'Please select a post type: I Need Help, I Can Help, or Community Notice.' };
  }
  if (!authorName) {
    return { error: 'Please provide your display name or organization name.' };
  }
  if (!isValidEmail(contactEmail)) {
    return { error: 'A valid private email address is required so neighbors can reply via email relay and we can notify you upon approval.' };
  }

  let storedImageUrl = '';
  if (payload.imageUrl || payload.image) {
    const imgRes = await storeExchangeImageAsset(db, payload.imageUrl || payload.image);
    if (imgRes.error) return { error: imgRes.error };
    storedImageUrl = imgRes.url || '';
  }

  const id = `exch-${crypto.randomUUID()}`;
  const slug = buildSlugFromTitle(title, id);

  if (db) {
    await db.execute({
      sql: `INSERT INTO community_exchange_posts (
              id, slug, title, description, category, post_type, location, image_url,
              preferred_contact_method, contact_notes, author_name, contact_email, contact_phone,
              status, admin_notes, reviewed_by, reviewed_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id,
        slug,
        title,
        description,
        category,
        postType,
        location,
        storedImageUrl,
        preferredContactMethod,
        contactNotes,
        authorName,
        contactEmail,
        contactPhone,
        finalStatus,
        String(payload.adminNotes || payload.admin_notes || '').trim(),
        reviewedBy || null,
        reviewedBy ? new Date().toISOString() : null
      ]
    });
  }

  const createdRow = {
    id,
    slug,
    title,
    description,
    category,
    post_type: postType,
    location,
    image_url: storedImageUrl,
    preferred_contact_method: preferredContactMethod,
    contact_notes: contactNotes,
    author_name: authorName,
    contact_email: contactEmail,
    contact_phone: contactPhone,
    status: finalStatus,
    admin_notes: String(payload.adminNotes || payload.admin_notes || '').trim(),
    response_count: 0,
    reviewed_by: reviewedBy || '',
    reviewed_at: reviewedBy ? new Date().toISOString() : '',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  return {
    id,
    slug,
    post: finalStatus === 'approved' ? toAdminExchangePost(createdRow) : toAdminExchangePost(createdRow),
    publicPost: finalStatus === 'approved' ? toPublicExchangePost(createdRow) : null
  };
}

export async function listAdminExchangePosts(db, { status = 'all', q = '', postType = '' } = {}) {
  if (!db) {
    return {
      posts: [],
      counts: { all: 0, pending: 0, approved: 0, rejected: 0, archived: 0 }
    };
  }
  await ensureCommunityExchangeSchema(db);

  const countRowsRes = await db.execute({
    sql: `SELECT status, COUNT(*) AS cnt FROM community_exchange_posts GROUP BY status`,
    args: []
  });
  const counts = { all: 0, pending: 0, approved: 0, rejected: 0, archived: 0 };
  for (const r of countRowsRes.rows || []) {
    const st = String(r.status || '').toLowerCase();
    const n = Number(r.cnt || 0);
    if (EXCHANGE_STATUSES.has(st)) counts[st] = n;
    counts.all += n;
  }

  const where = [];
  const args = [];
  if (status && status !== 'all' && EXCHANGE_STATUSES.has(status)) {
    where.push(`status = ?`);
    args.push(status);
  }
  const cleanType = normalizePostType(postType);
  if (cleanType) {
    where.push(`post_type = ?`);
    args.push(cleanType);
  }
  const cleanSearch = String(q || '').trim().toLowerCase();
  if (cleanSearch) {
    where.push(`(LOWER(title) LIKE ? OR LOWER(description) LIKE ? OR LOWER(category) LIKE ? OR LOWER(author_name) LIKE ? OR LOWER(contact_email) LIKE ? OR LOWER(COALESCE(location, '')) LIKE ?)`);
    const like = `%${cleanSearch}%`;
    args.push(like, like, like, like, like, like);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const res = await db.execute({
    sql: `SELECT * FROM community_exchange_posts ${whereSql} ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, created_at DESC LIMIT 300`,
    args
  });

  return {
    posts: (res.rows || []).map(toAdminExchangePost),
    counts
  };
}

export async function moderateExchangePost(db, postId, { status, adminNotes = null, reviewedBy = '' }) {
  if (!db || !postId) return { error: 'Post ID is required.' };
  if (!EXCHANGE_STATUSES.has(status)) {
    return { error: 'Invalid status. Must be pending, approved, rejected, or archived.' };
  }
  await ensureCommunityExchangeSchema(db);

  const existingRes = await db.execute({
    sql: `SELECT * FROM community_exchange_posts WHERE id = ? LIMIT 1`,
    args: [postId]
  });
  if (!existingRes.rows?.length) {
    return { notFound: true, error: 'Community Exchange post not found.' };
  }

  const existing = existingRes.rows[0];
  const nextNotes = adminNotes !== null && adminNotes !== undefined
    ? String(adminNotes).trim()
    : (existing.admin_notes || '');

  await db.execute({
    sql: `UPDATE community_exchange_posts
          SET status = ?, admin_notes = ?, reviewed_by = ?, reviewed_at = datetime('now'), updated_at = datetime('now')
          WHERE id = ?`,
    args: [status, nextNotes, reviewedBy || '', postId]
  });

  const updatedRes = await db.execute({
    sql: `SELECT * FROM community_exchange_posts WHERE id = ? LIMIT 1`,
    args: [postId]
  });
  return {
    post: toAdminExchangePost(updatedRes.rows?.[0] || { ...existing, status, admin_notes: nextNotes })
  };
}

export async function updateExchangePost(db, postId, payload = {}, reviewedBy = '') {
  if (!db || !postId) return { error: 'Post ID is required.' };
  await ensureCommunityExchangeSchema(db);

  const existingRes = await db.execute({
    sql: `SELECT * FROM community_exchange_posts WHERE id = ? LIMIT 1`,
    args: [postId]
  });
  if (!existingRes.rows?.length) {
    return { notFound: true, error: 'Community Exchange post not found.' };
  }
  const existing = existingRes.rows[0];

  const title = payload.title !== undefined ? String(payload.title || '').trim() : existing.title;
  const description = payload.description !== undefined ? String(payload.description || '').trim() : existing.description;
  const category = payload.category !== undefined ? String(payload.category || '').replace(/\s+/g, ' ').trim() : existing.category;
  const postType = payload.postType !== undefined || payload.post_type !== undefined
    ? normalizePostType(payload.postType || payload.post_type)
    : existing.post_type;
  const location = payload.location !== undefined ? String(payload.location || '').trim().slice(0, 160) : (existing.location || '');
  const preferredContactMethod = payload.preferredContactMethod !== undefined || payload.preferred_contact_method !== undefined
    ? normalizeContactMethod(payload.preferredContactMethod || payload.preferred_contact_method)
    : existing.preferred_contact_method;
  const contactNotes = payload.contactNotes !== undefined || payload.contact_notes !== undefined
    ? String(payload.contactNotes ?? payload.contact_notes ?? '').trim().slice(0, 300)
    : (existing.contact_notes || '');
  const authorName = payload.authorName !== undefined || payload.author_name !== undefined
    ? String(payload.authorName ?? payload.author_name ?? '').trim().slice(0, 120)
    : existing.author_name;
  const contactEmail = payload.contactEmail !== undefined || payload.contact_email !== undefined
    ? String(payload.contactEmail ?? payload.contact_email ?? '').trim().toLowerCase()
    : existing.contact_email;
  const contactPhone = payload.contactPhone !== undefined || payload.contact_phone !== undefined
    ? String(payload.contactPhone ?? payload.contact_phone ?? '').trim().slice(0, 40)
    : (existing.contact_phone || '');
  const status = payload.status !== undefined && EXCHANGE_STATUSES.has(payload.status)
    ? payload.status
    : existing.status;
  const adminNotes = payload.adminNotes !== undefined || payload.admin_notes !== undefined
    ? String(payload.adminNotes ?? payload.admin_notes ?? '').trim()
    : (existing.admin_notes || '');

  if (title.length < 3 || title.length > 160) return { error: 'Title must be between 3 and 160 characters.' };
  if (description.length < 10) return { error: 'Description must be at least 10 characters.' };
  if (!category) return { error: 'Category is required.' };
  if (!postType) return { error: 'Invalid post type.' };
  if (!authorName) return { error: 'Author display name is required.' };
  if (!isValidEmail(contactEmail)) return { error: 'Valid private email is required.' };

  let nextImageUrl = existing.image_url || '';
  if (payload.imageUrl !== undefined || payload.image !== undefined) {
    const incomingImage = payload.imageUrl ?? payload.image ?? '';
    if (!incomingImage) {
      await cleanupExchangeImageAsset(db, existing.image_url);
      nextImageUrl = '';
    } else if (incomingImage !== existing.image_url) {
      const stored = await storeExchangeImageAsset(db, incomingImage);
      if (stored.error) return { error: stored.error };
      await cleanupExchangeImageAsset(db, existing.image_url);
      nextImageUrl = stored.url || '';
    }
  }

  await db.execute({
    sql: `UPDATE community_exchange_posts
          SET title = ?, description = ?, category = ?, post_type = ?, location = ?,
              image_url = ?, preferred_contact_method = ?, contact_notes = ?,
              author_name = ?, contact_email = ?, contact_phone = ?,
              status = ?, admin_notes = ?, reviewed_by = COALESCE(NULLIF(?, ''), reviewed_by),
              updated_at = datetime('now')
          WHERE id = ?`,
    args: [
      title,
      description,
      category,
      postType,
      location,
      nextImageUrl,
      preferredContactMethod,
      contactNotes,
      authorName,
      contactEmail,
      contactPhone,
      status,
      adminNotes,
      reviewedBy || '',
      postId
    ]
  });

  const updatedRes = await db.execute({
    sql: `SELECT * FROM community_exchange_posts WHERE id = ? LIMIT 1`,
    args: [postId]
  });
  return { post: toAdminExchangePost(updatedRes.rows?.[0]) };
}

export async function deleteExchangePost(db, postId) {
  if (!db || !postId) return { error: 'Post ID is required.' };
  await ensureCommunityExchangeSchema(db);
  const existingRes = await db.execute({
    sql: `SELECT id, image_url FROM community_exchange_posts WHERE id = ? LIMIT 1`,
    args: [postId]
  });
  if (!existingRes.rows?.length) {
    return { notFound: true, error: 'Community Exchange post not found.' };
  }
  await cleanupExchangeImageAsset(db, existingRes.rows[0].image_url);
  await db.execute({ sql: `DELETE FROM community_exchange_responses WHERE post_id = ?`, args: [postId] });
  await db.execute({ sql: `DELETE FROM community_exchange_posts WHERE id = ?`, args: [postId] });
  return { deleted: true, id: postId };
}

export async function recordExchangeResponse(db, { postId, responderName, responderEmail, responderPhone = '', message, emailSent = false }) {
  await ensureCommunityExchangeSchema(db);
  const id = `exch-resp-${crypto.randomUUID()}`;
  if (db) {
    await db.execute({
      sql: `INSERT INTO community_exchange_responses (id, post_id, responder_name, responder_email, responder_phone, message, email_sent)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [id, postId, responderName, responderEmail, responderPhone, message, emailSent ? 1 : 0]
    });
    await db.execute({
      sql: `UPDATE community_exchange_posts SET response_count = COALESCE(response_count, 0) + 1 WHERE id = ?`,
      args: [postId]
    });
  }
  return id;
}

export async function listExchangePostResponses(db, postId) {
  if (!db || !postId) return [];
  await ensureCommunityExchangeSchema(db);
  const res = await db.execute({
    sql: `SELECT id, post_id, responder_name, responder_email, responder_phone, message, email_sent, created_at
          FROM community_exchange_responses
          WHERE post_id = ?
          ORDER BY created_at DESC LIMIT 100`,
    args: [postId]
  });
  return (res.rows || []).map((r) => ({
    id: r.id,
    postId: r.post_id,
    responderName: r.responder_name,
    responderEmail: r.responder_email,
    responderPhone: r.responder_phone || '',
    message: r.message,
    emailSent: Boolean(r.email_sent),
    createdAt: r.created_at
  }));
}
