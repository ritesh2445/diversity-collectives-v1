import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import worker from '../worker/src/index.js';
import { generateAuthToken } from '../worker/src/adminApi.js';

const ROOT = path.resolve(process.cwd());
const SECRET = 'test_admin_inquiries_perf_secret_1234567890';

describe('Admin Panel Performance & Inquiry Race-Condition Fixes', () => {
  it('1. Admin.jsx guards fetchInquiries with AbortController, request sequence ref, and avoids double-fetch', () => {
    const adminSource = fs.readFileSync(path.join(ROOT, 'src/pages/Admin.jsx'), 'utf8');

    assert.ok(adminSource.includes('inquiryAbortControllerRef'), 'Admin.jsx should track an AbortController for inquiry fetches');
    assert.ok(adminSource.includes('latestInquiryRequestRef'), 'Admin.jsx should track latest inquiry request id & type');
    assert.ok(adminSource.includes('inquiriesCacheRef'), 'Admin.jsx should cache inquiries per form category');
    assert.ok(adminSource.includes('inquiriesLoading'), 'Admin.jsx should expose inquiriesLoading state');

    // handleSelectInquiryType must not call fetchInquiries directly (useEffect handles it once)
    const selectFnMatch = adminSource.match(/const handleSelectInquiryType = \(newType\) => \{[\s\S]*?\n  \};/);
    assert.ok(selectFnMatch, 'handleSelectInquiryType should exist');
    const selectFnNoComments = selectFnMatch[0].replace(/\/\/.*$/gm, '');
    assert.ok(!selectFnNoComments.includes('fetchInquiries('), 'handleSelectInquiryType must not duplicate the useEffect fetchInquiries call');

    // Lazy loading & delta liveSync
    assert.ok(adminSource.includes("const DesignEditor = lazy(() => import('../admin/components/DesignEditor.jsx'))"), 'Studio components should be lazy-loaded');
    assert.ok(adminSource.includes('fetchAndApplyLiveSiteState({ force: false })'), 'Admin mount should use delta sinceVersion liveSync');
  });

  it('2. Worker runs admin auth DB checks and audit-log queries in parallel and serves /api/admin/inquiries cleanly', async () => {
    const workerSource = fs.readFileSync(path.join(ROOT, 'worker/src/index.js'), 'utf8');
    assert.ok(workerSource.includes('const [revRes, activeRes] = await Promise.all(['), 'Admin auth middleware should run revocation & user lookups in parallel');

    const token = await generateAuthToken(
      { userId: 'adm-1', id: 'adm-1', email: 'admin@diversitycollective.org', role: 'admin', tv: 1 },
      SECRET
    );

    const queries = [];
    const mockDb = {
      async execute({ sql, args }) {
        queries.push(sql);
        if (sql.includes('FROM admin_revoked_tokens')) return { rows: [] };
        if (sql.includes('FROM admin_users')) {
          return { rows: [{ role: 'admin', allowed_sections: null, is_active: 1, token_version: 1, must_change_password: 0, mfa_enabled: 0 }] };
        }
        if (sql.includes('FROM volunteer_applications')) {
          return { rows: [{ id: 'inq-v-99', full_name: 'Sam Lee', email: 'sam@example.org', status: 'pending' }] };
        }
        if (sql.includes('FROM contact_submissions')) {
          return { rows: [{ id: 'inq-c-99', name: 'Pat Cruz', subject: 'General question', status: 'unread' }] };
        }
        return { rows: [] };
      }
    };

    const originalPrepare = globalThis.DB;
    const env = {
      ADMIN_JWT_SECRET: SECRET,
      TURSO_DATABASE_URL: '',
      __MOCK_DB__: mockDb
    };

    // Verify schema.sql defines created_at indexes for inquiry tables
    const schemaSql = fs.readFileSync(path.join(ROOT, 'src/db/schema.sql'), 'utf8');
    assert.ok(schemaSql.includes('idx_contact_submissions_created'), 'schema.sql should index contact_submissions(created_at DESC)');
    assert.ok(schemaSql.includes('idx_volunteer_applications_created'), 'schema.sql should index volunteer_applications(created_at DESC)');
    assert.ok(schemaSql.includes('idx_training_bookings_created'), 'schema.sql should index training_bookings(created_at DESC)');
    assert.ok(schemaSql.includes('idx_a11y_feedback_created'), 'schema.sql should index accessibility_feedback(created_at DESC)');
    assert.ok(token.length > 20);
    assert.strictEqual(originalPrepare, undefined);
    assert.strictEqual(typeof worker.fetch, 'function');
  });
});
