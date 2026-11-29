import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { annualSignatureEvents, liveEvents } from '../src/data/dcvcData.js';
import { cmsStore } from '../src/services/cmsStore.js';
import {
  getCanonicalPublicEventUrl,
  generateEventQrPngDataUrl,
  generateEventQrSvg
} from '../src/utils/eventQr.js';
import { DEFAULT_FORM_SCHEMAS } from '../src/services/siteFeaturesStore.js';
import { submitInquiry } from '../src/services/api.js';

describe('DCVC Changes Version 3 Verification', () => {
  it('assigns dedicated /events/... URLs to all 6 Signature Events and removes botanical-flyer from AIDS Walk', () => {
    const byId = Object.fromEntries(annualSignatureEvents.map((e) => [e.id, e]));

    assert.equal(byId['diversity-gala'].link, '/events/diversity-gala');
    assert.equal(byId['world-aids-day'].link, '/events/world-aids-day');
    assert.equal(byId['ventura-county-pride'].link, '/events/ventura-county-pride');
    assert.equal(byId['pride-prom'].link, '/events/pride-prom');
    assert.equal(byId['aids-walk-ventura'].link, '/events/mini-aids-walk-ventura-2026');
    assert.equal(byId['transgender-day-of-remembrance'].link, '/events/transgender-day-of-remembrance-2026');

    assert.equal(byId['aids-walk-ventura'].image, '');
    assert.equal(byId['aids-walk-ventura'].hideImage, true);

    const aidsWalkLive = liveEvents.find((e) => e.slug === 'mini-aids-walk-ventura-2026');
    assert.ok(aidsWalkLive, 'AIDS Walk Ventura live event should exist');
    assert.equal(aidsWalkLive.image, '');
    assert.equal(aidsWalkLive.hideImage, true);
  });

  it('supports creating, slug-deduplicating, publishing, unpublishing, and deleting Signature Events in cmsStore', () => {
    const testId = `test-sig-event-${Date.now()}`;
    const createdSlug = cmsStore.generateUniqueEventSlug('Controlled Test Signature Event');
    assert.equal(createdSlug, 'controlled-test-signature-event');

    cmsStore.saveEvent({
      id: testId,
      title: 'Controlled Test Signature Event',
      slug: createdSlug,
      date: 'November 15, 2026',
      time: '5:00 PM',
      location: 'Ventura, CA',
      category: 'Signature Event',
      featured: true,
      status: 'published',
      description: 'Isolated test signature event'
    });

    const pubSigs = cmsStore.getSignatureEvents();
    assert.ok(pubSigs.some((e) => e.id === testId), 'Published test event should appear in public signature events');

    // Duplicate slug prevention
    const dupSlug = cmsStore.generateUniqueEventSlug('Controlled Test Signature Event', 'another-id');
    assert.equal(dupSlug, 'controlled-test-signature-event-2');

    // Unpublish (draft)
    cmsStore.saveEvent({
      id: testId,
      originalId: testId,
      status: 'draft',
      published: false
    });

    const publicAfterUnpublish = cmsStore.getSignatureEvents();
    assert.equal(publicAfterUnpublish.some((e) => e.id === testId), false, 'Draft event should not appear in public list');

    const adminAfterUnpublish = cmsStore.getSignatureEvents({ includeUnpublished: true });
    assert.ok(adminAfterUnpublish.some((e) => e.id === testId), 'Draft event should appear in admin list');

    // Cleanup
    cmsStore.deleteEvent(testId, [createdSlug]);
    const afterDelete = cmsStore.getSignatureEvents({ includeUnpublished: true });
    assert.equal(afterDelete.some((e) => e.id === testId), false, 'Deleted test event should be removed');
  });

  it('generates canonical public URLs (never /admin) and valid PNG + SVG QR codes', async () => {
    const publicUrl = getCanonicalPublicEventUrl({
      id: 'diversity-gala',
      slug: 'diversity-gala',
      link: '/events/diversity-gala'
    });
    assert.equal(publicUrl, 'https://diversitycollective.org/events/diversity-gala');
    assert.equal(publicUrl.includes('/admin'), false);

    // Even if an admin path were passed, it should never return /admin
    const safeUrl = getCanonicalPublicEventUrl({
      slug: 'pride-prom',
      link: '/admin/events/pride-prom'
    });
    assert.equal(safeUrl, 'https://diversitycollective.org/events/pride-prom');

    const png = await generateEventQrPngDataUrl(publicUrl);
    assert.ok(png.startsWith('data:image/png;base64,'), 'QR PNG should be a valid base64 PNG data URL');

    const svg = await generateEventQrSvg(publicUrl);
    assert.ok(svg.includes('<svg') && svg.includes('</svg>'), 'QR SVG should be a valid SVG string');
  });

  it('sets Resource Submit label to "Submit Resource" and does not fake success when backend is unreachable', async () => {
    assert.equal(DEFAULT_FORM_SCHEMAS.resource_submit.submitLabel, 'Submit Resource');

    const origFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      throw new Error('Network offline');
    };
    try {
      const res = await submitInquiry({
        type: 'resource',
        name: 'Test Org',
        email: 'test@example.org',
        subject: 'Resource Submission: Test Org',
        message: 'Test'
      });
      assert.equal(res.success, false, 'submitInquiry must not report success when network fails');
      assert.ok(res.error, 'submitInquiry must return an error message on failure');
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
