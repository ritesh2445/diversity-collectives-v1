import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const repoRoot = path.resolve(process.cwd());
const readRepoFile = (relPath) => fs.readFileSync(path.join(repoRoot, relPath), 'utf8');

function createSqliteAdapter() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  return {
    sqlite,
    async execute(stmtOrSql) {
      const sql = typeof stmtOrSql === 'string' ? stmtOrSql : stmtOrSql.sql;
      const args = typeof stmtOrSql === 'string' ? [] : (stmtOrSql.args || []);
      const trimmed = String(sql || '').trim();
      const upper = trimmed.toUpperCase();
      if (upper.startsWith('SELECT') || upper.startsWith('WITH') || upper.startsWith('PRAGMA')) {
        const stmt = sqlite.prepare(trimmed);
        const rows = stmt.all(...args);
        return { rows };
      }
      const stmt = sqlite.prepare(trimmed);
      stmt.run(...args);
      return { rows: [] };
    }
  };
}

test('Community Exchange shared constants cover Post Types, Categories, and Contact Methods', async () => {
  const {
    COMMUNITY_EXCHANGE_POST_TYPES,
    COMMUNITY_EXCHANGE_CATEGORIES,
    COMMUNITY_EXCHANGE_CONTACT_METHODS,
    buildExchangeCategoriesList,
    getExchangePostTypeMeta,
    getExchangeContactMethodMeta
  } = await import('../src/utils/communityExchange.js');

  assert.deepEqual(
    COMMUNITY_EXCHANGE_POST_TYPES.map((t) => t.label),
    ['I Need Help', 'I Can Help', 'Community Notice']
  );
  assert.ok(COMMUNITY_EXCHANGE_CATEGORIES.includes('Housing & Roommates'));
  assert.ok(COMMUNITY_EXCHANGE_CATEGORIES.includes('Jobs & Career Opportunities'));
  assert.ok(COMMUNITY_EXCHANGE_CONTACT_METHODS.length >= 3);

  const mergedCats = buildExchangeCategoriesList(
    [{ category: 'housing & roommates' }, { category: 'Transportation & Rides' }],
    { includeAll: true }
  );
  assert.equal(mergedCats[0], 'All');
  assert.ok(mergedCats.includes('Transportation & Rides'));
  assert.equal(
    mergedCats.filter((c) => c.toLowerCase() === 'housing & roommates').length,
    1,
    'Duplicate categories must be deduplicated case-insensitively'
  );

  assert.equal(getExchangePostTypeMeta('need_help').label, 'I Need Help');
  assert.equal(getExchangePostTypeMeta('can_help').label, 'I Can Help');
  assert.equal(getExchangeContactMethodMeta('email_relay').id, 'email_relay');
});

test('Community Exchange Turso SQL lifecycle enforces moderation approval, privacy redaction, filtering, responses, and deletion', async () => {
  const db = createSqliteAdapter();
  const {
    ensureCommunityExchangeSchema,
    createExchangePost,
    listPublicExchangePosts,
    getPublicExchangePost,
    listAdminExchangePosts,
    moderateExchangePost,
    updateExchangePost,
    recordExchangeResponse,
    listExchangePostResponses,
    deleteExchangePost
  } = await import('../worker/src/communityExchangeService.js');

  await ensureCommunityExchangeSchema(db);

  // Reject unsafe SVG image payload (XSS vector)
  const svgAttempt = await createExchangePost(db, {
    title: 'SVG Security Test',
    description: 'Attempting SVG data URI upload which must be rejected cleanly.',
    category: 'Community Announcements',
    postType: 'notice',
    authorName: 'Tester',
    contactEmail: 'tester@example.org',
    imageUrl: 'data:image/svg+xml;base64,PHN2Zz48c2NyaXB0PmFsZXJ0KDEpPC9zY3JpcHQ+PC9zdmc+'
  });
  assert.ok(svgAttempt.error, 'SVG image uploads must be rejected');

  // 1. Create public submission with valid tiny PNG (stored in media_assets, served at /api/media/exchange-*)
  const tinyPngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  const created = await createExchangePost(
    db,
    {
      title: 'Looking for LGBTQ+ Affirming Roommate in Ventura',
      description: 'Friendly 2BR apartment near Midtown Ventura available starting next month. Utilities split evenly.',
      category: 'Housing & Roommates',
      postType: 'need_help',
      location: 'Midtown Ventura, CA',
      imageUrl: `data:image/png;base64,${tinyPngBase64}`,
      authorName: 'Jordan R.',
      preferredContactMethod: 'email_relay',
      contactEmail: 'secret.jordan@example.org',
      contactPhone: '(805) 555-9999',
      contactNotes: 'Available weekday evenings after 5pm'
    },
    { status: 'pending' }
  );

  assert.ok(created.id && created.slug, 'Submitted post returns ID and slug');
  assert.equal(created.post.status, 'pending');
  assert.match(created.post.imageUrl, /^\/api\/media\/exchange-/);

  // 2. Pending posts MUST NOT be exposed on public list or detail endpoints
  const beforeApproveList = await listPublicExchangePosts(db);
  assert.equal(beforeApproveList.posts.length, 0, 'Pending submissions must not appear publicly before approval');
  const beforeApproveDetail = await getPublicExchangePost(db, created.slug);
  assert.equal(beforeApproveDetail, null, 'Pending post detail must return null publicly');

  // 3. Admin sees pending post with private contact metadata
  const adminPending = await listAdminExchangePosts(db, { status: 'pending' });
  assert.equal(adminPending.counts.pending, 1);
  assert.equal(adminPending.posts[0].contactEmail, 'secret.jordan@example.org');
  assert.equal(adminPending.posts[0].contactPhone, '(805) 555-9999');

  // 4. Approve post -> becomes visible publicly WITHOUT exposing private email or phone
  const modRes = await moderateExchangePost(db, created.id, {
    status: 'approved',
    adminNotes: 'Verified community posting',
    reviewedBy: 'admin@diversitycollective.org'
  });
  assert.equal(modRes.post.status, 'approved');

  const publicList = await listPublicExchangePosts(db, { category: 'Housing & Roommates', q: 'Midtown' });
  assert.equal(publicList.posts.length, 1);
  const publicDetail = await getPublicExchangePost(db, created.slug);
  assert.ok(publicDetail, 'Approved post must resolve by slug');
  assert.equal(publicDetail.authorName, 'Jordan R.');
  assert.equal(publicDetail.preferredContactMethod, 'email_relay');

  // Assert private contact fields are completely absent from public DTO
  const serializedPublic = JSON.stringify({ publicList, publicDetail });
  assert.doesNotMatch(serializedPublic, /secret\.jordan@example\.org/);
  assert.doesNotMatch(serializedPublic, /555-9999/);
  assert.equal(publicDetail.contactEmail, undefined);
  assert.equal(publicDetail.contactPhone, undefined);
  assert.equal(publicDetail.adminNotes, undefined);

  // 5. Record a community response -> tracked in DB & Admin list, hidden from public metrics
  await recordExchangeResponse(db, {
    postId: created.id,
    responderName: 'Alex M.',
    responderEmail: 'alex.helper@example.org',
    responderPhone: '(805) 555-1212',
    message: 'Hi Jordan! I am also looking for a peaceful place in Midtown Ventura.',
    emailSent: true
  });

  const adminResponses = await listExchangePostResponses(db, created.id);
  assert.equal(adminResponses.length, 1);
  assert.equal(adminResponses[0].responderName, 'Alex M.');
  assert.equal(adminResponses[0].emailSent, true);

  // 6. Edit post title and verify update persists
  const editRes = await updateExchangePost(db, created.id, {
    title: 'Looking for Affirming Roommate Near Midtown Ventura',
    location: 'Ventura, CA'
  }, 'admin@diversitycollective.org');
  assert.equal(editRes.post.title, 'Looking for Affirming Roommate Near Midtown Ventura');
  assert.equal(editRes.post.location, 'Ventura, CA');

  // 7. Archive post -> immediately removed from public board, retained in Admin Archive tab
  await moderateExchangePost(db, created.id, { status: 'archived', reviewedBy: 'admin@diversitycollective.org' });
  const afterArchivePublic = await listPublicExchangePosts(db);
  assert.equal(afterArchivePublic.posts.length, 0);
  const adminArchived = await listAdminExchangePosts(db, { status: 'archived' });
  assert.equal(adminArchived.posts.length, 1);

  // 8. Delete post -> removes post, responses, and media asset
  const delRes = await deleteExchangePost(db, created.id);
  assert.equal(delRes.deleted, true);
  const remainingResponses = await db.execute({ sql: 'SELECT * FROM community_exchange_responses WHERE post_id = ?', args: [created.id] });
  assert.equal(remainingResponses.rows.length, 0);
  const remainingMedia = await db.execute({ sql: 'SELECT * FROM media_assets', args: [] });
  assert.equal(remainingMedia.rows.length, 0);
});

test('Community Exchange email templates escape HTML / XSS payloads and protect private data', async () => {
  const {
    templateCommunityExchangeSubmissionAck,
    templateCommunityExchangeStaffAlert,
    templateCommunityExchangeModerationNotice,
    templateCommunityExchangeResponseToAuthor,
    templateCommunityExchangeResponseAck
  } = await import('../worker/src/emailTemplates.js');

  const xss = '<script>alert("xss")</script>';
  const ack = templateCommunityExchangeSubmissionAck({
    authorName: xss,
    title: 'Job Fair <img src=x onerror=alert(1)>',
    postTypeLabel: 'Community Notice',
    category: 'Jobs & Career Opportunities',
    reference: 'exch-123'
  });
  assert.doesNotMatch(ack.html, /<script>/);
  assert.match(ack.html, /&lt;script&gt;/);
  assert.doesNotMatch(ack.html, /<img src=x/);

  const staff = templateCommunityExchangeStaffAlert({
    authorName: xss,
    contactEmail: 'user@example.org',
    title: 'Need Ride',
    description: xss
  });
  assert.doesNotMatch(staff.html, /<script>/);

  const mod = templateCommunityExchangeModerationNotice({
    authorName: 'Sam',
    title: 'Skill Share',
    status: 'approved',
    adminNotes: xss
  });
  assert.doesNotMatch(mod.html, /<script>/);

  const relayToAuthor = templateCommunityExchangeResponseToAuthor({
    authorName: 'Sam',
    postTitle: 'Tutoring Offer',
    responderName: xss,
    responderEmail: 'reply@example.org',
    message: xss
  });
  assert.doesNotMatch(relayToAuthor.html, /<script>/);

  const relayAck = templateCommunityExchangeResponseAck({
    responderName: xss,
    postTitle: 'Tutoring Offer',
    authorName: 'Sam'
  });
  assert.doesNotMatch(relayAck.html, /<script>/);
});

test('RBAC granular permissions register community_exchange across frontend and worker', async () => {
  const clientPerms = await import('../src/admin/permissions.js');
  const workerPerms = await import('../worker/src/sectionPermissions.js');

  assert.ok(clientPerms.ALL_SECTION_IDS.has('community_exchange'));
  assert.ok(workerPerms.ALL_SECTION_IDS.has('community_exchange'));

  const exchangeOnlyUser = { role: 'approver', allowedSections: ['community_exchange'] };
  const programsOnlyUser = { role: 'editor', allowedSections: ['programs'] };
  const readOnlyExchangeUser = { role: 'read_only', allowedSections: ['community_exchange'] };

  assert.equal(clientPerms.canAccessAdminTab(exchangeOnlyUser, 'exchange'), true);
  assert.equal(clientPerms.canAccessAdminTab(programsOnlyUser, 'exchange'), false);

  assert.equal(workerPerms.requireSectionAccess(exchangeOnlyUser, 'community_exchange', ['admin', 'approver']), true);
  assert.equal(workerPerms.requireSectionAccess(programsOnlyUser, 'community_exchange', ['admin', 'editor']), false);
  assert.equal(workerPerms.requireSectionAccess(readOnlyExchangeUser, 'community_exchange', ['admin'], { write: false }), true);
  assert.equal(workerPerms.requireSectionAccess(readOnlyExchangeUser, 'community_exchange', ['admin'], { write: true }), false);
});

test('Navigation, routes, and Community Groups independence preserve all existing community features', () => {
  const headerSrc = readRepoFile('src/components/Header.jsx');
  const footerSrc = readRepoFile('src/components/Footer.jsx');
  const appSrc = readRepoFile('src/App.jsx');
  const workerSrc = readRepoFile('worker/src/index.js');
  const exchangePageSrc = readRepoFile('src/pages/CommunityExchange.jsx');
  const exchangeDetailSrc = readRepoFile('src/pages/CommunityExchangeDetail.jsx');

  // Separate Programs & Community Exchange navigation options (Phase 2 renamed Community nav to Programs)
  assert.match(headerSrc, /to:\s*"\/programs"/);
  assert.match(headerSrc, /to:\s*"\/community-exchange"/);
  assert.match(footerSrc, /to="\/community"/);
  assert.match(footerSrc, /to="\/community-exchange"/);

  // Separate routes in App.jsx without overwriting /community
  assert.match(appSrc, /path="\/community"\s+element=\{<Community \/>\}/);
  assert.match(appSrc, /path="\/community-exchange"\s+element=\{<CommunityExchange \/>\}/);
  assert.match(appSrc, /path="\/community-exchange\/:id"\s+element=\{<CommunityExchangeDetail \/>\}/);

  // Separate Admin tab & moderator controls
  const adminSrc = readRepoFile('src/pages/Admin.jsx');
  assert.match(adminSrc, /CommunityExchangeManager/);
  assert.match(adminSrc, /setActiveTab\('exchange'\)/);

  // Backend enforces pending approval & admin auth
  assert.match(workerSrc, /createExchangePost\(db,\s*body,\s*\{\s*status:\s*'pending'\s*\}\)/);
  assert.match(workerSrc, /requireSectionAccess\(authUser,\s*'community_exchange'/);

  // Strictly NOT a social media platform (no likes/followers/reels/rankings)
  assert.doesNotMatch(exchangePageSrc, /followers|reels|likesCount|trending/i);
  assert.doesNotMatch(exchangeDetailSrc, /followers|reels|likesCount|trending/i);
});
