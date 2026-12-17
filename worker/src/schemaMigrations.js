/**
 * Diversity Collective Ventura County — Automated Schema Migration Runner
 * Executes all 4 schema migrations (001, 002, 003, 004) sequentially against Turso libSQL
 * Sets up tables, indexes, triggers, full-text search (FTS5), and baseline seed records.
 */

export const SCHEMA_STATEMENTS = [
  // 1. Businesses Directory
  `CREATE TABLE IF NOT EXISTS businesses (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    address TEXT,
    city TEXT NOT NULL,
    zip TEXT,
    phone TEXT,
    email TEXT,
    website TEXT,
    instagram TEXT,
    hours TEXT,
    logo_url TEXT,
    cover_url TEXT,
    is_featured INTEGER DEFAULT 0,
    is_verified INTEGER DEFAULT 0,
    is_lgbtq_owned INTEGER DEFAULT 0,
    rating_sum REAL DEFAULT 0,
    rating_count INTEGER DEFAULT 0,
    rating REAL DEFAULT 0,
    hypes INTEGER DEFAULT 0,
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected', 'archived')),
    affirming_pledge_signed_at TEXT,
    owner_name TEXT,
    owner_email TEXT,
    admin_notes TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  )`,

  `CREATE INDEX IF NOT EXISTS idx_businesses_status_city_category ON businesses (status, city, category)`,
  `CREATE INDEX IF NOT EXISTS idx_businesses_status_featured ON businesses (status, is_featured DESC, name ASC)`,
  `CREATE INDEX IF NOT EXISTS idx_businesses_slug ON businesses (slug)`,
  `CREATE INDEX IF NOT EXISTS idx_businesses_cursor ON businesses (status, created_at DESC, id DESC)`,

  // 1B. Full-Text Search
  `CREATE VIRTUAL TABLE IF NOT EXISTS businesses_fts USING fts5(
    id UNINDEXED,
    name,
    description,
    category,
    city,
    content='businesses',
    content_rowid='rowid'
  )`,

  `CREATE TRIGGER IF NOT EXISTS businesses_ai AFTER INSERT ON businesses BEGIN
    INSERT INTO businesses_fts(rowid, id, name, description, category, city) 
    VALUES (new.rowid, new.id, new.name, new.description, new.category, new.city);
  END`,

  `CREATE TRIGGER IF NOT EXISTS businesses_ad AFTER DELETE ON businesses BEGIN
    INSERT INTO businesses_fts(businesses_fts, rowid, id, name, description, category, city) 
    VALUES('delete', old.rowid, old.id, old.name, old.description, old.category, old.city);
  END`,

  `CREATE TRIGGER IF NOT EXISTS businesses_au AFTER UPDATE ON businesses BEGIN
    INSERT INTO businesses_fts(businesses_fts, rowid, id, name, description, category, city) 
    VALUES('delete', old.rowid, old.id, old.name, old.description, old.category, old.city);
    INSERT INTO businesses_fts(rowid, id, name, description, category, city) 
    VALUES (new.rowid, new.id, new.name, new.description, new.category, new.city);
  END`,

  // 2. Business Corrections
  `CREATE TABLE IF NOT EXISTS business_corrections (
    id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL,
    business_name TEXT NOT NULL,
    requester_name TEXT NOT NULL,
    requester_email TEXT NOT NULL,
    request_type TEXT NOT NULL CHECK(request_type IN ('update', 'ownership_claim', 'removal', 'report')),
    details TEXT NOT NULL,
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'resolved', 'dismissed')),
    created_at TEXT DEFAULT (datetime('now')),
    resolved_at TEXT,
    FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE
  )`,

  `CREATE INDEX IF NOT EXISTS idx_business_corrections_status ON business_corrections (status, created_at DESC)`,

  // 2B. Business Hypes (1 per IP per business)
  `CREATE TABLE IF NOT EXISTS business_hypes (
    business_id TEXT NOT NULL,
    ip_hash TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    PRIMARY KEY (business_id, ip_hash)
  )`,

  // 3. Contact Submissions
  `CREATE TABLE IF NOT EXISTS contact_submissions (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    consent_given INTEGER NOT NULL CHECK(consent_given = 1),
    ip_hash TEXT,
    status TEXT DEFAULT 'unread',
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`,

  `CREATE INDEX IF NOT EXISTS idx_contact_submissions_status_date ON contact_submissions (status, created_at DESC)`,

  // 4. Volunteer Applications
  `CREATE TABLE IF NOT EXISTS volunteer_applications (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    preferred_name TEXT,
    pronouns TEXT,
    legal_name TEXT,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    city TEXT NOT NULL,
    availability TEXT,
    roles_of_interest TEXT NOT NULL,
    skills_experience TEXT,
    lived_experience TEXT,
    consent_given INTEGER NOT NULL CHECK(consent_given = 1),
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'contacted', 'oriented', 'active', 'inactive')),
    created_at TEXT DEFAULT (datetime('now'))
  )`,

  `CREATE INDEX IF NOT EXISTS idx_volunteer_applications_status_date ON volunteer_applications (status, created_at DESC)`,

  // 5. Training Bookings (P.R.I.D.E.)
  `CREATE TABLE IF NOT EXISTS training_bookings (
    id TEXT PRIMARY KEY,
    organization_name TEXT NOT NULL,
    organization_type TEXT,
    contact_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    course_id TEXT NOT NULL,
    course_title TEXT NOT NULL,
    preferred_format TEXT NOT NULL CHECK(preferred_format IN ('in-person', 'virtual', 'hybrid')),
    estimated_attendees INTEGER NOT NULL,
    preferred_date TEXT,
    alternative_date TEXT,
    goals_and_notes TEXT,
    status TEXT DEFAULT 'inquiry_received' CHECK(status IN ('inquiry_received', 'proposal_sent', 'confirmed', 'completed', 'cancelled')),
    created_at TEXT DEFAULT (datetime('now'))
  )`,

  `CREATE INDEX IF NOT EXISTS idx_training_bookings_status_date ON training_bookings (status, created_at DESC)`,

  // 6. Accessibility Barrier Reports
  `CREATE TABLE IF NOT EXISTS accessibility_feedback (
    id TEXT PRIMARY KEY,
    page_url TEXT NOT NULL,
    barrier_description TEXT NOT NULL,
    assistive_tech TEXT,
    contact_name TEXT,
    contact_email TEXT,
    status TEXT DEFAULT 'open' CHECK(status IN ('open', 'under_review', 'remediated', 'closed')),
    remediation_notes TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    remediated_at TEXT
  )`,

  `CREATE INDEX IF NOT EXISTS idx_a11y_feedback_status_date ON accessibility_feedback (status, created_at DESC)`,

  // 7. Newsletter Subscribers
  `CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    source TEXT DEFAULT 'website_footer',
    consent_timestamp TEXT DEFAULT (datetime('now')),
    is_active INTEGER DEFAULT 1,
    unsubscribed_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`,

  `CREATE INDEX IF NOT EXISTS idx_subscribers_active ON newsletter_subscribers (is_active, created_at DESC)`,

  // 8. Event RSVPs
  `CREATE TABLE IF NOT EXISTS event_rsvps (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL,
    event_title TEXT NOT NULL,
    attendee_name TEXT NOT NULL,
    attendee_email TEXT NOT NULL,
    attendee_count INTEGER DEFAULT 1,
    accessibility_accommodations TEXT,
    status TEXT DEFAULT 'confirmed' CHECK(status IN ('confirmed', 'cancelled', 'waitlisted')),
    created_at TEXT DEFAULT (datetime('now'))
  )`,

  `CREATE INDEX IF NOT EXISTS idx_event_rsvps_event_status ON event_rsvps (event_id, status)`,

  // 9. Donation Appreciation Cards
  `CREATE TABLE IF NOT EXISTS donation_appreciation_cards (
    id TEXT PRIMARY KEY,
    card_token TEXT NOT NULL UNIQUE,
    token_hash TEXT,
    payment_reference TEXT NOT NULL UNIQUE,
    tier TEXT NOT NULL CHECK(tier IN ('community_ally', 'pride_advocate', 'rainbow_champion', 'visionary_benefactor')),
    tier_name TEXT NOT NULL,
    amount_cents INTEGER NOT NULL,
    donor_display_name TEXT NOT NULL,
    donor_email_hash TEXT,
    recipient_email TEXT,
    is_anonymous INTEGER DEFAULT 0,
    is_opened INTEGER DEFAULT 0,
    opened_at TEXT,
    impact_message TEXT NOT NULL,
    frequency TEXT DEFAULT 'one-time',
    status TEXT DEFAULT 'active' CHECK(status IN (
      'pending_payment', 
      'pending_verification', 
      'active', 
      'manual_review', 
      'manual_hold', 
      'revoked_refunded', 
      'revoked_disputed', 
      'revoked_admin'
    )),
    revoked_at TEXT,
    revocation_reason TEXT,
    admin_notes TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`,

  `CREATE INDEX IF NOT EXISTS idx_cards_token ON donation_appreciation_cards (card_token)`,
  `CREATE INDEX IF NOT EXISTS idx_cards_token_hash ON donation_appreciation_cards (token_hash)`,
  `CREATE INDEX IF NOT EXISTS idx_cards_status ON donation_appreciation_cards (status)`,
  `CREATE INDEX IF NOT EXISTS idx_cards_payment_ref ON donation_appreciation_cards (payment_reference)`,
  `CREATE INDEX IF NOT EXISTS idx_cards_tier_created ON donation_appreciation_cards (tier, created_at DESC)`,

  // 10. Webhook Events (Idempotency)
  `CREATE TABLE IF NOT EXISTS webhook_events (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL UNIQUE,
    event_type TEXT NOT NULL,
    payload_hash TEXT,
    status TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )`,

  `CREATE INDEX IF NOT EXISTS idx_webhook_events_id ON webhook_events (event_id)`,

  // 11. Admin Users & RBAC
  `CREATE TABLE IF NOT EXISTS admin_users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'editor', 'approver', 'read_only')),
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    mfa_enabled INTEGER DEFAULT 0,
    mfa_secret TEXT,
    is_active INTEGER DEFAULT 1,
    token_version INTEGER DEFAULT 1,
    must_change_password INTEGER DEFAULT 0,
    password_updated_at TEXT,
    last_totp_step INTEGER DEFAULT 0,
    allowed_sections TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    last_login_at TEXT
  )`,

  `CREATE INDEX IF NOT EXISTS idx_admin_users_email ON admin_users (email)`,
  `CREATE INDEX IF NOT EXISTS idx_admin_users_role ON admin_users (role, is_active)`,

  // 11b. Persistent Edge Rate Limiting, Session Revocation & 2FA Anti-Replay Tables
  `CREATE TABLE IF NOT EXISTS admin_rate_limits (
    key TEXT PRIMARY KEY,
    count INTEGER DEFAULT 0,
    first_attempt INTEGER NOT NULL,
    locked_until INTEGER
  )`,

  `CREATE TABLE IF NOT EXISTS admin_revoked_tokens (
    jti TEXT PRIMARY KEY,
    user_id TEXT,
    expires_at INTEGER NOT NULL,
    revoked_at TEXT DEFAULT (datetime('now'))
  )`,

  `CREATE INDEX IF NOT EXISTS idx_admin_revoked_exp ON admin_revoked_tokens (expires_at)`,

  `CREATE TABLE IF NOT EXISTS admin_used_temp_tokens (
    jti TEXT PRIMARY KEY,
    attempts INTEGER DEFAULT 0,
    consumed INTEGER DEFAULT 0,
    expires_at INTEGER NOT NULL
  )`,

  `CREATE INDEX IF NOT EXISTS idx_admin_temp_exp ON admin_used_temp_tokens (expires_at)`,

  `CREATE TABLE IF NOT EXISTS admin_email_otps (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    otp_code TEXT,
    otp_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    attempts INTEGER DEFAULT 0,
    consumed INTEGER DEFAULT 0,
    expires_at INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )`,

  `CREATE INDEX IF NOT EXISTS idx_admin_email_otps_email ON admin_email_otps (email, consumed)`,

  // 12. Admin Audit Logs
  `CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    user_email TEXT NOT NULL,
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT,
    details TEXT,
    ip_address TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY(user_id) REFERENCES admin_users(id) ON DELETE SET NULL
  )`,

  `CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created ON admin_audit_logs (created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_action ON admin_audit_logs (action, target_type)`,

  // 13. Donation Intents (Pre-Checkout Matching)
  `CREATE TABLE IF NOT EXISTS donation_intents (
    id TEXT PRIMARY KEY,
    intent_token TEXT NOT NULL UNIQUE,
    token_hash TEXT,
    donor_name TEXT,
    donor_email TEXT NOT NULL,
    donor_email_hash TEXT,
    expected_amount_cents INTEGER,
    amount_cents INTEGER,
    tier TEXT,
    frequency TEXT DEFAULT 'one-time',
    campaign TEXT DEFAULT 'diversity-collective-general-fund',
    is_anonymous INTEGER DEFAULT 0,
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'matched', 'expired', 'manual_review', 'cancelled')),
    matched_payment_reference TEXT UNIQUE,
    card_token TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    expires_at TEXT
  )`,

  `CREATE INDEX IF NOT EXISTS idx_intents_email_status ON donation_intents (donor_email, status, created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_intents_token ON donation_intents (intent_token)`,
  `CREATE INDEX IF NOT EXISTS idx_intents_matched_ref ON donation_intents (matched_payment_reference)`,

  // 14. Donation Reconciliations Queue
  `CREATE TABLE IF NOT EXISTS donation_reconciliations (
    id TEXT PRIMARY KEY,
    payment_reference TEXT NOT NULL UNIQUE,
    donor_name TEXT,
    donor_email TEXT,
    amount_cents INTEGER NOT NULL,
    currency TEXT DEFAULT 'usd',
    payment_status TEXT NOT NULL,
    refund_status TEXT,
    dispute_status TEXT,
    reconciliation_type TEXT NOT NULL CHECK(reconciliation_type IN (
      'unmatched_direct_donor', 
      'ambiguous_match', 
      'refund_detected', 
      'dispute_detected', 
      'manual_request'
    )),
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected', 'resolved', 'dismissed')),
    assigned_intent_id TEXT,
    assigned_card_id TEXT,
    raw_payload TEXT,
    admin_notes TEXT,
    reviewed_by TEXT,
    reviewed_at TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY(assigned_intent_id) REFERENCES donation_intents(id) ON DELETE SET NULL
  )`,

  `CREATE INDEX IF NOT EXISTS idx_reconciliations_status ON donation_reconciliations (status, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_reconciliations_payment_ref ON donation_reconciliations (payment_reference)`,

  // 15. Reconciliation Sync State Watermark
  `CREATE TABLE IF NOT EXISTS reconciliation_sync_state (
    id TEXT PRIMARY KEY,
    last_sync_timestamp TEXT NOT NULL,
    last_cursor TEXT,
    sync_count INTEGER DEFAULT 0,
    last_error TEXT,
    updated_at TEXT DEFAULT (datetime('now'))
  )`,

  // 16. Community Gallery Photos (GitHub + jsDelivr Multi-CDN)
  `CREATE TABLE IF NOT EXISTS gallery_photos (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    year TEXT,
    image_url TEXT NOT NULL,
    cdn_url TEXT NOT NULL,
    github_path TEXT,
    github_sha TEXT,
    description TEXT,
    quote TEXT,
    featured INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  )`,

  `CREATE INDEX IF NOT EXISTS idx_gallery_category ON gallery_photos (category, year)`,
  `CREATE INDEX IF NOT EXISTS idx_gallery_featured ON gallery_photos (featured, created_at DESC)`,

  // 17. Live Authoritative Site State (Hero Design, Layout, Global Theme & CMS Overrides)
  `CREATE TABLE IF NOT EXISTS site_state (
    state_key TEXT PRIMARY KEY,
    payload_json TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1,
    updated_by TEXT,
    updated_at TEXT DEFAULT (datetime('now'))
  )`,

  // 18. Voicemail Messages (MediaRecorder Audio via Cloudflare R2 / Turso)
  `CREATE TABLE IF NOT EXISTS voicemails (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT,
    duration_seconds INTEGER DEFAULT 0,
    r2_key TEXT NOT NULL,
    audio_mime_type TEXT DEFAULT 'audio/webm',
    file_size_bytes INTEGER DEFAULT 0,
    audio_data TEXT,
    status TEXT DEFAULT 'new' CHECK(status IN ('new', 'reviewed', 'responded')),
    admin_notes TEXT,
    ip_hash TEXT,
    user_agent TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    reviewed_at TEXT,
    responded_at TEXT
  )`,

  `CREATE INDEX IF NOT EXISTS idx_voicemails_status_date ON voicemails (status, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_voicemails_created_at ON voicemails (created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS voicemail_parts (
    part_key TEXT PRIMARY KEY,
    voicemail_id TEXT NOT NULL,
    part_idx INTEGER NOT NULL,
    part_data TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_voicemail_parts_voicemail_id ON voicemail_parts (voicemail_id, part_idx)`,

  // 19. Podcasts & Media Content Suggestions
  `CREATE TABLE IF NOT EXISTS media_suggestions (
    id TEXT PRIMARY KEY,
    name TEXT,
    email TEXT,
    category TEXT DEFAULT 'Podcast Episode',
    topic TEXT NOT NULL,
    description TEXT,
    guest_recommendation TEXT,
    link_url TEXT,
    status TEXT DEFAULT 'new' CHECK(status IN ('new', 'reviewed', 'scheduled', 'archived')),
    admin_notes TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  )`,

  `CREATE INDEX IF NOT EXISTS idx_media_suggestions_status_date ON media_suggestions (status, created_at DESC)`,

  // 17. Community Group Joins & Members
  `CREATE TABLE IF NOT EXISTS community_group_joins (
    id TEXT PRIMARY KEY,
    group_slug TEXT NOT NULL,
    group_name TEXT NOT NULL,
    name TEXT NOT NULL,
    preferred_name TEXT,
    email TEXT NOT NULL,
    pronouns TEXT,
    accessibility_notes TEXT,
    email_consent INTEGER DEFAULT 0,
    email_consent_timestamp TEXT,
    unsubscribe_token TEXT UNIQUE,
    is_unsubscribed INTEGER DEFAULT 0,
    unsubscribed_at TEXT,
    status TEXT DEFAULT 'submitted' CHECK(status IN ('submitted', 'active', 'inactive', 'archived')),
    admin_notes TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  )`,

  `CREATE INDEX IF NOT EXISTS idx_group_joins_slug_status ON community_group_joins (group_slug, status, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_group_joins_email ON community_group_joins (email)`,
  `CREATE INDEX IF NOT EXISTS idx_group_joins_unsub_token ON community_group_joins (unsubscribe_token)`,

  // 18. Community Group Broadcasts Log
  `CREATE TABLE IF NOT EXISTS community_group_broadcasts (
    id TEXT PRIMARY KEY,
    group_slug TEXT NOT NULL,
    group_name TEXT NOT NULL,
    subject TEXT NOT NULL,
    content TEXT NOT NULL,
    sent_by_email TEXT NOT NULL,
    recipient_count INTEGER DEFAULT 0,
    delivery_status TEXT DEFAULT 'sent' CHECK(delivery_status IN ('sent', 'partial', 'failed')),
    idempotency_key TEXT UNIQUE,
    sent_at TEXT DEFAULT (datetime('now'))
  )`,

  `CREATE INDEX IF NOT EXISTS idx_group_broadcasts_slug_date ON community_group_broadcasts (group_slug, sent_at DESC)`,

  // 19. Community Exchange (Independent Notice & Mutual Support Board)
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

export const INITIAL_SEEDS = [
  // Seed Zeffy Poller Watermark
  {
    sql: `INSERT OR IGNORE INTO reconciliation_sync_state (id, last_sync_timestamp, sync_count)
          VALUES ('zeffy_poller', datetime('now', '-7 days'), 0)`,
    args: []
  },

  // Seed Baseline Admin Accounts ONLY if absent (never overwrite existing customized accounts)
  {
    sql: `DELETE FROM admin_users WHERE email IN ('moderator@diversitycollective.org', 'editor@diversitycollective.org', 'board-observer@diversitycollective.org')`,
    args: []
  },
  {
    sql: `UPDATE admin_users SET name = 'Admin (DCVC)' WHERE id = 'adm-1' AND name = 'Tess Allen (Executive Director)'`,
    args: []
  },
  {
    sql: `INSERT OR IGNORE INTO admin_users (id, email, name, role, password_hash, salt, is_active, must_change_password, token_version)
          VALUES 
          ('adm-1', 'admin@diversitycollective.org', 'Admin (DCVC)', 'admin', '7b50f4cc95a9d7b234780c529e9f5c330da5a3ca8114eafb003ccd47c11e4dd5', 'dcvc_salt_2026', 1, 1, 1),
          ('adm-celia', 'celia@diversitycollective.org', 'Celia Sandhya Daniels', 'admin', 'sso-only-auth0-required', 'sso_salt_celia_2026', 1, 0, 1),
          ('adm-steve', 'steve@diversitycollective.org', 'Steve Somann', 'admin', 'sso-only-auth0-required', 'sso_salt_steve_2026', 1, 0, 1)`,
    args: []
  },

  // Seed Approved Business Directory Samples
  {
    sql: `INSERT OR REPLACE INTO businesses 
          (id, slug, name, category, description, address, city, zip, phone, email, website, logo_url, cover_url, is_featured, is_verified, status, affirming_pledge_signed_at)
          VALUES 
          ('biz-1', 'beacon-coffee-company', 'Beacon Coffee Company', 'Dining & Coffee', 'Artisanal, sustainably sourced specialty coffee roastery and welcoming community gathering spot with all-gender facilities and inclusive staff training.', '5777 Valentine Rd, Ventura, CA 93003', 'Ventura', '93003', '(805) 248-7054', 'hello@beaconcoffee.com', 'https://beaconcoffee.com', 'https://cdn.jsdelivr.net/gh/diversity-collective/diversity-collectives-v1@main/public/images/directory/beacon-coffee-logo.png', 'https://cdn.jsdelivr.net/gh/diversity-collective/diversity-collectives-v1@main/public/images/directory/beacon-coffee-cover.jpg', 1, 1, 'approved', '2024-01-15T10:00:00Z'),
          ('biz-2', 'coastal-pride-counseling', 'Coastal Pride Counseling & Wellness', 'Health & Wellness', 'Trauma-informed, gender-affirming psychotherapy and mental health counseling specializing in LGBTQ+ youth, gender transitions, and couples therapy.', '1070 E Front St, Suite 200, Ventura, CA 93001', 'Ventura', '93001', '(805) 555-0144', 'care@coastalpridecounseling.com', 'https://example.com/coastal-pride', 'https://cdn.jsdelivr.net/gh/diversity-collective/diversity-collectives-v1@main/public/images/directory/coastal-pride-logo.png', 'https://cdn.jsdelivr.net/gh/diversity-collective/diversity-collectives-v1@main/public/images/directory/coastal-pride-cover.jpg', 1, 1, 'approved', '2024-01-20T14:30:00Z'),
          ('biz-3', 'channel-islands-law-group', 'Channel Islands Inclusive Law Group', 'Legal & Financial', 'Full-service legal practice focusing on California legal name and gender-marker changes, estate planning for non-traditional families, and workplace advocacy.', '300 E Esplanade Dr, Suite 900, Oxnard, CA 93036', 'Oxnard', '93036', '(805) 555-0182', 'info@cilawgroup.example', 'https://example.com/cilaw', 'https://cdn.jsdelivr.net/gh/diversity-collective/diversity-collectives-v1@main/public/images/directory/ci-law-logo.png', 'https://cdn.jsdelivr.net/gh/diversity-collective/diversity-collectives-v1@main/public/images/directory/ci-law-cover.jpg', 0, 1, 'approved', '2024-02-01T09:15:00Z'),
          ('biz-4', 'ojai-valley-botanicals', 'Ojai Valley Botanicals & Tea Lounge', 'Retail & Gifts', 'Queer-owned organic herbal dispensary, local artwork gallery, and safe community space hosting queer book clubs and acoustic open mics.', '214 E Ojai Ave, Ojai, CA 93023', 'Ojai', '93023', '(805) 555-0199', 'herbs@ojaibotanicals.example', 'https://example.com/ojai-botanicals', 'https://cdn.jsdelivr.net/gh/diversity-collective/diversity-collectives-v1@main/public/images/directory/ojai-botanicals-logo.png', 'https://cdn.jsdelivr.net/gh/diversity-collective/diversity-collectives-v1@main/public/images/directory/ojai-botanicals-cover.jpg', 1, 1, 'approved', '2024-02-10T16:00:00Z'),
          ('biz-5', 'conejo-valley-fitness-collective', 'Conejo Valley Fitness Collective', 'Fitness & Recreation', 'Body-neutral, trans-inclusive functional movement studio with private changing suites, gender-neutral showers, and certified affirming personal trainers.', '145 E Thousand Oaks Blvd, Thousand Oaks, CA 91360', 'Thousand Oaks', '91360', '(805) 555-0123', 'train@conejofitness.example', 'https://example.com/conejofitness', 'https://cdn.jsdelivr.net/gh/diversity-collective/diversity-collectives-v1@main/public/images/directory/conejo-fitness-logo.png', 'https://cdn.jsdelivr.net/gh/diversity-collective/diversity-collectives-v1@main/public/images/directory/conejo-fitness-cover.jpg', 0, 1, 'approved', '2024-02-15T11:45:00Z'),
          ('biz-6', 'pacific-view-design-studio', 'Pacific View Creative & Web Studio', 'Professional Services', 'Full-stack digital design, web accessibility auditing, and brand strategy studio partnering with non-profits, progressive campaigns, and queer creators.', '4001 Mission Oaks Blvd, Camarillo, CA 93012', 'Camarillo', '93012', '(805) 555-0167', 'create@pacificview.example', 'https://example.com/pacificview', 'https://cdn.jsdelivr.net/gh/diversity-collective/diversity-collectives-v1@main/public/images/directory/pacific-view-logo.png', 'https://cdn.jsdelivr.net/gh/diversity-collective/diversity-collectives-v1@main/public/images/directory/pacific-view-cover.jpg', 1, 1, 'approved', '2024-02-20T13:00:00Z')`,
    args: []
  },

  // Seed Baseline Gallery Photos with jsDelivr Multi-CDN URLs
  {
    sql: `INSERT OR REPLACE INTO gallery_photos 
          (id, title, category, year, image_url, cdn_url, github_path, description, quote, featured)
          VALUES 
          ('gal-1', 'Ventura County Pride Coastline Gathering', 'Festivals & Pride', '2026', '/images/community-gathering.jpg', '/images/community-gathering.jpg', 'public/images/community-gathering.jpg', 'Community members uniting on the Ventura Promenade for celebration, music, and solidarity.', 'A coastline illuminated in rainbows, proving love is louder than hate.', 1),
          ('gal-2', 'Rainbow Umbrella Youth Peer Circle', 'Youth & Safe Harbor', '2026', '/images/youth-umbrella.jpg', '/images/youth-umbrella.jpg', 'public/images/youth-umbrella.jpg', 'Weekly youth peer support circle exploring creative art and self-expression in a trauma-informed safe harbor.', 'Creating an unconditional safe harbor where every young person is celebrated.', 1),
          ('gal-3', 'First Countywide Youth Pride Prom', 'Youth & Safe Harbor', '2023', '/images/pride-prom.jpeg', '/images/pride-prom.jpeg', 'public/images/pride-prom.jpeg', 'Hundreds of LGBTQ+ high schoolers across all 10 county cities dancing freely without judgment.', 'The magical, affirming night we all deserved in high school.', 1),
          ('gal-4', 'Dedicated Community Volunteers & Mutual Aid', 'Volunteers & Action', '2026', '/images/volunteers.jpg', '/images/volunteers.jpg', 'public/images/volunteers.jpg', 'Passionate community members packing SHINE With Me safer-sex and hygiene kits at our outreach pavilion.', 'Grassroots mutual aid powered by over 300 passionate volunteers each year.', 1),
          ('gal-5', 'Community Resource Center Flagship Center', 'Center & Community', '2026', '/images/crc-building.jpg', '/images/crc-building.jpg', 'public/images/crc-building.jpg', 'Our physical center at 2471 Portola Road, Suite 100 in Ventura, CA.', 'A permanent front door for affirming care, education, and belonging.', 1),
          ('gal-6', 'Diversity SHINES Health Testing Clinic', 'Health & Wellness', '2026', '/images/shines-screening.jpg', '/images/shines-screening.jpg', 'public/images/shines-screening.jpg', 'State-certified counselors administering free, confidential rapid HIV and STI screenings.', '15-minute rapid results with zero judgment and zero cost.', 1),
          ('gal-7', 'Pacific Coastline Sunset Solidarity Gathering', 'Festivals & Pride', '2025', '/images/ventura-coast.jpg', '/images/ventura-coast.jpg', 'public/images/ventura-coast.jpg', 'Sunset community connection gathering on the Ventura shore reflecting on a decade of progress.', 'Where our Pacific horizon meets our enduring community resilience.', 1),
          ('gal-8', 'Little Unicorns Family & Youth Circle', 'Kids & Families', '2026', '/images/little-unicorns.png', '/images/little-unicorns.png', 'public/images/little-unicorns.png', 'Monthly gentle gatherings for pre-teens ages 9–13, parents, caregivers, and affirming allies.', 'Empowering affirming families and building confidence from the very start.', 1)`,
    args: []
  }
];

/**
 * Execute all schema migrations and baseline seeds
 */
export async function runAllMigrations(db) {
  if (!db) {
    throw new Error('Database client is not configured.');
  }

  const results = {
    executedStatements: 0,
    seedsApplied: 0,
    errors: [],
    tables: []
  };

  // Convert schema statements into executable objects
  const ddlStatements = SCHEMA_STATEMENTS
    .map(s => s.trim())
    .filter(Boolean)
    .map(sql => ({ sql, args: [] }));

  // Execute DDL statements in small batches (5 per batch) to respect subrequest limits
  // and prevent pipeline timeouts while grouping operations
  const CHUNK_SIZE = 5;
  for (let i = 0; i < ddlStatements.length; i += CHUNK_SIZE) {
    const chunk = ddlStatements.slice(i, i + CHUNK_SIZE);
    try {
      if (typeof db.batch === 'function') {
        await db.batch(chunk, 'deferred');
        results.executedStatements += chunk.length;
      } else {
        for (const item of chunk) {
          await db.execute(item);
          results.executedStatements++;
        }
      }
    } catch (err) {
      console.error(`Batch migration error on chunk starting at #${i + 1}:`, err.message);
      // Fallback: try individual statements in this chunk to identify specific failure
      for (let j = 0; j < chunk.length; j++) {
        try {
          await db.execute(chunk[j]);
          results.executedStatements++;
        } catch (singleErr) {
          results.errors.push({ statementIndex: i + j + 1, error: singleErr.message });
        }
      }
    }
  }

  // Idempotent column upgrades for existing admin_users and donation_intents tables
  const alterStatements = [
    `ALTER TABLE admin_users ADD COLUMN token_version INTEGER DEFAULT 1`,
    `ALTER TABLE admin_users ADD COLUMN must_change_password INTEGER DEFAULT 0`,
    `ALTER TABLE admin_users ADD COLUMN password_updated_at TEXT`,
    `ALTER TABLE admin_users ADD COLUMN last_totp_step INTEGER DEFAULT 0`,
    `ALTER TABLE donation_intents ADD COLUMN token_hash TEXT`,
    `ALTER TABLE donation_intents ADD COLUMN amount_cents INTEGER DEFAULT 0`,
    `ALTER TABLE donation_intents ADD COLUMN expected_amount_cents INTEGER DEFAULT 0`,
    `ALTER TABLE donation_intents ADD COLUMN tier TEXT DEFAULT 'community_ally'`,
    `ALTER TABLE donation_intents ADD COLUMN is_anonymous INTEGER DEFAULT 0`,
    `ALTER TABLE donation_intents ADD COLUMN matched_payment_reference TEXT`,
    `ALTER TABLE donation_intents ADD COLUMN card_token TEXT`,
    `ALTER TABLE donation_intents ADD COLUMN completed_at TEXT`,
    `ALTER TABLE donation_appreciation_cards ADD COLUMN token_hash TEXT`,
    `ALTER TABLE donation_appreciation_cards ADD COLUMN donor_email_hash TEXT`,
    `ALTER TABLE businesses ADD COLUMN rating_sum REAL DEFAULT 0`,
    `ALTER TABLE businesses ADD COLUMN rating_count INTEGER DEFAULT 0`,
    `ALTER TABLE businesses ADD COLUMN rating REAL DEFAULT 0`,
    `ALTER TABLE businesses ADD COLUMN hypes INTEGER DEFAULT 0`,
    `ALTER TABLE businesses ADD COLUMN is_lgbtq_owned INTEGER DEFAULT 0`
  ];
  for (const sql of alterStatements) {
    try {
      await db.execute({ sql, args: [] });
      results.executedStatements++;
    } catch {
      // Column already exists on migrated databases
    }
  }

  // Migrate contact_submissions to drop restrictive status CHECK constraint (allows 'approved', 'rejected', etc.)
  await ensureContactSubmissionsFlexibleStatus(db);

  // Backfill historical community joins from contact_submissions (consent strictly 0)
  try {
    await db.execute({
      sql: `INSERT OR IGNORE INTO community_group_joins (id, group_slug, group_name, name, email, accessibility_notes, email_consent, unsubscribe_token, status, created_at)
            SELECT 
              id,
              'general',
              REPLACE(REPLACE(subject, '[COMMUNITY_JOIN] ', ''), 'Join Circle: ', ''),
              name,
              email,
              message,
              0,
              lower(hex(randomblob(16))),
              'submitted',
              created_at
            FROM contact_submissions
            WHERE subject LIKE '%[COMMUNITY_JOIN]%' OR subject LIKE '%Join Circle%'`,
      args: []
    });
  } catch {
    // Ignore if table not ready or already populated
  }

  // Run Baseline Seeds
  for (let s = 0; s < INITIAL_SEEDS.length; s++) {
    const seed = INITIAL_SEEDS[s];
    try {
      await db.execute({ sql: seed.sql, args: seed.args || [] });
      results.seedsApplied++;
    } catch (err) {
      console.warn(`Seed statement #${s + 1} skipped or error:`, err.message);
    }
  }

  // Fetch list of all active tables
  try {
    const tableRes = await db.execute({
      sql: `SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name;`,
      args: []
    });
    results.tables = (tableRes.rows || []).map(r => r.name || r[0]);
  } catch (err) {
    console.error('Failed to list tables after migration:', err);
  }

  return results;
}

export async function ensureContactSubmissionsFlexibleStatus(db) {
  if (!db) return false;
  try {
    const schemaRes = await db.execute({
      sql: `SELECT sql FROM sqlite_master WHERE type='table' AND name='contact_submissions' LIMIT 1`,
      args: []
    });
    const tableSql = String(schemaRes?.rows?.[0]?.sql || schemaRes?.rows?.[0]?.[0] || '');
    if (!/CHECK\s*\(\s*status\s+IN/i.test(tableSql)) {
      return false;
    }

    const statements = [
      {
        sql: `CREATE TABLE IF NOT EXISTS contact_submissions_v2 (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          phone TEXT,
          subject TEXT NOT NULL,
          message TEXT NOT NULL,
          consent_given INTEGER NOT NULL CHECK(consent_given = 1),
          ip_hash TEXT,
          status TEXT DEFAULT 'unread',
          notes TEXT,
          created_at TEXT DEFAULT (datetime('now'))
        )`,
        args: []
      },
      {
        sql: `INSERT OR IGNORE INTO contact_submissions_v2 (id, name, email, phone, subject, message, consent_given, ip_hash, status, notes, created_at)
              SELECT id, name, email, phone, subject, message, consent_given, ip_hash, status, notes, created_at FROM contact_submissions`,
        args: []
      },
      { sql: `DROP TABLE contact_submissions`, args: [] },
      { sql: `ALTER TABLE contact_submissions_v2 RENAME TO contact_submissions`, args: [] },
      { sql: `CREATE INDEX IF NOT EXISTS idx_contact_submissions_status_date ON contact_submissions (status, created_at DESC)`, args: [] },
      { sql: `CREATE INDEX IF NOT EXISTS idx_contact_submissions_created ON contact_submissions (created_at DESC)`, args: [] }
    ];

    if (typeof db.batch === 'function') {
      await db.batch(statements, 'write');
    } else {
      for (const stmt of statements) {
        await db.execute(stmt);
      }
    }
    return true;
  } catch (err) {
    console.warn('[SchemaMigration] contact_submissions status migration notice:', err?.message || err);
    return false;
  }
}
