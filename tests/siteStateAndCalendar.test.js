import test from 'node:test';
import assert from 'node:assert/strict';

import {
  parseEventDate,
  normalizeCmsEvent,
  findBestCalendarMonth
} from '../src/utils/eventDates.js';
import {
  sanitizePublicUrl,
  sanitizeSiteTheme,
  sanitizeSiteStatePatch,
  writeSiteStatePatch,
  readSiteState,
  undoLastSiteStateChange,
  getUndoHistory
} from '../worker/src/siteStateService.js';
import { DEFAULT_HERO_THEME_ID } from '../src/data/siteDefaults.js';
import { HERO_THEMES, resolveHeroTheme } from '../src/services/heroThemeStore.js';

test('parseEventDate parses ISO, human-readable, and legacy event fields consistently', () => {
  const iso = parseEventDate('2026-08-15');
  assert.equal(iso.isoDate, '2026-08-15');
  assert.equal(iso.monthAbbr, 'AUG');
  assert.equal(iso.monthIndex, 7);
  assert.equal(iso.day, 15);
  assert.equal(iso.year, 2026);
  assert.equal(iso.displayDate, 'August 15, 2026');

  const human = parseEventDate('October 9, 2026');
  assert.equal(human.isoDate, '2026-10-09');
  assert.equal(human.monthAbbr, 'OCT');
  assert.equal(human.day, 9);

  const legacy = parseEventDate({ month: 'JUN', day: '14', year: '2026' });
  assert.equal(legacy.isoDate, '2026-06-14');
  assert.equal(legacy.monthAbbr, 'JUN');

  assert.equal(parseEventDate('To Be Announced'), null);
});

test('normalizeCmsEvent auto-populates calendar month/day/year/isoDate for Admin-created events', () => {
  const fromPicker = normalizeCmsEvent({
    id: 'evt-new',
    title: 'Summer Pride Mixer',
    isoDate: '2026-07-18',
    location: 'Ventura Harbor'
  });

  assert.equal(fromPicker.month, 'JUL');
  assert.equal(fromPicker.day, '18');
  assert.equal(fromPicker.year, '2026');
  assert.equal(fromPicker.date, 'July 18, 2026');

  const fromText = normalizeCmsEvent({
    title: 'Winter Youth Gala',
    date: 'December 5, 2026'
  });
  assert.equal(fromText.isoDate, '2026-12-05');
  assert.equal(fromText.month, 'DEC');
  assert.equal(fromText.day, '5');
});

test('findBestCalendarMonth selects active event month instead of hardcoding October', () => {
  const julyEvents = [
    { id: '1', title: 'Pride Kickoff', isoDate: '2026-07-04' },
    { id: '2', title: 'Beach Hangout', isoDate: '2026-07-19' }
  ];
  const chosen = findBestCalendarMonth(julyEvents, new Date(2026, 6, 1));
  assert.equal(chosen.getFullYear(), 2026);
  assert.equal(chosen.getMonth(), 6);
});

test('sanitizePublicUrl and sanitizeSiteTheme block unsafe protocols and CSS injections', () => {
  assert.equal(sanitizePublicUrl('javascript:alert(1)', ''), '');
  assert.equal(sanitizePublicUrl('data:text/html,<script>alert(1)</script>', ''), '');
  assert.equal(sanitizePublicUrl('/images/volunteers.jpg', ''), '/images/volunteers.jpg');
  assert.equal(
    sanitizePublicUrl('https://diversitycollectivevc.org/pride', ''),
    'https://diversitycollectivevc.org/pride'
  );

  const theme = sanitizeSiteTheme({
    btnPrimaryBg: '#5A1E65',
    btnPrimaryBgGradient: 'linear-gradient(135deg, #5A1E65 0%, #7E22CE 100%)',
    headingFont: 'Plus Jakarta Sans',
    badInjection: 'red; behavior: url(evil.htc)',
    btnSecondaryBg: 'url(javascript:alert(1))'
  });
  assert.equal(theme.btnPrimaryBg, '#5A1E65');
  assert.equal(theme.headingFont, 'Plus Jakarta Sans');
  assert.equal(theme.badInjection, undefined);
  assert.equal(theme.btnSecondaryBg, undefined);
});

test('sanitizeSiteStatePatch enforces structure, strips unsafe URLs, and rejects oversized payloads', () => {
  const valid = sanitizeSiteStatePatch(
    {
      heroTheme: 'portal',
      layoutBlocks: [
        {
          id: 'block-hero_banner',
          type: 'hero_banner',
          label: 'Hero',
          enabled: true,
          props: {
            titleLine1: 'You Belong',
            photoUrl: '/images/volunteers.jpg',
            primaryCtaLink: 'javascript:alert(1)'
          }
        }
      ]
    },
    { heroTheme: 'aurora' }
  );

  assert.equal(valid.heroTheme, 'portal');
  assert.equal(valid.layoutBlocks.length, 1);
  assert.equal(valid.layoutBlocks[0].props.photoUrl, '/images/volunteers.jpg');
  assert.equal(valid.layoutBlocks[0].props.primaryCtaLink, '');

  assert.throws(() => sanitizeSiteStatePatch({ heroTheme: '../bad' }), /Invalid heroTheme/);
  assert.throws(() => sanitizeSiteStatePatch({ layoutBlocks: [] }), /non-empty array/);

  const hugeString = 'x'.repeat(6 * 1024 * 1024);
  assert.throws(
    () =>
      sanitizeSiteStatePatch({
        layoutBlocks: [{ id: '1', type: 'hero_banner', props: { subtitle: hugeString } }]
      }),
    /exceeds maximum allowed size/
  );
});

test('heroThemeStore aligns default flagship aurora design with Admin picker themes', () => {
  assert.equal(DEFAULT_HERO_THEME_ID, 'aurora');
  assert.equal(resolveHeroTheme(null).id, 'aurora');
  assert.equal(resolveHeroTheme('non-existent').id, 'aurora');
  assert.ok(HERO_THEMES.some((t) => t.id === 'aurora'));
  assert.ok(HERO_THEMES.some((t) => t.id === 'portal'));
});

test('sanitizeSiteStatePatch accepts and sanitizes siteFeatures (flexSpace & formSchemas)', () => {
  const patch = {
    siteFeatures: {
      flexSpace: {
        title: 'Community Flex Space Test',
        slots: ['1:00 PM – 2:00 PM', '2:00 PM – 3:00 PM']
      },
      formSchemas: {
        flex_space: {
          title: 'Custom Flex Booking Title',
          submitLabel: 'Reserve Now',
          fields: [
            { id: 'name', label: 'Organization Name', type: 'text', required: true }
          ]
        }
      }
    }
  };
  const res = sanitizeSiteStatePatch(patch, {});
  assert.equal(res.siteFeatures.flexSpace.title, 'Community Flex Space Test');
  assert.equal(res.siteFeatures.formSchemas.flex_space.title, 'Custom Flex Booking Title');
  assert.equal(res.siteFeatures.formSchemas.flex_space.fields[0].label, 'Organization Name');
});

test('writeSiteStatePatch fails closed on DB read failure and refuses to overwrite live state', async () => {
  let writeCalled = false;
  const failingDb = {
    async execute({ sql }) {
      if (/CREATE TABLE|ALTER TABLE/i.test(sql)) return { rows: [], rowsAffected: 0 };
      if (/FROM site_state\b/i.test(sql)) {
        throw new Error('Turso read timeout');
      }
      writeCalled = true;
      return { rows: [], rowsAffected: 1 };
    }
  };

  await assert.rejects(
    () => writeSiteStatePatch(failingDb, { siteFeatures: { flexSpace: { title: 'Partial' } } }, 'admin@test.org'),
    /Failed to read current live site state: Turso read timeout/
  );
  assert.equal(writeCalled, false);
});

test('writeSiteStatePatch refuses to insert v1 when meta check reports an existing live version', async () => {
  let writeAttempted = false;
  let headQueries = 0;
  const inconsistentDb = {
    async execute({ sql }) {
      if (/CREATE TABLE|ALTER TABLE/i.test(sql)) return { rows: [], rowsAffected: 0 };
      if (/SELECT version, updated_by/i.test(sql)) {
        headQueries += 1;
        if (headQueries <= 2) return { rows: [] };
        return { rows: [{ version: 343, updated_by: 'admin@test.org', updated_at: '2026-12-02T20:00:00.000Z', payload_bytes: 1274030 }] };
      }
      if (/SELECT payload_json/i.test(sql)) {
        return { rows: [] };
      }
      writeAttempted = true;
      return { rows: [], rowsAffected: 1 };
    }
  };

  await assert.rejects(
    () => writeSiteStatePatch(inconsistentDb, { siteFeatures: { flexSpace: { title: 'Partial' } } }, 'admin@test.org'),
    /Refusing to overwrite existing live site state \(v343\)/
  );
  assert.equal(writeAttempted, false);
});

test('writeSiteStatePatch retries once on concurrent version update using compare-and-swap', async () => {
  let liveRow = {
    version: 10,
    updated_by: 'other@test.org',
    updated_at: '2026-12-02T20:00:00.000Z',
    payload_json: JSON.stringify({ heroTheme: 'aurora', cmsData: { programs: [{ id: 'p1', title: 'Youth' }] } })
  };
  let updateAttempts = 0;
  const historyRows = [];

  const mockDb = {
    async execute({ sql, args = [] }) {
      if (/CREATE TABLE|ALTER TABLE/i.test(sql)) return { rows: [], rowsAffected: 0 };
      if (/SELECT payload_json, version, updated_by, updated_at FROM site_state/i.test(sql)) {
        return { rows: [{ ...liveRow }] };
      }
      if (/UPDATE site_state\s+SET payload_json/i.test(sql)) {
        updateAttempts += 1;
        const [payloadJson, nextVersion, actor, nowIso, expectedVersion] = args;
        // Simulate another request advancing version 10 -> 11 right before our first CAS write
        if (updateAttempts === 1) {
          liveRow.version = 11;
        }
        if (liveRow.version !== expectedVersion) {
          return { rowsAffected: 0 };
        }
        liveRow = { payload_json: payloadJson, version: nextVersion, updated_by: actor, updated_at: nowIso };
        return { rowsAffected: 1 };
      }
      if (/INSERT INTO site_state_history/i.test(sql)) {
        historyRows.push({ id: args[0], prev_payload_json: args[1], prev_version: args[2], new_version: args[3] });
        return { rowsAffected: 1 };
      }
      if (/DELETE FROM site_state_history/i.test(sql)) return { rowsAffected: 0 };
      return { rows: [], rowsAffected: 0 };
    }
  };

  const result = await writeSiteStatePatch(mockDb, { siteFeatures: { flexSpace: { title: 'CAS Test' } } }, 'admin@test.org');
  assert.equal(updateAttempts, 2);
  assert.equal(result.version, 12);
  assert.equal(result.state.heroTheme, 'aurora');
  assert.equal(result.state.cmsData.programs[0].title, 'Youth');
  assert.equal(result.state.siteFeatures.flexSpace.title, 'CAS Test');
  assert.equal(historyRows.length, 1);
  assert.equal(historyRows[0].prev_version, 11);
});

test('undoLastSiteStateChange restores a selected snapshotId and preserves high version monotonically', async () => {
  const fullState = {
    heroTheme: 'portal',
    cmsData: {
      programs: [{ id: 'p1', title: 'Full Catalog Restored' }]
    }
  };
  let liveRow = {
    version: 3,
    updated_by: 'admin@test.org',
    updated_at: '2026-12-02T21:19:55.000Z',
    payload_json: JSON.stringify({ siteFeatures: { flexSpace: { title: 'Partial Only' } } })
  };
  const historyRows = [
    {
      id: 'snap-343',
      prev_payload_json: JSON.stringify(fullState),
      prev_version: 342,
      new_version: 343,
      action_label: 'Updated heroTheme, cmsData',
      changed_keys: JSON.stringify(['heroTheme', 'cmsData']),
      actor_email: 'admin@test.org',
      created_at: '2026-12-02T19:55:00.000Z',
      undone_at: null,
      undone_by: null
    },
    {
      id: 'snap-2',
      prev_payload_json: JSON.stringify({ heroTheme: 'aurora' }),
      prev_version: 1,
      new_version: 2,
      action_label: 'Updated siteFeatures',
      changed_keys: JSON.stringify(['siteFeatures']),
      actor_email: 'admin@test.org',
      created_at: '2026-12-02T21:19:00.000Z',
      undone_at: null,
      undone_by: null
    }
  ];

  const mockDb = {
    async execute({ sql, args = [] }) {
      if (/CREATE TABLE|ALTER TABLE/i.test(sql)) return { rows: [], rowsAffected: 0 };
      if (/SELECT id, prev_version, new_version[\s\S]*FROM site_state_history/i.test(sql)) {
        const active = historyRows
          .filter((r) => !r.undone_at)
          .map((r) => ({ ...r, payload_bytes: r.prev_payload_json.length }));
        return { rows: active };
      }
      if (/SELECT id, prev_payload_json[\s\S]*WHERE id = \?/i.test(sql)) {
        const found = historyRows.find((r) => r.id === args[0] && !r.undone_at);
        return { rows: found ? [found] : [] };
      }
      if (/SELECT prev_payload_json FROM site_state_history WHERE id = \?/i.test(sql)) {
        const found = historyRows.find((r) => r.id === args[0]);
        return { rows: found ? [{ prev_payload_json: found.prev_payload_json }] : [] };
      }
      if (/SELECT id, prev_version, new_version[\s\S]*FROM site_state_history WHERE id = \?/i.test(sql)) {
        const found = historyRows.find((r) => r.id === args[0] && !r.undone_at);
        return { rows: found ? [{ ...found, payload_bytes: found.prev_payload_json.length }] : [] };
      }
      if (/SELECT version, updated_by, updated_at, LENGTH\(payload_json\)/i.test(sql)) {
        return {
          rows: [{
            version: liveRow.version,
            updated_by: liveRow.updated_by,
            updated_at: liveRow.updated_at,
            payload_bytes: liveRow.payload_json.length,
            small_payload_json: liveRow.payload_json.length <= 8192 ? liveRow.payload_json : null
          }]
        };
      }
      if (/SELECT payload_json, version, updated_by, updated_at FROM site_state/i.test(sql)) {
        return { rows: [{ ...liveRow }] };
      }
      if (/UPDATE site_state\s+SET payload_json/i.test(sql)) {
        const [payloadJson, nextVersion, actor, nowIso, expectedVersion] = args;
        if (liveRow.version !== expectedVersion) return { rowsAffected: 0 };
        liveRow = { payload_json: payloadJson, version: nextVersion, updated_by: actor, updated_at: nowIso };
        return { rowsAffected: 1 };
      }
      if (/UPDATE site_state_history SET undone_at/i.test(sql)) {
        const target = historyRows.find((r) => r.id === args[2]);
        if (target) {
          target.undone_at = args[0];
          target.undone_by = args[1];
        }
        return { rowsAffected: 1 };
      }
      return { rows: [], rowsAffected: 0 };
    }
  };

  const listed = await getUndoHistory(mockDb, 10);
  assert.equal(listed.length, 2);
  assert.equal(listed[0].payloadBytes, JSON.stringify(fullState).length);

  const restored = await undoLastSiteStateChange(mockDb, 'admin@test.org', { snapshotId: 'snap-343' });
  assert.equal(restored.version, 343);
  assert.equal(restored.state.heroTheme, 'portal');
  assert.equal(restored.state.cmsData.programs[0].title, 'Full Catalog Restored');
  assert.equal(historyRows[0].undone_by, 'admin@test.org');
});

test('readSiteState uses SUBSTR chunking for >120KB legacy rows and writeSiteStatePatch migrates to __manifest partial updates', async () => {
  const bigDesc = 'A'.repeat(130000);
  const legacyFullState = {
    heroTheme: 'aurora',
    layoutBlocks: [{ id: 'block-hero', type: 'hero_banner', props: { titleLine1: 'Original' } }],
    cmsData: {
      programs: [{ id: 'prog-big', title: 'Large Program', description: bigDesc }],
      settings: { orgPhone: '805-555-0100' }
    }
  };
  let liveRow = {
    version: 4,
    updated_by: 'admin@test.org',
    updated_at: '2026-12-02T21:57:50.000Z',
    payload_json: JSON.stringify(legacyFullState)
  };
  const partsTable = new Map();
  const historyRows = [];
  let programsReadDuringPartialPublish = 0;

  const mockDb = {
    async execute({ sql, args = [] }) {
      if (/CREATE TABLE|ALTER TABLE/i.test(sql)) return { rows: [], rowsAffected: 0 };
      if (/SELECT SUBSTR\(payload_json, \?, \?\) AS slice FROM site_state/i.test(sql)) {
        const [offset, len] = args;
        return { rows: [{ slice: liveRow.payload_json.slice(offset - 1, offset - 1 + len) }] };
      }
      if (/SELECT version, updated_by, updated_at, LENGTH\(payload_json\)/i.test(sql)) {
        return {
          rows: [{
            version: liveRow.version,
            updated_by: liveRow.updated_by,
            updated_at: liveRow.updated_at,
            payload_bytes: liveRow.payload_json.length,
            small_payload_json: liveRow.payload_json.length <= 8192 ? liveRow.payload_json : null
          }]
        };
      }
      if (/SELECT payload_json.*FROM site_state WHERE state_key = 'live'/i.test(sql)) {
        return { rows: [{ payload_json: liveRow.payload_json, version: liveRow.version, updated_by: liveRow.updated_by, updated_at: liveRow.updated_at }] };
      }
      if (/INSERT OR REPLACE INTO site_state_parts/i.test(sql)) {
        partsTable.set(args[0], args[1]);
        return { rowsAffected: 1 };
      }
      if (/SELECT part_key, part_json FROM site_state_parts WHERE part_key IN/i.test(sql)) {
        const rows = args
          .filter((k) => partsTable.has(k))
          .map((k) => {
            if (k.includes(':cms:programs#')) programsReadDuringPartialPublish += 1;
            return { part_key: k, part_json: partsTable.get(k) };
          });
        return { rows };
      }
      if (/SELECT part_key FROM site_state_parts/i.test(sql)) {
        return { rows: Array.from(partsTable.keys()).map((k) => ({ part_key: k })) };
      }
      if (/DELETE FROM site_state_parts WHERE part_key IN/i.test(sql)) {
        for (const k of args) partsTable.delete(k);
        return { rowsAffected: args.length };
      }
      if (/UPDATE site_state\s+SET payload_json/i.test(sql)) {
        const [payloadJson, nextVersion, actor, nowIso, expectedVersion] = args;
        if (liveRow.version !== expectedVersion) return { rowsAffected: 0 };
        liveRow = { payload_json: payloadJson, version: nextVersion, updated_by: actor, updated_at: nowIso };
        return { rowsAffected: 1 };
      }
      if (/SELECT prev_payload_json FROM site_state_history/i.test(sql)) {
        return { rows: historyRows.map((h) => ({ prev_payload_json: h.prev_payload_json })) };
      }
      if (/INSERT INTO site_state_history/i.test(sql)) {
        historyRows.push({ id: args[0], prev_payload_json: args[1] });
        return { rowsAffected: 1 };
      }
      if (/DELETE FROM site_state_history/i.test(sql)) return { rowsAffected: 0 };
      return { rows: [], rowsAffected: 0 };
    }
  };

  // 1. Legacy >120KB row reads cleanly via SUBSTR chunks without single-cell fetch
  const readLegacy = await readSiteState(mockDb, { bypassCache: true, throwOnError: true });
  assert.equal(readLegacy.version, 4);
  assert.equal(readLegacy.state.cmsData.programs[0].description.length, 130000);

  // 2. First write migrates to __manifest + <=45KB parts
  const migrated = await writeSiteStatePatch(mockDb, { heroTheme: 'portal' }, 'admin@test.org');
  assert.equal(migrated.version, 5);
  assert.ok(liveRow.payload_json.length < 4096, 'site_state row should now hold a small manifest');
  for (const chunkVal of partsTable.values()) {
    assert.ok(chunkVal.length <= 45000, 'Every part chunk must stay <= 45KB');
  }

  // 3. Subsequent Hero/Theme/Settings publish NEVER touches cms:programs!
  programsReadDuringPartialPublish = 0;
  const fastPublish = await writeSiteStatePatch(
    mockDb,
    { heroTheme: 'sunset', siteTheme: { btnPrimaryBg: '#123456', fontScale: 1.05 } },
    'admin@test.org'
  );
  assert.equal(fastPublish.version, 6);
  assert.equal(fastPublish.partialState, true);
  assert.equal(programsReadDuringPartialPublish, 0);
  assert.equal(fastPublish.state.siteTheme.fontScale, 1.05);

  // 4. Full read reassembles all parts accurately
  const reassembled = await readSiteState(mockDb, { bypassCache: true, throwOnError: true });
  assert.equal(reassembled.version, 6);
  assert.equal(reassembled.state.heroTheme, 'sunset');
  assert.equal(reassembled.state.cmsData.programs[0].description.length, 130000);
  assert.equal(reassembled.state.cmsData.settings.orgPhone, '805-555-0100');
});

